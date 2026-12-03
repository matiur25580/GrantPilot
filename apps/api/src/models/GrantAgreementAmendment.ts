import {Schema,model} from "mongoose";
const milestoneSchema=new Schema({key:{type:String,required:true},title:{type:String,trim:true,minlength:3,maxlength:160,required:true},dueAt:{type:Date,required:true},plannedAmount:{type:Number,min:0,required:true}},{_id:false});
const eventSchema=new Schema({type:{type:String,enum:["prepared","authorized","rejected"],required:true,immutable:true},actorId:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},at:{type:Date,required:true,default:Date.now,immutable:true},note:{type:String,trim:true,minlength:10,maxlength:1000,required:true,immutable:true}},{_id:false});
const schema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,immutable:true},
 changeRequestId:{type:Schema.Types.ObjectId,ref:"GrantChangeRequest",required:true,immutable:true},
 agreementId:{type:Schema.Types.ObjectId,ref:"GrantAgreement",required:true,immutable:true},
 preparedBy:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
 changeRequestReviewer:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
 baseline:{awardAmount:{type:Number,min:0,required:true},currency:{type:String,uppercase:true,match:/^[A-Z]{3}$/,required:true},milestones:{type:[milestoneSchema],default:[]}},
 proposed:{awardAmount:{type:Number,min:0,required:true},currency:{type:String,uppercase:true,match:/^[A-Z]{3}$/,required:true},milestones:{type:[milestoneSchema],default:[]},summary:{type:String,trim:true,minlength:30,maxlength:5000,required:true}},
 status:{type:String,enum:["prepared","authorized","rejected"],default:"prepared",required:true},
 reviewedBy:{type:Schema.Types.ObjectId,ref:"User",default:null},reviewedAt:{type:Date,default:null},reviewNote:{type:String,trim:true,maxlength:1000,default:""},
 events:{type:[eventSchema],default:[]}
},{timestamps:true,versionKey:false});
schema.index({organizationId:1,changeRequestId:1},{unique:true});
schema.index({organizationId:1,status:1,createdAt:-1});
schema.pre("validate",function(){if(this.status==="authorized"&&(!this.reviewedBy||!this.reviewedAt||!this.reviewNote))this.invalidate("reviewedAt","Authorized amendments require a separate reviewer and reasoned decision.");});
export const GrantAgreementAmendment=model("GrantAgreementAmendment",schema);
