import {afterAll,beforeAll,beforeEach,describe,expect,it} from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import {app} from "../app.js";
import {User} from "../models/User.js";
import {Organization} from "../models/Organization.js";
import {Membership} from "../models/Membership.js";
import {RefreshSession} from "../models/RefreshSession.js";
const origin="http://localhost:5173";
async function sponsor(email:string,organizationName:string){
 const r=await request(app).post("/api/v1/auth/register").set("Origin",origin).send({displayName:"Test Sponsor",email,password:"strong-test-password-123",organizationName});
 expect(r.status).toBe(201);const cookie=(r.headers["set-cookie"] as unknown as string[])[0]?.split(";")[0];if(!cookie)throw new Error("Expected refresh cookie");
 return {token:r.body.accessToken as string,user:r.body.user as {id:string},organization:r.body.organization as {id:string},cookie};
}
describe("identity and tenant access",()=>{
 beforeAll(async()=>{await mongoose.connect(process.env.MONGODB_URI||"mongodb://127.0.0.1:27017/grantpilot_test");await Promise.all([User.init(),Organization.init(),Membership.init(),RefreshSession.init()]);});
 beforeEach(async()=>{await Promise.all([RefreshSession.deleteMany({}),Membership.deleteMany({}),Organization.deleteMany({}),User.deleteMany({})]);});
 afterAll(async()=>{await mongoose.disconnect();});
 it("registers a sponsor, creates an owner membership and never serializes password hashes",async()=>{
  const a=await sponsor("owner@example.com","Northstar Foundation");expect(a.organization.id).toBeTruthy();expect(a.user.id).toBeTruthy();
  const login=await request(app).post("/api/v1/auth/login").set("Origin",origin).send({email:"owner@example.com",password:"strong-test-password-123"});expect(login.status).toBe(200);expect(login.body.memberships).toHaveLength(1);
  const me=await request(app).get("/api/v1/auth/me").set("Authorization",`Bearer ${login.body.accessToken}`);expect(me.status).toBe(200);expect(me.body.user.email).toBe("owner@example.com");expect(JSON.stringify(me.body)).not.toContain("passwordHash");
 });
 it("keeps applicant accounts separate from sponsor tenant memberships",async()=>{
  const r=await request(app).post("/api/v1/auth/applicant/register").set("Origin",origin).send({displayName:"Applicant Person",email:"applicant@example.com",password:"strong-applicant-password"});
  expect(r.status).toBe(201);expect(r.body.user.accountType).toBe("applicant");expect(await Membership.countDocuments({userId:r.body.user.id})).toBe(0);
  const org=await sponsor("sponsor@example.com","Sponsor Org");const denied=await request(app).get(`/api/v1/organizations/${org.organization.id}`).set("Authorization",`Bearer ${r.body.accessToken}`);expect(denied.status).toBe(404);
 });
 it("rotates refresh tokens and revokes the complete family on replay",async()=>{
  const a=await sponsor("rotate@example.com","Rotation Org");const first=await request(app).post("/api/v1/auth/refresh").set("Origin",origin).set("Cookie",a.cookie);expect(first.status).toBe(200);
  const next=(first.headers["set-cookie"] as unknown as string[])[0]?.split(";")[0];expect(next).toContain("gp_refresh=");
  const replay=await request(app).post("/api/v1/auth/refresh").set("Origin",origin).set("Cookie",a.cookie);expect(replay.status).toBe(401);
  const after=await request(app).post("/api/v1/auth/refresh").set("Origin",origin).set("Cookie",next||"");expect(after.status).toBe(401);
 });
 it("revokes the current session on logout and all sessions on logout-all",async()=>{
  const a=await sponsor("logout@example.com","Logout Org");const out=await request(app).post("/api/v1/auth/logout").set("Origin",origin).set("Cookie",a.cookie);expect(out.status).toBe(204);
  expect((await request(app).post("/api/v1/auth/refresh").set("Origin",origin).set("Cookie",a.cookie)).status).toBe(401);
  const b=await sponsor("logoutall@example.com","Logout All Org");const all=await request(app).post("/api/v1/auth/logout-all").set("Authorization",`Bearer ${b.token}`);expect(all.status).toBe(204);
  expect((await request(app).post("/api/v1/auth/refresh").set("Origin",origin).set("Cookie",b.cookie)).status).toBe(401);
 });
 it("enforces tenant membership and role-based member directory access",async()=>{
  const owner=await sponsor("tenant-owner@example.com","Tenant One"),other=await sponsor("tenant-other@example.com","Tenant Two");
  const denied=await request(app).get(`/api/v1/organizations/${owner.organization.id}`).set("Authorization",`Bearer ${other.token}`);expect(denied.status).toBe(404);
  const add=await request(app).post(`/api/v1/organizations/${owner.organization.id}/members`).set("Authorization",`Bearer ${owner.token}`).send({email:"tenant-other@example.com",role:"reviewer"});expect(add.status).toBe(201);
  const access=await request(app).get(`/api/v1/organizations/${owner.organization.id}`).set("Authorization",`Bearer ${other.token}`);expect(access.status).toBe(200);
  const forbidden=await request(app).get(`/api/v1/organizations/${owner.organization.id}/members`).set("Authorization",`Bearer ${other.token}`);expect(forbidden.status).toBe(403);
 });
 it("protects the final active owner and rejects unsafe role assignment",async()=>{
  const owner=await sponsor("last-owner@example.com","Last Owner Org");
  const directory=await request(app).get(`/api/v1/organizations/${owner.organization.id}/members`).set("Authorization",`Bearer ${owner.token}`);expect(directory.status).toBe(200);
  const ownerId=directory.body.items[0].id;
  const remove=await request(app).delete(`/api/v1/organizations/${owner.organization.id}/members/${ownerId}`).set("Authorization",`Bearer ${owner.token}`);expect(remove.status).toBe(409);
  const ownerGrant=await request(app).post(`/api/v1/organizations/${owner.organization.id}/members`).set("Authorization",`Bearer ${owner.token}`).send({email:"last-owner@example.com",role:"owner"});expect(ownerGrant.status).toBe(400);
 });
 it("rejects cookie refresh requests from an untrusted origin",async()=>{
  const a=await sponsor("origin@example.com","Origin Org");const denied=await request(app).post("/api/v1/auth/refresh").set("Origin","https://attacker.example").set("Cookie",a.cookie);expect(denied.status).toBe(403);
 });
});
