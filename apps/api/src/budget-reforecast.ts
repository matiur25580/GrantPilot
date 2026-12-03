import {COST_CATEGORIES} from "./models/GrantBudgetPlan.js";
export type Allocation={category:string;amount:number};
export function validateAllocations(allocations:Allocation[],ceiling:number){
 const errors:string[]=[];if(!allocations.length)errors.push("At least one budget allocation is required.");
 if(allocations.some(x=>!COST_CATEGORIES.includes(x.category as any)))errors.push("An unsupported eligible cost category was supplied.");
 if(new Set(allocations.map(x=>x.category)).size!==allocations.length)errors.push("Budget categories must be unique.");
 if(allocations.some(x=>!Number.isFinite(x.amount)||x.amount<0||x.amount>1_000_000_000_000))errors.push("Allocation amounts must be finite non-negative values.");
 const total=allocations.reduce((n,x)=>n+(Number.isFinite(x.amount)?x.amount:0),0);if(total>ceiling+0.000001)errors.push("Proposed allocations exceed the approved award ceiling.");
 return {valid:errors.length===0,errors,total};
}
export function validBudgetEvidenceReference(reference:string){
 return /^(vault|s3|gs):\/\/[a-zA-Z0-9][a-zA-Z0-9._/-]{2,490}$/.test(reference)&&!reference.split("/").includes("..");
}
export function allocationDelta(baseline:Allocation[],proposed:Allocation[]){
 const old=new Map(baseline.map(x=>[x.category,x.amount]));const next=new Map(proposed.map(x=>[x.category,x.amount]));
 return [...new Set([...old.keys(),...next.keys()])].sort().map(category=>({category,before:old.get(category)||0,after:next.get(category)||0,delta:(next.get(category)||0)-(old.get(category)||0)})).filter(x=>x.delta!==0);
}
