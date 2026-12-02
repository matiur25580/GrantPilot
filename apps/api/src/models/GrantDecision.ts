import {Schema,model} from "mongoose";

const decisionSchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 applicationId:{type:Schema.Types.ObjectId,ref:"Application",required:true},
 reviewId:{type:Schema.Types.ObjectId,ref:"ApplicationReview",required:true},
 applicantId:{type:Schema.Types.ObjectId,ref:"User",required:true},
 decidedById:{type:Schema.Types.ObjectId,ref:"User",required:true},
 outcome:{type:String,enum:["selected_for_award","declined","waitlisted","request_information"],required:true},
 rationale:{type:String,trim:true,minlength:20,maxlength:4000,required:true},
 awardAmount:{type:Number,min:0},
 currency:{type:String,uppercase:true,match:/^[A-Z]{3}$/},
 opportunitySnapshot:{title:{type:String,required:true},code:{type:String,required:true},minimumAward:{type:Number,required:true},maximumAward:{type:Number,required:true}},
 committeeReference:{type:String,trim:true,maxlength:120},
 decidedAt:{type:Date,required:true,default:Date.now}
},{timestamps:true});
decisionSchema.index({organizationId:1,applicationId:1},{unique:true});
decisionSchema.index({organizationId:1,outcome:1,decidedAt:-1});
export const GrantDecision=model("GrantDecision",decisionSchema);
