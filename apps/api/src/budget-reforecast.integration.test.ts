import {describe,expect,it} from "vitest";
import request from "supertest";
import {Types} from "mongoose";
import {app} from "./app.js";
import {GrantBudgetPlan} from "./models/GrantBudgetPlan.js";
import {GrantBudgetReforecast} from "./models/GrantBudgetReforecast.js";
describe("M13 budget reforecast governance",()=>{
 it("requires authentication for budget baseline creation",async()=>{const r=await request(app).post("/api/v1/organizations/000000000000000000000001/agreements/000000000000000000000002/budget-baseline").send({allocations:[{category:"personnel",amount:10}]});expect(r.status).toBe(401);});
 it("requires authentication for reforecast register access",async()=>{const r=await request(app).get("/api/v1/organizations/000000000000000000000001/budget-reforecasts");expect(r.status).toBe(401);});
 it("requires authentication for program review",async()=>{const r=await request(app).patch("/api/v1/organizations/000000000000000000000001/budget-reforecasts/000000000000000000000002/program-review").send({decision:"approved",note:"Approved after program review",expectedVersion:0});expect(r.status).toBe(401);});
 it("requires authentication for finance authorization",async()=>{const r=await request(app).patch("/api/v1/organizations/000000000000000000000001/budget-reforecasts/000000000000000000000002/finance-review").send({decision:"approved",note:"Finance authorization recorded",expectedVersion:0});expect(r.status).toBe(401);});
 it("rejects duplicate baseline allocation categories",async()=>{const plan=new GrantBudgetPlan({organizationId:new Types.ObjectId(),agreementId:new Types.ObjectId(),currency:"USD",awardCeiling:1000,baselineAllocations:[{category:"travel",amount:100},{category:"travel",amount:200}],activeAllocations:[{category:"travel",amount:100}],createdBy:new Types.ObjectId()});await expect(plan.validate()).rejects.toThrow("Budget categories must be unique.");});
 it("rejects a reforecast whose proposed allocations exceed its award ceiling",async()=>{const item=new GrantBudgetReforecast({organizationId:new Types.ObjectId(),agreementId:new Types.ObjectId(),budgetPlanId:new Types.ObjectId(),changeRequestId:new Types.ObjectId(),version:1,baseVersion:0,currency:"USD",awardCeiling:1000,baselineAllocations:[{category:"personnel",amount:500}],proposedAllocations:[{category:"personnel",amount:900},{category:"equipment",amount:200}],effectiveAt:new Date(),impactNarrative:"A sufficiently detailed impact narrative describing the reforecast and its delivery implications.",preparedBy:new Types.ObjectId()});await expect(item.validate()).rejects.toThrow("Proposed allocations exceed the award ceiling.");});
});
