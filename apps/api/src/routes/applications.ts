import {Router} from "express";
import {Types} from "mongoose";
import {z} from "zod";
import {authenticate} from "../middleware/authenticate.js";
import {User} from "../models/User.js";
import {Application} from "../models/Application.js";
import {FundingOpportunity} from "../models/FundingOpportunity.js";

export const applicationsRouter=Router();
applicationsRouter.use(authenticate);
applicationsRouter.use((req,res,next)=>req.actor?.accountType==="applicant"?next():res.status(403).json({error:{code:"APPLICANT_ONLY",message:"An applicant account is required"}}));

const responseSchema=z.record(z.string(),z.unknown());
function validateResponses(criteria:Array<{key:string;label:string;responseType:string;required:boolean;options?:string[]}>,responses:Record<string,unknown>,complete:boolean){
 const allowed=new Set(criteria.map(c=>c.key));
 if(Object.keys(responses).some(key=>!allowed.has(key)))return "Responses contain unknown question keys";
 for(const c of criteria){
  const value=responses[c.key];
  if(value===undefined||value===null||value===""){if(complete&&c.required)return `Answer required: ${c.label}`;continue;}
  if(c.responseType==="boolean"&&typeof value!=="boolean")return `Answer must be true or false: ${c.label}`;
  if(c.responseType==="text"&&(typeof value!=="string"||value.length>5000))return `Answer must be text up to 5000 characters: ${c.label}`;
  if(c.responseType==="number"&&(typeof value!=="number"||!Number.isFinite(value)))return `Answer must be a valid number: ${c.label}`;
  if(c.responseType==="single_select"&&(typeof value!=="string"||!(c.options||[]).includes(value)))return `Choose a valid option: ${c.label}`;
 }
 return null;
}
const idValid=(value:unknown):value is string=>typeof value==="string"&&Types.ObjectId.isValid(value);

applicationsRouter.get("/",async(req,res,next)=>{try{
 const items=await Application.find({applicantId:req.actor!.id}).sort({updatedAt:-1}).limit(100).lean();
 res.json({items});
}catch(e){next(e);}});

applicationsRouter.post("/",async(req,res,next)=>{try{
 const parsed=z.object({opportunityId:z.string().refine(Types.ObjectId.isValid)}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"A valid opportunityId is required"}});
 const now=new Date();
 const opportunity=await FundingOpportunity.findOne({_id:parsed.data.opportunityId,status:"published",opensAt:{$lte:now},closesAt:{$gt:now}}).populate("programId","name").populate("organizationId","name").lean() as any;
 if(!opportunity)return res.status(404).json({error:{code:"OPPORTUNITY_UNAVAILABLE",message:"This funding opportunity is not currently accepting applications"}});
 const existing=await Application.findOne({applicantId:req.actor!.id,opportunityId:opportunity._id}).lean();
 if(existing)return res.status(409).json({error:{code:"APPLICATION_EXISTS",message:"You already have an application for this opportunity"},application:existing});
 const application=await Application.create({applicantId:req.actor!.id,organizationId:opportunity.organizationId._id,opportunityId:opportunity._id,opportunitySnapshot:{title:opportunity.title,code:opportunity.code,organizationName:opportunity.organizationId.name,programName:opportunity.programId.name,criteriaVersion:1,eligibilityCriteria:opportunity.eligibilityCriteria},responses:{},status:"draft"});
 res.status(201).json({application});
}catch(e){if((e as {code?:number})?.code===11000)return res.status(409).json({error:{code:"APPLICATION_EXISTS",message:"You already have an application for this opportunity"}});next(e);}});

applicationsRouter.patch("/:applicationId",async(req,res,next)=>{try{
 if(!idValid(req.params.applicationId))return res.status(404).json({error:{code:"NOT_FOUND",message:"Application not found"}});
 const parsed=z.object({responses:responseSchema}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Responses must be an object"}});
 const application=await Application.findOne({_id:req.params.applicationId,applicantId:req.actor!.id});
 if(!application)return res.status(404).json({error:{code:"NOT_FOUND",message:"Application not found"}});
 if(application.status!=="draft")return res.status(409).json({error:{code:"APPLICATION_LOCKED",message:"Submitted applications cannot be edited"}});
 const issue=validateResponses(application.opportunitySnapshot.eligibilityCriteria as any,parsed.data.responses,false);
 if(issue)return res.status(400).json({error:{code:"INVALID_RESPONSE",message:issue}});
 application.responses=parsed.data.responses;await application.save();
 res.json({application});
}catch(e){next(e);}});

applicationsRouter.post("/:applicationId/submit",async(req,res,next)=>{try{
 if(!idValid(req.params.applicationId))return res.status(404).json({error:{code:"NOT_FOUND",message:"Application not found"}});
 const application=await Application.findOne({_id:req.params.applicationId,applicantId:req.actor!.id});
 if(!application)return res.status(404).json({error:{code:"NOT_FOUND",message:"Application not found"}});
 if(application.status!=="draft")return res.status(409).json({error:{code:"APPLICATION_LOCKED",message:"This application has already been submitted"}});
 const issue=validateResponses(application.opportunitySnapshot.eligibilityCriteria as any,(application.responses||{}) as Record<string,unknown>,true);
 if(issue)return res.status(400).json({error:{code:"INCOMPLETE_APPLICATION",message:issue}});
 const opportunity=await FundingOpportunity.findOne({_id:application.opportunityId,status:"published",opensAt:{$lte:new Date()},closesAt:{$gt:new Date()}}).select("_id");
 if(!opportunity)return res.status(409).json({error:{code:"APPLICATION_WINDOW_CLOSED",message:"The opportunity is no longer accepting submissions"}});
 application.status="submitted";application.submittedAt=new Date();await application.save();
 res.json({application});
}catch(e){next(e);}});

applicationsRouter.get("/:applicationId",async(req,res,next)=>{try{
 if(!idValid(req.params.applicationId))return res.status(404).json({error:{code:"NOT_FOUND",message:"Application not found"}});
 const application=await Application.findOne({_id:req.params.applicationId,applicantId:req.actor!.id}).lean();
 if(!application)return res.status(404).json({error:{code:"NOT_FOUND",message:"Application not found"}});
 res.json({application});
}catch(e){next(e);}});
