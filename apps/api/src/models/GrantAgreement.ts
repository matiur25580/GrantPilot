import {Schema,model} from "mongoose";
const conditionSchema=new Schema({key:{type:String,required:true,match:/^[a-z][a-z0-9_-]{1,39}$/},description:{type:String,trim:true,minlength:5,maxlength:1000,required:true},required:{type:Boolean,default:true}},{_id:false});
const milestoneSchema=new Schema({key:{type:String,required:true,match:/^[a-z][a-z0-9_-]{1,39}$/},title:{type:String,trim:true,minlength:3,maxlength:160,required:true},description:{type:String,trim:true,maxlength:2000},sequence:{type:Number,min:1,required:true},dueAt:{type:Date,required:true},plannedAmount:{type:Number,min:0,required:true}},{_id:false});
const eventSchema=new Schema({type:{type:String,enum:["issued","accepted","declined"],required:true},actorId:{type:Schema.Types.ObjectId,ref:"User",required:true},at:{type:Date,required:true,default:Date.now},note:{type:String,trim:true,maxlength:500}},{_id:false});
const schema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 decisionId:{type:Schema.Types.ObjectId,ref:"GrantDecision",required:true},
 applicantId:{type:Schema.Types.ObjectId,ref:"User",required:true,index:true},
 opportunitySnapshot:{title:{type:String,required:true},code:{type:String,required:true}},
 awardAmount:{type:Number,min:0,required:true},currency:{type:String,uppercase:true,match:/^[A-Z]{3}$/,required:true},
 conditions:{type:[conditionSchema],default:[]},milestones:{type:[milestoneSchema],default:[]},
 status:{type:String,enum:["draft","issued","accepted","declined","terminated"],default:"draft",required:true},
 issuedAt:{type:Date},acceptedAt:{type:Date},events:{type:[eventSchema],default:[]}
},{timestamps:true});
schema.index({organizationId:1,decisionId:1},{unique:true});
schema.index({organizationId:1,status:1,createdAt:-1});
schema.index({applicantId:1,status:1,createdAt:-1});
schema.pre("validate",function(){const keys=this.milestones.map((m:any)=>m.key);if(new Set(keys).size!==keys.length)this.invalidate("milestones","Milestone keys must be unique.");const seq=this.milestones.map((m:any)=>m.sequence);if(new Set(seq).size!==seq.length)this.invalidate("milestones","Milestone sequence numbers must be unique.");const sum=this.milestones.reduce((n:number,m:any)=>n+m.plannedAmount,0);if(sum>this.awardAmount)this.invalidate("milestones","Planned milestone amounts cannot exceed the awarded amount.");const conditionKeys=this.conditions.map((c:any)=>c.key);if(new Set(conditionKeys).size!==conditionKeys.length)this.invalidate("conditions","Condition keys must be unique.");});
export const GrantAgreement=model("GrantAgreement",schema);
