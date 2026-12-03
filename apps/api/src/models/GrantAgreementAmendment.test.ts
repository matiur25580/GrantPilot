import {describe,expect,it} from "vitest";
import {GrantAgreementAmendment} from "./GrantAgreementAmendment.js";
const org="507f1f77bcf86cd799439011",request="507f1f77bcf86cd799439012",agreement="507f1f77bcf86cd799439013",user="507f1f77bcf86cd799439014";
const milestone={key:"delivery",title:"Delivery milestone",dueAt:new Date("2027-06-01T00:00:00Z"),plannedAmount:500};
describe("Grant agreement amendment schema",()=>{
 it("accepts a prepared package with baseline and proposed snapshots",async()=>{const doc=new GrantAgreementAmendment({organizationId:org,changeRequestId:request,agreementId:agreement,preparedBy:user,changeRequestReviewer:"507f1f77bcf86cd799439015",baseline:{awardAmount:500,currency:"USD",milestones:[milestone]},proposed:{awardAmount:500,currency:"USD",milestones:[milestone],summary:"A reasoned change package that preserves the approved award ceiling."},status:"prepared",events:[{type:"prepared",actorId:user,note:"Prepared package for a separate finance authorization."}]});await expect(doc.validate()).resolves.toBeUndefined();});
 it("requires reviewer attribution and a reason when authorized",async()=>{const doc=new GrantAgreementAmendment({organizationId:org,changeRequestId:request,agreementId:agreement,preparedBy:user,changeRequestReviewer:"507f1f77bcf86cd799439015",baseline:{awardAmount:500,currency:"USD"},proposed:{awardAmount:500,currency:"USD",summary:"A reasoned change package that preserves the approved award ceiling."},status:"authorized"});await expect(doc.validate()).rejects.toThrow();});
 it("enforces one amendment package per approved change request",()=>{expect(GrantAgreementAmendment.schema.indexes().some(([keys,opts]:any)=>keys.organizationId===1&&keys.changeRequestId===1&&opts.unique===true)).toBe(true);});
});
