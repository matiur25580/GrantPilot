import {Router} from "express";
import {Types} from "mongoose";
import {z} from "zod";
import {authenticate} from "../middleware/authenticate.js";
import {requireOrganizationRole,requireRoles} from "../middleware/organizationAccess.js";
import {Application} from "../models/Application.js";
import {ApplicationReview} from "../models/ApplicationReview.js";
import {Membership} from "../models/Membership.js";
import {User} from "../models/User.js";

export const reviewsRouter=Router();
reviewsRouter.use(authenticate);
const managers=["owner","program_administrator","grants_officer"] as const;
const reviewers=["owner","program_administrator","grants_officer","reviewer"] as const;
const id=(v:unknown):v is string=>typeof v==="string"&&Types.ObjectId.isValid(v);
reviewsRouter.get("/:organizationId/applications",requireOrganizationRole,requireRoles(...reviewers),async(req,res,next)=>{try{
 const page=Math.max(1,Math.min(10000,Number(req.query.page)||1)),limit=Math.max(1,Math.min(100,Number(req.query.limit)||25));
 const org=res.locals.organizationId,filter:any={organizationId:org,status:"submitted"};
 if(res.locals.membershipRole==="reviewer"){const assigned=await ApplicationReview.find({organizationId:org,assignedReviewerId:req.actor!.id}).distinct("applicationId");filter._id={$in:assigned};}
 if(req.query.q&&typeof req.query.q==="string"){const q=req.query.q.trim().slice(0,100);filter.$or=[{"opportunitySnapshot.title":{$regex:q,$options:"i"}},{"opportunitySnapshot.code":{$regex:q,$options:"i"}}];}
 const [items,total]=await Promise.all([Application.find(filter).select("-responses").sort({submittedAt:1}).skip((page-1)*limit).limit(limit).lean(),Application.countDocuments(filter)]);
 const reviews=await ApplicationReview.find({organizationId:org,applicationId:{$in:items.map(x=>x._id)}}).lean();
 const byId=new Map(reviews.map(x=>[x.applicationId.toString(),x]));
 res.json({items:items.map(x=>({...x,review:byId.get(x._id.toString())||null})),page,limit,total,pages:Math.ceil(total/limit)});
 }catch(e){next(e);}});
reviewsRouter.get("/:organizationId/applications/:applicationId",requireOrganizationRole,requireRoles(...reviewers),async(req,res,next)=>{try{
 if(!id(req.params.applicationId))return res.status(404).json({error:{code:"NOT_FOUND",message:"Application not found"}});
 const org=res.locals.organizationId;
 const filter:any={_id:req.params.applicationId,organizationId:org,status:"submitted"};
 if(res.locals.membershipRole==="reviewer"){const assigned=await ApplicationReview.exists({organizationId:org,applicationId:req.params.applicationId,assignedReviewerId:req.actor!.id});if(!assigned)return res.status(404).json({error:{code:"NOT_FOUND",message:"Application not found"}});}
 const application=await Application.findOne(filter).lean();
 if(!application)return res.status(404).json({error:{code:"NOT_FOUND",message:"Application not found"}});
 res.json({application});
 }catch(e){next(e);}});
reviewsRouter.post("/:organizationId/applications/:applicationId/assign",requireOrganizationRole,requireRoles(...managers),async(req,res,next)=>{try{
 if(!id(req.params.applicationId))return res.status(404).json({error:{code:"NOT_FOUND",message:"Application not found"}});
 const parsed=z.object({reviewerUserId:z.string().refine(Types.ObjectId.isValid)}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"A valid reviewerUserId is required"}});
 const org=res.locals.organizationId;
 const application=await Application.findOne({_id:req.params.applicationId,organizationId:org,status:"submitted"}).select("_id applicantId");
 if(!application)return res.status(404).json({error:{code:"NOT_FOUND",message:"Submitted application not found"}});
 const member=await Membership.findOne({organizationId:org,userId:parsed.data.reviewerUserId,status:"active",role:"reviewer"}).select("_id");
 if(!member)return res.status(400).json({error:{code:"INVALID_REVIEWER",message:"Assignee must be an active reviewer in this organization"}});
 const actor=new Types.ObjectId(req.actor!.id);
 let review=await ApplicationReview.findOne({organizationId:org,applicationId:application._id});
 if(review?.status==="submitted")return res.status(409).json({error:{code:"REVIEW_LOCKED",message:"A submitted review cannot be reassigned"}});
 if(review){review.events.push({type:"reassigned",actorId:actor,reviewerId:new Types.ObjectId(parsed.data.reviewerUserId),detail:"Reviewer assignment changed"});review.assignedReviewerId=new Types.ObjectId(parsed.data.reviewerUserId);review.assignedById=actor;review.status="assigned";review.set("scores",[]);review.recommendation=undefined;review.overallComment=undefined;review.submittedAt=undefined;await review.save();}
 else review=await ApplicationReview.create({organizationId:org,applicationId:application._id,applicantId:application.applicantId,assignedReviewerId:new Types.ObjectId(parsed.data.reviewerUserId),assignedById:actor,events:[{type:"assigned",actorId:actor,reviewerId:parsed.data.reviewerUserId,detail:"Reviewer assigned"}]});
 res.status(201).json({review});
 }catch(e){if((e as {code?:number})?.code===11000)return res.status(409).json({error:{code:"ALREADY_ASSIGNED",message:"Application already has a review assignment"}});next(e);}});
reviewsRouter.get("/:organizationId/reviews",requireOrganizationRole,requireRoles(...reviewers),async(req,res,next)=>{try{
 const role=res.locals.membershipRole;
 const filter:any={organizationId:res.locals.organizationId};
 if(role==="reviewer")filter.assignedReviewerId=req.actor!.id;
 const items=await ApplicationReview.find(filter).sort({updatedAt:-1}).limit(100).populate({path:"applicationId",select:"opportunitySnapshot submittedAt status"}).populate({path:"assignedReviewerId",select:"displayName email"}).lean();
 res.json({items});
 }catch(e){next(e);}});
reviewsRouter.post("/:organizationId/reviews/:reviewId/submit",requireOrganizationRole,requireRoles(...reviewers),async(req,res,next)=>{try{
 if(!id(req.params.reviewId))return res.status(404).json({error:{code:"NOT_FOUND",message:"Review not found"}});
 const parsed=z.object({scores:z.array(z.object({criterionKey:z.string().min(2).max(40),score:z.number().int().min(1).max(5),rationale:z.string().trim().min(10).max(2000)})).min(1).max(40),recommendation:z.enum(["advance","decline","more_information"]),overallComment:z.string().trim().min(10).max(4000)}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Provide criterion scores, rationale, recommendation and an overall comment",details:parsed.error.flatten()}});
 if(new Set(parsed.data.scores.map(x=>x.criterionKey)).size!==parsed.data.scores.length)return res.status(400).json({error:{code:"DUPLICATE_CRITERIA",message:"Each criterion may be scored only once"}});
 const filter:any={_id:req.params.reviewId,organizationId:res.locals.organizationId,status:"assigned"};
 if(res.locals.membershipRole==="reviewer")filter.assignedReviewerId=req.actor!.id;
 const review=await ApplicationReview.findOne(filter);
 if(!review)return res.status(404).json({error:{code:"NOT_FOUND",message:"Assigned review not found"}});
 const app=await Application.findOne({_id:review.applicationId,organizationId:res.locals.organizationId,status:"submitted"}).select("opportunitySnapshot.eligibilityCriteria");
 if(!app)return res.status(409).json({error:{code:"APPLICATION_UNAVAILABLE",message:"Submitted application is unavailable"}});
 const allowed=new Set((app.opportunitySnapshot?.eligibilityCriteria||[]).map(x=>x.key));
 if(parsed.data.scores.some(x=>!allowed.has(x.criterionKey))||parsed.data.scores.length!==allowed.size)return res.status(400).json({error:{code:"CRITERIA_MISMATCH",message:"Score every snapshotted application criterion exactly once"}});
 review.set("scores",parsed.data.scores);review.recommendation=parsed.data.recommendation;review.overallComment=parsed.data.overallComment;review.status="submitted";review.submittedAt=new Date();review.events.push({type:"review_submitted",actorId:new Types.ObjectId(req.actor!.id),reviewerId:review.assignedReviewerId,detail:"Review submitted and locked"});await review.save();
 res.json({review,scoreSummary:{total:review.scores.reduce((n,x)=>n+x.score,0),maximum:review.scores.length*5,average:Number((review.scores.reduce((n,x)=>n+x.score,0)/review.scores.length).toFixed(2))}});
 }catch(e){next(e);}});
reviewsRouter.get("/:organizationId/reviewers",requireOrganizationRole,requireRoles(...managers),async(req,res,next)=>{try{
 const members=await Membership.find({organizationId:res.locals.organizationId,status:"active",role:"reviewer"}).select("userId").lean();
 const users=await User.find({_id:{$in:members.map(m=>m.userId)},status:"active"}).select("displayName email").lean();
 res.json({items:users});
 }catch(e){next(e);}});
