import {Schema,model} from "mongoose";
const evidenceSchema=new Schema({reference:{type:String,trim:true,minlength:8,maxlength:300,required:true},fileName:{type:String,trim:true,maxlength:180,required:true},contentType:{type:String,trim:true,maxlength:120,required:true},sizeBytes:{type:Number,min:1,max:25000000,required:true},sha256:{type:String,match:/^[a-f0-9]{64}$/}},{_id:false});
const eventSchema=new Schema({type:{type:String,enum:["closed"],required:true},actorId:{type:Schema.Types.ObjectId,ref:"User",required:true},at:{type:Date,required:true,default:Date.now},note:{type:String,trim:true,minlength:10,maxlength:1000,required:true}},{_id:false});
const schema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 agreementId:{type:Schema.Types.ObjectId,ref:"GrantAgreement",required:true},
 applicantId:{type:Schema.Types.ObjectId,ref:"User",required:true},
 awardAmount:{type:Number,min:0,required:true},currency:{type:String,uppercase:true,match:/^[A-Z]{3}$/,required:true},
 finalOutcomes:{type:String,trim:true,minlength:30,maxlength:8000,required:true},
 lessonsLearned:{type:String,trim:true,minlength:20,maxlength:4000,required:true},
 expenditureReconciliation:{type:String,trim:true,minlength:10,maxlength:4000,required:true},
 evidenceReferences:{type:[evidenceSchema],default:[]},
 milestoneReportIds:{type:[Schema.Types.ObjectId],ref:"GrantReport",required:true},
 status:{type:String,enum:["closed"],default:"closed",required:true},
 closedById:{type:Schema.Types.ObjectId,ref:"User",required:true},closedAt:{type:Date,required:true,default:Date.now},
 events:{type:[eventSchema],default:[]}
},{timestamps:true});
schema.index({organizationId:1,agreementId:1},{unique:true});
schema.index({organizationId:1,closedAt:-1});
export const GrantCloseout=model("GrantCloseout",schema);
