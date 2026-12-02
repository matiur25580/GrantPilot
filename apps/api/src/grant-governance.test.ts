import {describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "./app.js";
import {GrantAgreement} from "./models/GrantAgreement.js";
import {GrantReport} from "./models/GrantReport.js";
import {DisbursementAuthorization} from "./models/DisbursementAuthorization.js";
import {Types} from "mongoose";
describe("Grant agreement and delivery governance",()=>{
 it("requires authentication for sponsor agreement access",async()=>{const r=await request(app).get("/api/v1/organizations/000000000000000000000001/award-agreements");expect(r.status).toBe(401);});
 it("requires authentication for applicant agreement access",async()=>{const r=await request(app).get("/api/v1/applicant/award-agreements");expect(r.status).toBe(401);});
 it("requires authentication for report submission",async()=>{const r=await request(app).post("/api/v1/applicant/award-agreements/000000000000000000000001/milestones/final_report/reports").send({});expect(r.status).toBe(401);});
 it("rejects milestone budgets above the selected award amount",async()=>{const doc=new GrantAgreement({organizationId:new Types.ObjectId(),decisionId:new Types.ObjectId(),applicantId:new Types.ObjectId(),opportunitySnapshot:{title:"Research award",code:"R-2026"},awardAmount:1000,currency:"USD",milestones:[{key:"final_report",title:"Final report",sequence:1,dueAt:new Date(),plannedAmount:1001}]});await expect(doc.validate()).rejects.toThrow("Planned milestone amounts cannot exceed the awarded amount.");});
 it("rejects duplicate milestone identifiers in an agreement",async()=>{const doc=new GrantAgreement({organizationId:new Types.ObjectId(),decisionId:new Types.ObjectId(),applicantId:new Types.ObjectId(),opportunitySnapshot:{title:"Research award",code:"R-2026"},awardAmount:1000,currency:"USD",milestones:[{key:"report_one",title:"Report one",sequence:1,dueAt:new Date(),plannedAmount:400},{key:"report_one",title:"Report two",sequence:2,dueAt:new Date(),plannedAmount:600}]});await expect(doc.validate()).rejects.toThrow("Milestone keys must be unique.");});
 it("enforces bounded evidence metadata and allowed report states",()=>{expect(GrantReport.schema.path("status").enumValues).toEqual(["submitted","revision_requested","approved","rejected"]);expect(GrantReport.schema.path("evidenceReferences").schema.path("sizeBytes").options.max).toBe(25000000);});
 it("requires positive disbursement authorization amounts",()=>{const doc=new DisbursementAuthorization({organizationId:new Types.ObjectId(),agreementId:new Types.ObjectId(),reportId:new Types.ObjectId(),milestoneKey:"final_report",applicantId:new Types.ObjectId(),amount:0,currency:"USD",authorizationReference:"AUTH-1",authorizedById:new Types.ObjectId()});expect(doc.validateSync()?.errors.amount).toBeDefined();});
});
