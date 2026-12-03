import {Router} from "express";
import mongoose,{Types} from "mongoose";
import {z} from "zod";
import {authenticate} from "../middleware/authenticate.js";
import {requireOrganizationRole,requireRoles} from "../middleware/organizationAccess.js";
import {GrantAgreement} from "../models/GrantAgreement.js";
import {GrantChangeRequest} from "../models/GrantChangeRequest.js";
import {GrantBudgetPlan,COST_CATEGORIES} from "../models/GrantBudgetPlan.js";
import {GrantBudgetReforecast} from "../models/GrantBudgetReforecast.js";
import {validBudgetEvidenceReference,validateAllocations,allocationDelta} from "../budget-reforecast.js";
export const budgetReforecastRouter=Router();budgetReforecastRouter.use(authenticate);
const programRoles=["owner","program_administrator","grants_officer"] as const;
const financeRoles=["owner","finance_officer"] as const;
const allocations=z.array(z.object({category:z.enum(COST_CATEGORIES),amount:z.number().finite().min(0).max(1_000_000_000_000)}).strict()).min(1).max(COST_CATEGORIES.length).superRefine((v,ctx)=>{if(new Set(v.map(x=>x.category)).size!==v.length)ctx.addIssue({code:"custom",message:"Budget categories must be unique"});});
const evidence=z.array(z.object({reference:z.string().trim().min(8).max(500),description:z.string().trim().min(3).max(500)}).strict()).max(20);
const baselineInput=z.object({allocations}).strict();
const proposalInput=z.object({changeRequestId:z.string().refine(Types.ObjectId.isValid),expectedVersion:z.number().int().min(0),allocations, effectiveAt:z.string().datetime(),impactNarrative:z.string().trim().min(30).max(4000),evidenceReferences:evidence.default([])}).strict();
const reviewInput=z.object({decision:z.enum(["approved","rejected","revision_requested"]),note:z.string().trim().min(12).max(1000),expectedVersion:z.number().int().min(1)}).strict();
function invalid(res:any,code:string,message:string,status=400){return res.status(status).json({error:{code,message}});}
function evidenceValid(items:{reference:string}[]){return items.every(x=>validBudgetEvidenceReference(x.reference));}
budgetReforecastRouter.post("/:organizationId/agreements/:agreementId/budget-baseline",requireOrganizationRole,requireRoles(...financeRoles),async(req,res,next)=>{try{
 if(typeof req.params.agreementId!=="string"||!Types.ObjectId.isValid(req.params.agreementId))return invalid(res,"NOT_FOUND","Accepted agreement not found",404);
 const p=baselineInput.safeParse(req.body);if(!p.success)return invalid(res,"VALIDATION_ERROR","Provide valid baseline budget allocations");
 const agreement=await GrantAgreement.findOne({_id:req.params.agreementId,organizationId:res.locals.organizationId,status:"accepted"}).select("_id awardAmount currency");
 if(!agreement)return invalid(res,"AGREEMENT_NOT_FOUND","An accepted agreement in this organization is required",404);
 const check=validateAllocations(p.data.allocations,agreement.awardAmount);if(!check.valid)return invalid(res,"INVALID_BASELINE",check.errors.join(" "));
 const now=new Date(),actor=new Types.ObjectId(req.actor!.id);
 const plan=await GrantBudgetPlan.create({organizationId:res.locals.organizationId,agreementId:agreement._id,currency:agreement.currency,awardCeiling:agreement.awardAmount,baselineAllocations:p.data.allocations,activeAllocations:p.data.allocations,currentVersion:0,createdBy:actor,events:[{type:"baseline_recorded",actorId:actor,at:now,version:0,note:"Finance recorded the initial approved internal budget baseline"}]});
 res.status(201).json({plan});
 }catch(e){if((e as {code?:number})?.code===11000)return invalid(res,"BASELINE_EXISTS","A budget baseline already exists for this agreement",409);next(e);}});
budgetReforecastRouter.get("/:organizationId/budget-plans",requireOrganizationRole,requireRoles(...programRoles,"finance_officer","auditor"),async(req,res,next)=>{try{
 const q=z.object({page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(50).default(20)}).safeParse(req.query);if(!q.success)return invalid(res,"VALIDATION_ERROR","Invalid pagination");
 const filter={organizationId:res.locals.organizationId};const [items,total]=await Promise.all([GrantBudgetPlan.find(filter).sort({updatedAt:-1,_id:1}).skip((q.data.page-1)*q.data.limit).limit(q.data.limit).populate("agreementId","opportunitySnapshot status applicantId").lean(),GrantBudgetPlan.countDocuments(filter)]);
 res.json({items,meta:{page:q.data.page,limit:q.data.limit,total,pages:Math.ceil(total/q.data.limit)}});
 }catch(e){next(e);}});
budgetReforecastRouter.get("/:organizationId/budget-reforecasts",requireOrganizationRole,requireRoles(...programRoles,"finance_officer","auditor"),async(req,res,next)=>{try{
 const q=z.object({agreementId:z.string().refine(Types.ObjectId.isValid).optional(),status:z.enum(["submitted","program_approved","authorized","rejected","revision_requested"]).optional(),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(50).default(20)}).safeParse(req.query);if(!q.success)return invalid(res,"VALIDATION_ERROR","Invalid reforecast filters");
 const filter:any={organizationId:res.locals.organizationId};if(q.data.agreementId)filter.agreementId=q.data.agreementId;if(q.data.status)filter.status=q.data.status;
 const [items,total]=await Promise.all([GrantBudgetReforecast.find(filter).sort({createdAt:-1,_id:1}).skip((q.data.page-1)*q.data.limit).limit(q.data.limit).populate("agreementId","opportunitySnapshot status").populate("changeRequestId","requestType status rationale").populate("preparedBy programReview.actorId financeReview.actorId","displayName email").lean(),GrantBudgetReforecast.countDocuments(filter)]);
 res.json({items,meta:{page:q.data.page,limit:q.data.limit,total,pages:Math.ceil(total/q.data.limit)}});
 }catch(e){next(e);}});
budgetReforecastRouter.post("/:organizationId/agreements/:agreementId/budget-reforecasts",requireOrganizationRole,requireRoles(...programRoles),async(req,res,next)=>{try{
 if(typeof req.params.agreementId!=="string"||!Types.ObjectId.isValid(req.params.agreementId))return invalid(res,"NOT_FOUND","Accepted agreement not found",404);
 const p=proposalInput.safeParse(req.body);if(!p.success)return invalid(res,"VALIDATION_ERROR","Provide a valid approved change request, expected version and allocation proposal");
 if(!evidenceValid(p.data.evidenceReferences))return invalid(res,"INVALID_EVIDENCE_REFERENCE","Evidence must use approved private-storage references only");
 const organizationId=res.locals.organizationId,actor=new Types.ObjectId(req.actor!.id);
 const [agreement,plan,changeRequest]=await Promise.all([
 GrantAgreement.findOne({_id:req.params.agreementId,organizationId,status:"accepted"}).select("_id awardAmount currency acceptedAt"),
 GrantBudgetPlan.findOne({agreementId:req.params.agreementId,organizationId}),
 GrantChangeRequest.findOne({_id:p.data.changeRequestId,agreementId:req.params.agreementId,organizationId,status:"approved"})
 ]);
 if(!agreement||!plan)return invalid(res,"BASELINE_REQUIRED","An accepted agreement with a recorded budget baseline is required",409);
 if(!changeRequest)return invalid(res,"APPROVED_CHANGE_REQUEST_REQUIRED","An approved change request for this agreement is required",409);
 if(plan.currentVersion!==p.data.expectedVersion)return invalid(res,"STALE_BUDGET_VERSION","Budget baseline changed; reload before preparing a reforecast",409);
 if(agreement.acceptedAt&&new Date(p.data.effectiveAt)<agreement.acceptedAt)return invalid(res,"INVALID_EFFECTIVE_DATE","Reforecast effective date cannot predate agreement acceptance");
 if(p.data.allocations.reduce((n,x)=>n+x.amount,0)>plan.awardCeiling)return invalid(res,"AWARD_CEILING_EXCEEDED","Proposed allocations exceed the fixed award ceiling");
 const check=validateAllocations(p.data.allocations,plan.awardCeiling);if(!check.valid)return invalid(res,"INVALID_ALLOCATIONS",check.errors.join(" "));
 const latest=await GrantBudgetReforecast.findOne({organizationId,agreementId:agreement._id}).sort({version:-1}).select("version").lean();
 const version=((latest as any)?.version||0)+1,now=new Date();
 const item=await GrantBudgetReforecast.create({organizationId,agreementId:agreement._id,budgetPlanId:plan._id,changeRequestId:changeRequest._id,version,baseVersion:plan.currentVersion,currency:plan.currency,awardCeiling:plan.awardCeiling,baselineAllocations:plan.activeAllocations,proposedAllocations:p.data.allocations,effectiveAt:new Date(p.data.effectiveAt),impactNarrative:p.data.impactNarrative,evidenceReferences:p.data.evidenceReferences,preparedBy:actor,status:"submitted",events:[{type:"submitted",actorId:actor,at:now,note:"Budget reforecast submitted for independent program and finance review"}]});
 res.status(201).json({item,delta:allocationDelta(plan.activeAllocations,p.data.allocations)});
 }catch(e){if((e as {code?:number})?.code===11000)return invalid(res,"REFORECAST_CONFLICT","A reforecast version or active review already exists; reload and retry",409);next(e);}});
budgetReforecastRouter.patch("/:organizationId/budget-reforecasts/:reforecastId/program-review",requireOrganizationRole,requireRoles(...programRoles),async(req,res,next)=>{try{
 if(typeof req.params.reforecastId!=="string"||!Types.ObjectId.isValid(req.params.reforecastId))return invalid(res,"NOT_FOUND","Reforecast not found",404);
 const p=reviewInput.safeParse(req.body);if(!p.success)return invalid(res,"VALIDATION_ERROR","Provide a valid program decision, note and expected version");
 const organizationId=res.locals.organizationId,actor=new Types.ObjectId(req.actor!.id),item=await GrantBudgetReforecast.findOne({_id:req.params.reforecastId,organizationId,status:"submitted"});
 if(!item)return invalid(res,"NOT_REVIEWABLE","Submitted reforecast not found",404);
 if(item.preparedBy.toString()===actor.toString())return invalid(res,"SEGREGATION_OF_DUTIES","The reforecast preparer cannot provide program approval",403);
 if(item.baseVersion!==p.data.expectedVersion)return invalid(res,"STALE_BUDGET_VERSION","Reforecast version is stale",409);
 const type=p.data.decision==="approved"?"program_approved":p.data.decision;
 const changed=await GrantBudgetReforecast.findOneAndUpdate({_id:item._id,organizationId,status:"submitted",baseVersion:p.data.expectedVersion,preparedBy:{$ne:actor}},{$set:{status:p.data.decision==="approved"?"program_approved":p.data.decision,programReview:{actorId:actor,decisionAt:new Date(),note:p.data.note}},$push:{events:{type,actorId:actor,at:new Date(),note:p.data.note}}},{new:true,runValidators:true});
 if(!changed)return invalid(res,"CONCURRENT_REVIEW","Reforecast changed during program review",409);res.json({item:changed});
 }catch(e){next(e);}});
budgetReforecastRouter.patch("/:organizationId/budget-reforecasts/:reforecastId/finance-review",requireOrganizationRole,requireRoles(...financeRoles),async(req,res,next)=>{try{
 if(typeof req.params.reforecastId!=="string"||!Types.ObjectId.isValid(req.params.reforecastId))return invalid(res,"NOT_FOUND","Reforecast not found",404);
 const p=reviewInput.safeParse(req.body);if(!p.success)return invalid(res,"VALIDATION_ERROR","Provide a valid finance decision, note and expected version");
 const organizationId=res.locals.organizationId,actor=new Types.ObjectId(req.actor!.id),item=await GrantBudgetReforecast.findOne({_id:req.params.reforecastId,organizationId,status:"program_approved"});
 if(!item)return invalid(res,"NOT_REVIEWABLE","Program-approved reforecast not found",404);
 if(item.baseVersion!==p.data.expectedVersion)return invalid(res,"STALE_BUDGET_VERSION","Reforecast version is stale",409);
 if(item.preparedBy.toString()===actor.toString()||item.programReview?.actorId.toString()===actor.toString())return invalid(res,"SEGREGATION_OF_DUTIES","Finance reviewer must differ from preparer and program reviewer",403);
 const plan=await GrantBudgetPlan.findOne({_id:item.budgetPlanId,organizationId,currentVersion:item.baseVersion});
 if(!plan)return invalid(res,"STALE_BUDGET_VERSION","Budget plan changed after this reforecast was prepared",409);
 if(p.data.decision!=="approved"){
 const changed=await GrantBudgetReforecast.findOneAndUpdate({_id:item._id,organizationId,status:"program_approved"},{$set:{status:p.data.decision,financeReview:{actorId:actor,decisionAt:new Date(),note:p.data.note}},$push:{events:{type:p.data.decision,actorId:actor,at:new Date(),note:p.data.note}}},{new:true,runValidators:true});
 if(!changed)return invalid(res,"CONCURRENT_REVIEW","Reforecast changed during finance review",409);return res.json({item:changed});
 }
 const now=new Date();
 const updatedPlan=await GrantBudgetPlan.findOneAndUpdate({_id:plan._id,organizationId,currentVersion:item.baseVersion},{$set:{activeAllocations:item.proposedAllocations},$inc:{currentVersion:1},$push:{events:{type:"reforecast_authorized",actorId:actor,at:now,version:item.version,note:p.data.note}}},{new:true,runValidators:true});
 if(!updatedPlan)return invalid(res,"STALE_BUDGET_VERSION","Another reforecast was authorized first",409);
 const changed=await GrantBudgetReforecast.findOneAndUpdate({_id:item._id,organizationId,status:"program_approved",baseVersion:item.baseVersion},{$set:{status:"authorized",financeReview:{actorId:actor,decisionAt:now,note:p.data.note}},$push:{events:{type:"finance_authorized",actorId:actor,at:now,note:p.data.note}}},{new:true,runValidators:true});
 if(!changed)return invalid(res,"RECONCILIATION_REQUIRED","Budget plan was advanced but reforecast authorization record needs reconciliation",500);
 res.json({item:changed,plan:updatedPlan,delta:allocationDelta(item.baselineAllocations,item.proposedAllocations)});
 }catch(e){next(e);}});
budgetReforecastRouter.get("/:organizationId/budget-reforecasts/:reforecastId",requireOrganizationRole,requireRoles(...programRoles,"finance_officer","auditor"),async(req,res,next)=>{try{
 if(typeof req.params.reforecastId!=="string"||!Types.ObjectId.isValid(req.params.reforecastId))return invalid(res,"NOT_FOUND","Reforecast not found",404);
 const item=await GrantBudgetReforecast.findOne({_id:req.params.reforecastId,organizationId:res.locals.organizationId}).populate("agreementId","opportunitySnapshot status").populate("changeRequestId","requestType status rationale").populate("preparedBy programReview.actorId financeReview.actorId","displayName email").lean();
 if(!item)return invalid(res,"NOT_FOUND","Reforecast not found",404);
 res.json({item,delta:allocationDelta(item.baselineAllocations,item.proposedAllocations)});
 }catch(e){next(e);}});
