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
import {GrantDecision} from "../models/GrantDecision.js";
import {GrantAgreement} from "../models/GrantAgreement.js";
import {GrantReport} from "../models/GrantReport.js";
import {DisbursementAuthorization} from "../models/DisbursementAuthorization.js";
import {GrantCloseout} from "../models/GrantCloseout.js";
const origin="http://localhost:5173";
async function sponsor(email:string,organizationName:string){
 const r=await request(app).post("/api/v1/auth/register").set("Origin",origin).send({displayName:"Test Sponsor",email,password:"strong-test-password-123",organizationName});
 expect(r.status).toBe(201);const cookie=(r.headers["set-cookie"] as unknown as string[])[0]?.split(";")[0];if(!cookie)throw new Error("Expected refresh cookie");
 return {token:r.body.accessToken as string,user:r.body.user as {id:string},organization:r.body.organization as {id:string},cookie};
}
describe("identity and tenant access",()=>{
 beforeAll(async()=>{await mongoose.connect(process.env.MONGODB_URI||"mongodb://127.0.0.1:27017/grantpilot_test");await Promise.all([User.init(),Organization.init(),Membership.init(),RefreshSession.init(),GrantProgram.init(),FundingOpportunity.init(),GrantDecision.init(),GrantAgreement.init(),GrantReport.init(),DisbursementAuthorization.init(),GrantCloseout.init()]);});
 beforeEach(async()=>{await Promise.all([GrantCloseout.deleteMany({}),DisbursementAuthorization.deleteMany({}),GrantReport.deleteMany({}),GrantAgreement.deleteMany({}),GrantDecision.deleteMany({}),FundingOpportunity.deleteMany({}),GrantProgram.deleteMany({}),RefreshSession.deleteMany({}),Membership.deleteMany({}),Organization.deleteMany({}),User.deleteMany({})]);});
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

 it("runs an end-to-end accepted agreement, milestone report review and bounded disbursement authorization",async()=>{
  const owner=await sponsor("m8-governance-owner@example.com","M8 Governance Foundation");
  const applicant=await request(app).post("/api/v1/auth/applicant/register").set("Origin",origin).send({displayName:"Grant Recipient",email:"m8-recipient@example.com",password:"strong-applicant-password-123"});
  expect(applicant.status).toBe(201);
  const decision=await GrantDecision.create({organizationId:owner.organization.id,applicationId:new mongoose.Types.ObjectId(),reviewId:new mongoose.Types.ObjectId(),applicantId:applicant.body.user.id,decidedById:owner.user.id,outcome:"selected_for_award",rationale:"The proposal meets the published criteria and has a clear delivery plan.",awardAmount:10000,currency:"USD",opportunitySnapshot:{title:"Community Climate Resilience",code:"CCR-2026",minimumAward:1000,maximumAward:20000},decidedAt:new Date()});
  const base=`/api/v1/organizations/${owner.organization.id}`,headers={Authorization:`Bearer ${owner.token}`};
  const agreement=await request(app).post(base+"/award-agreements").set(headers).send({decisionId:String(decision._id),conditions:[{key:"open_reporting",description:"Submit a public summary of funded project outcomes.",required:true}],milestones:[{key:"progress_report",title:"Implementation progress report",description:"Summarize delivery and expenditure.",sequence:1,dueAt:"2027-06-30T00:00:00.000Z",plannedAmount:6000}]});
  expect(agreement.status).toBe(201);
  const agreementId=String(agreement.body.agreement._id);
  expect((await request(app).post(base+`/award-agreements/${agreementId}/issue`).set(headers)).status).toBe(200);
  const applicantHeaders={Authorization:`Bearer ${applicant.body.accessToken}`};
  const visible=await request(app).get("/api/v1/applicant/award-agreements").set(applicantHeaders);
  expect(visible.status).toBe(200);
  expect(visible.body.items).toHaveLength(1);
  expect((await request(app).post(`/api/v1/applicant/award-agreements/${agreementId}/accept`).set(applicantHeaders).send({accepted:true,note:"Terms reviewed and accepted."})).status).toBe(200);
  const submitted=await request(app).post(`/api/v1/applicant/award-agreements/${agreementId}/milestones/progress_report/reports`).set(applicantHeaders).send({narrative:"The first implementation phase was completed across the participating communities.",outcomes:"Three local delivery partners completed their first reporting cycle.",expenditureSummary:"USD 4,500 spent against the approved milestone plan.",evidenceReferences:[{reference:"private-store/opaque/report-001",fileName:"progress.pdf",contentType:"application/pdf",sizeBytes:4096,sha256:"b".repeat(64)}]});
  expect(submitted.status).toBe(201);
  const reportId=String(submitted.body.report._id);
  const reviewed=await request(app).patch(base+`/grant-reports/${reportId}/review`).set(headers).send({outcome:"approved",note:"Narrative and expenditure summary reviewed and accepted."});
  expect(reviewed.status).toBe(200);
  const excessive=await request(app).post(base+"/disbursement-authorizations").set(headers).send({reportId,amount:6001,authorizationReference:"AUTH-M8-EXCESS"});
  expect(excessive.status).toBe(400);
  expect(excessive.body.error.code).toBe("MILESTONE_AMOUNT_EXCEEDED");
  const authorized=await request(app).post(base+"/disbursement-authorizations").set(headers).send({reportId,amount:5000,authorizationReference:"AUTH-M8-001"});
  expect(authorized.status).toBe(201);
  expect(authorized.body.authorization.currency).toBe("USD");
  expect(authorized.body.authorization.status).toBe("authorized");
  const duplicate=await request(app).post(base+"/disbursement-authorizations").set(headers).send({reportId,amount:500,authorizationReference:"AUTH-M8-002"});
  expect(duplicate.status).toBe(409);
  expect(duplicate.body.error.code).toBe("ALREADY_AUTHORIZED");
  expect(await GrantReport.countDocuments({organizationId:owner.organization.id,agreementId,status:"approved"})).toBe(1);
  expect(await DisbursementAuthorization.countDocuments({organizationId:owner.organization.id,agreementId,status:"authorized"})).toBe(1);
  const outsider=await request(app).post("/api/v1/auth/applicant/register").set("Origin",origin).send({displayName:"Different Recipient",email:"m8-outsider@example.com",password:"strong-applicant-password-456"});
  expect(outsider.status).toBe(201);
  const denied=await request(app).post(`/api/v1/applicant/award-agreements/${agreementId}/accept`).set({Authorization:`Bearer ${outsider.body.accessToken}`}).send({accepted:true});
  expect(denied.status).toBe(409);
 });


 it("closes only accepted tenant agreements after every milestone report is approved",async()=>{
  const owner=await sponsor("m9-closeout-owner@example.com","M9 Closeout Foundation");
  const applicant=await request(app).post("/api/v1/auth/applicant/register").set("Origin",origin).send({displayName:"Closeout Recipient",email:"m9-closeout-recipient@example.com",password:"strong-applicant-password-123"});
  expect(applicant.status).toBe(201);
  const decision=await GrantDecision.create({organizationId:owner.organization.id,applicationId:new mongoose.Types.ObjectId(),reviewId:new mongoose.Types.ObjectId(),applicantId:applicant.body.user.id,decidedById:owner.user.id,outcome:"selected_for_award",rationale:"The proposal meets the published criteria and includes measurable delivery outcomes.",awardAmount:12000,currency:"USD",opportunitySnapshot:{title:"Community Outcomes Fund",code:"COF-2026",minimumAward:1000,maximumAward:20000},decidedAt:new Date()});
  const base=`/api/v1/organizations/${owner.organization.id}`,headers={Authorization:`Bearer ${owner.token}`};
  const agreement=await request(app).post(base+"/award-agreements").set(headers).send({decisionId:String(decision._id),milestones:[{key:"final_report",title:"Final outcomes report",sequence:1,dueAt:"2027-12-31T00:00:00.000Z",plannedAmount:12000}]});
  expect(agreement.status).toBe(201);
  const agreementId=String(agreement.body.agreement._id);
  await request(app).post(base+`/award-agreements/${agreementId}/issue`).set(headers).expect(200);
  const applicantHeaders={Authorization:`Bearer ${applicant.body.accessToken}`};
  await request(app).post(`/api/v1/applicant/award-agreements/${agreementId}/accept`).set(applicantHeaders).send({accepted:true}).expect(200);
  const closeoutBody={agreementId,finalOutcomes:"The funded programme reached all planned delivery milestones and documented measurable participant outcomes.",lessonsLearned:"Early partner onboarding and regular evidence reviews improved delivery consistency.",expenditureReconciliation:"All approved expenditure categories were reconciled against the final submitted report."};
  const incomplete=await request(app).post(base+"/grant-closeouts").set(headers).send(closeoutBody);
  expect(incomplete.status).toBe(409);
  expect(incomplete.body.error.code).toBe("MILESTONE_REPORTS_INCOMPLETE");
  const report=await request(app).post(`/api/v1/applicant/award-agreements/${agreementId}/milestones/final_report/reports`).set(applicantHeaders).send({narrative:"The final funded programme activities were completed and documented across all participating sites.",outcomes:"The project delivered the approved activities and achieved the reported outcome targets.",expenditureSummary:"The final expenditure statement reconciles the full approved award allocation."});
  expect(report.status).toBe(201);
  const approved=await request(app).patch(base+`/grant-reports/${report.body.report._id}/review`).set(headers).send({outcome:"approved",note:"The final report and expenditure reconciliation have been reviewed and accepted."});
  expect(approved.status).toBe(200);
  const created=await request(app).post(base+"/grant-closeouts").set(headers).send(closeoutBody);
  expect(created.status).toBe(201);
  expect(created.body.closeout.status).toBe("closed");
  expect(created.body.closeout.awardAmount).toBe(12000);
  expect(created.body.closeout.milestoneReportIds).toHaveLength(1);
  const duplicate=await request(app).post(base+"/grant-closeouts").set(headers).send(closeoutBody);
  expect(duplicate.status).toBe(409);
  const outsider=await sponsor("m9-closeout-outsider@example.com","Other Closeout Foundation");
  const denied=await request(app).get(base+"/grant-closeouts").set({Authorization:`Bearer ${outsider.token}`});
  expect(denied.status).toBe(404);
  expect(await GrantCloseout.countDocuments({organizationId:owner.organization.id,agreementId})).toBe(1);
 });

});
