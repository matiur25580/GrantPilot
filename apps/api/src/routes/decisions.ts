import {Router} from "express";
import {Types} from "mongoose";
import {z} from "zod";
import {authenticate} from "../middleware/authenticate.js";
import {requireOrganizationRole,requireRoles} from "../middleware/organizationAccess.js";
import {Application} from "../models/Application.js";
import {ApplicationReview} from "../models/ApplicationReview.js";
import {FundingOpportunity} from "../models/FundingOpportunity.js";
import {GrantDecision} from "../models/GrantDecision.js";

export const decisionsRouter=Router();
decisionsRouter.use(authenticate);
const decisionManagers=["owner","program_administrator","grants_officer"] as const;
const validId=(v:unknown):v is string=>typeof v==="string"&&Types.ObjectId.isValid(v);
const decisionInput=z.object({
 applicationId:z.string().refine(Types.ObjectId.isValid),
 outcome:z.enum(["selected_for_award","declined","waitlisted","request_information"]),
 rationale:z.string().trim().min(20).max(4000),
 awardAmount:z.number().finite().min(0).optional(),
 committeeReference:z.string().trim().max(120).optional()
}).superRefine((v,ctx)=>{
 if(v.outcome==="selected_for_award"&&v.awardAmount===undefined)ctx.addIssue({code:"custom",message:"Award amount is required when selecting an application",path:["awardAmount"]});
 if(v.outcome!=="selected_for_award"&&v.awardAmount!==undefined)ctx.addIssue({code:"custom",message:"Award amount is only valid for selected applications",path:["awardAmount"]});
});

decisionsRouter.get("/:organizationId/decision-queue",requireOrganizationRole,requireRoles(...decisionManagers),async(req,res,next)=>{
 try{
  const org=res.locals.organizationId;
  const [applications,reviews,decisions]=await Promise.all([
   Application.find({organizationId:org,status:"submitted"}).select("-responses").sort({submittedAt:1}).limit(200).lean(),
   ApplicationReview.find({organizationId:org,status:"submitted"}).sort({submittedAt:-1}).lean(),
   GrantDecision.find({organizationId:org}).lean()
  ]);
  const reviewByApp=new Map(reviews.map(r=>[r.applicationId.toString(),r]));
  const decisionByApp=new Map(decisions.map(d=>[d.applicationId.toString(),d]));
  res.json({items:applications.filter(a=>reviewByApp.has(a._id.toString())).map(application=>({
   application,
   review:reviewByApp.get(application._id.toString()),
   decision:decisionByApp.get(application._id.toString())||null
  }))});
 }catch(error){next(error);}
});

decisionsRouter.get("/:organizationId/decisions",requireOrganizationRole,requireRoles(...decisionManagers),async(req,res,next)=>{
 try{
  const items=await GrantDecision.find({organizationId:res.locals.organizationId}).sort({decidedAt:-1}).limit(200).lean();
  res.json({items});
 }catch(error){next(error);}
});

decisionsRouter.post("/:organizationId/decisions",requireOrganizationRole,requireRoles(...decisionManagers),async(req,res,next)=>{
 try{
  const parsed=decisionInput.safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Provide a valid application, outcome and decision rationale",details:parsed.error.flatten()}});
  const org=res.locals.organizationId;
  const application=await Application.findOne({_id:parsed.data.applicationId,organizationId:org,status:"submitted"}).select("_id applicantId opportunityId opportunitySnapshot");
  if(!application)return res.status(404).json({error:{code:"NOT_FOUND",message:"Submitted application not found"}});
  const review=await ApplicationReview.findOne({organizationId:org,applicationId:application._id,status:"submitted"}).select("_id");
  if(!review)return res.status(409).json({error:{code:"REVIEW_REQUIRED",message:"A completed reviewer evaluation is required before recording a decision"}});
  const opportunity=await FundingOpportunity.findOne({_id:application.opportunityId,organizationId:org}).select("title code currency minimumAward maximumAward");
  if(!opportunity)return res.status(409).json({error:{code:"OPPORTUNITY_UNAVAILABLE",message:"Funding opportunity is unavailable"}});
  if(parsed.data.outcome==="selected_for_award"&&(parsed.data.awardAmount===undefined||parsed.data.awardAmount<opportunity.minimumAward||parsed.data.awardAmount>opportunity.maximumAward))
   return res.status(400).json({error:{code:"AWARD_AMOUNT_OUT_OF_RANGE",message:"Award amount must be within the opportunity's published minimum and maximum"}});
  const decision=await GrantDecision.create({
   organizationId:org,applicationId:application._id,reviewId:review._id,applicantId:application.applicantId,
   decidedById:new Types.ObjectId(req.actor!.id),outcome:parsed.data.outcome,rationale:parsed.data.rationale,
   ...(parsed.data.outcome==="selected_for_award"?{awardAmount:parsed.data.awardAmount,currency:opportunity.currency}:{}),
   opportunitySnapshot:{title:opportunity.title,code:opportunity.code,minimumAward:opportunity.minimumAward,maximumAward:opportunity.maximumAward},
   committeeReference:parsed.data.committeeReference,decidedAt:new Date()
  });
  res.status(201).json({decision});
 }catch(error){
  if((error as {code?:number})?.code===11000)return res.status(409).json({error:{code:"DECISION_ALREADY_RECORDED",message:"A decision has already been recorded for this application; decisions are immutable"}});
  next(error);
 }
});
