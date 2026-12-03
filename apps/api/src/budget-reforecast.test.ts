import {describe,expect,it} from "vitest";
import {allocationDelta,validBudgetEvidenceReference,validateAllocations} from "./budget-reforecast.js";
describe("M13 budget reforecast rules",()=>{
 it("accepts eligible non-negative allocations within the award ceiling",()=>{expect(validateAllocations([{category:"personnel",amount:400},{category:"equipment",amount:300}],1000).valid).toBe(true);});
 it("rejects allocations above the award ceiling",()=>{expect(validateAllocations([{category:"personnel",amount:800},{category:"travel",amount:300}],1000).errors).toContain("Proposed allocations exceed the approved award ceiling.");});
 it("rejects unsupported, duplicate and negative categories",()=>{expect(validateAllocations([{category:"crypto",amount:1},{category:"travel",amount:-1},{category:"travel",amount:2}],100).valid).toBe(false);});
 it("computes an explainable category delta",()=>{expect(allocationDelta([{category:"personnel",amount:600},{category:"travel",amount:100}],[{category:"personnel",amount:500},{category:"equipment",amount:200}])).toEqual([{category:"equipment",before:0,after:200,delta:200},{category:"personnel",before:600,after:500,delta:-100},{category:"travel",before:100,after:0,delta:-100}]);});
 it("accepts private evidence references and rejects public links or traversal",()=>{expect(validBudgetEvidenceReference("vault://tenant/budget/evidence-01")).toBe(true);expect(validBudgetEvidenceReference("https://example.org/budget.pdf")).toBe(false);expect(validBudgetEvidenceReference("s3://bucket/../secret")).toBe(false);});
});
