import {afterAll,beforeAll,beforeEach,describe,expect,it} from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import {app} from "../app.js";
import {User} from "../models/User.js";
import {Organization} from "../models/Organization.js";
import {Membership} from "../models/Membership.js";
import {RefreshSession} from "../models/RefreshSession.js";
import {GrantProgram} from "../models/GrantProgram.js";
import {FundingOpportunity} from "../models/FundingOpportunity.js";
const origin="http://localhost:5173";
async function sponsor(email:string,organizationName:string){
 const r=await request(app).post("/api/v1/auth/register").set("Origin",origin).send({displayName:"Test Sponsor",email,password:"strong-test-password-123",organizationName});
 expect(r.status).toBe(201);const cookie=(r.headers["set-cookie"] as unknown as string[])[0]?.split(";")[0];if(!cookie)throw new Error("Expected refresh cookie");
 return {token:r.body.accessToken as string,user:r.body.user as {id:string},organization:r.body.organization as {id:string},cookie};
}
describe("identity and tenant access",()=>{
 beforeAll(async()=>{await mongoose.connect(process.env.MONGODB_URI||"mongodb://127.0.0.1:27017/grantpilot_test");await Promise.all([User.init(),Organization.init(),Membership.init(),RefreshSession.init(),GrantProgram.init(),FundingOpportunity.init()]);});
 beforeEach(async()=>{await Promise.all([FundingOpportunity.deleteMany({}),GrantProgram.deleteMany({}),RefreshSession.deleteMany({}),Membership.deleteMany({}),Organization.deleteMany({}),User.deleteMany({})]);});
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
 it("keeps funding programs tenant-scoped and restricts program creation to grant operators",async()=>{
  const owner=await sponsor("program-owner@example.com","Program Owner Org");
  const other=await sponsor("program-other@example.com","Other Program Org");
  const created=await request(app).post(`/api/v1/organizations/${owner.organization.id}/programs`).set("Authorization",`Bearer ${owner.token}`).send({name:"Community Innovation",code:"CINNOV",description:"Funding for measurable community innovation.",focusAreas:["education","climate"]});
  expect(created.status).toBe(201);
  expect(created.body.program.organizationId.toString()).toBe(owner.organization.id);
  const hidden=await request(app).get(`/api/v1/organizations/${owner.organization.id}/programs`).set("Authorization",`Bearer ${other.token}`);
  expect(hidden.status).toBe(404);
  const add=await request(app).post(`/api/v1/organizations/${owner.organization.id}/members`).set("Authorization",`Bearer ${owner.token}`).send({email:"program-other@example.com",role:"reviewer"});
  expect(add.status).toBe(201);
  const denied=await request(app).post(`/api/v1/organizations/${owner.organization.id}/programs`).set("Authorization",`Bearer ${other.token}`).send({name:"Restricted Program",code:"RESTRICTED",description:"Reviewer must not create programs."});
  expect(denied.status).toBe(403);
  const visible=await request(app).get(`/api/v1/organizations/${owner.organization.id}/programs`).set("Authorization",`Bearer ${other.token}`);
  expect(visible.status).toBe(200);
  expect(visible.body.items).toHaveLength(1);
 });
 it("validates, publishes and exposes only live published opportunities without permitting edits after publication",async()=>{
  const owner=await sponsor("opportunity-owner@example.com","Opportunity Foundation");
  const program=await request(app).post(`/api/v1/organizations/${owner.organization.id}/programs`).set("Authorization",`Bearer ${owner.token}`).send({name:"Research Grants",code:"RESEARCH",description:"Support applied community research and evidence."});
  expect(program.status).toBe(201);
  const path=`/api/v1/organizations/${owner.organization.id}/programs/${program.body.program._id}/opportunities`;
  const invalid=await request(app).post(path).set("Authorization",`Bearer ${owner.token}`).send({title:"Invalid Window",code:"BADWINDOW",summary:"A sufficiently long summary.",description:"A detailed opportunity description.",currency:"USD",minimumAward:100,maximumAward:50,opensAt:"2026-12-01T00:00:00.000Z",closesAt:"2026-12-02T00:00:00.000Z",eligibilityCriteria:[]});
  expect(invalid.status).toBe(400);
  const created=await request(app).post(path).set("Authorization",`Bearer ${owner.token}`).send({title:"Community Research Fund",code:"CRF-2026",summary:"Support practical research led by local organizations.",description:"Funding for applied research with transparent community outcomes.",currency:"USD",minimumAward:1000,maximumAward:25000,opensAt:"2026-11-30T00:00:00.000Z",closesAt:"2026-12-31T23:59:00.000Z",eligibilityCriteria:[{key:"registered_org",label:"Is the applicant a registered organization?",responseType:"boolean",required:true},{key:"focus_area",label:"Which focus area applies?",responseType:"single_select",required:true,options:["Education","Climate","Public health"]}]});
  expect(created.status).toBe(201);
  const opportunityId=created.body.opportunity._id;
  const publish=await request(app).post(path+`/${opportunityId}/publish`).set("Authorization",`Bearer ${owner.token}`);
  expect(publish.status).toBe(200);
  expect(publish.body.opportunity.status).toBe("published");
  const publicList=await request(app).get("/api/v1/opportunities");
  expect(publicList.status).toBe(200);
  expect(publicList.body.items.some((item:any)=>item.id===opportunityId)).toBe(true);
  const immutable=await request(app).patch(path+`/${opportunityId}`).set("Authorization",`Bearer ${owner.token}`).send({title:"Changed after publication"});
  expect(immutable.status).toBe(409);
  const close=await request(app).post(path+`/${opportunityId}/close`).set("Authorization",`Bearer ${owner.token}`);
  expect(close.status).toBe(200);
  const noLongerPublic=await request(app).get(`/api/v1/opportunities/${opportunityId}`);
  expect(noLongerPublic.status).toBe(404);
 });

});
