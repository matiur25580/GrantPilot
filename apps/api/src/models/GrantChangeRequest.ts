import {Schema,model} from "mongoose";
const milestoneSchema=new Schema({key:{type:String,required:true},title:{type:String,trim:true,minlength:3,maxlength:160,required:true},dueAt:{type:Date,required:true},plannedAmount:{type:Number,min:0,required:true}},{_id:false});
const eventSchema=new Schema({type:{type:String,enum:["submitted","approved","rejected","revision_requested"],required:true},actorId:{type:Schema.Types.ObjectId,ref:"User",required:true},at:{type:Date,required:true,default:Date.now},note:{type:String,trim:true,minlength:10,maxlength:1000,required:true}},{_id:false});
const schema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,immutable:true,index:true},
 agreementId:{type:Schema.Types.ObjectId,ref:"GrantAgreement",required:true,immutable:true},
 applicantId:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
 requestType:{type:String,enum:["timeline_extension","milestone_reallocation","scope_change"],required:true,immutable:true},
 rationale:{type:String,trim:true,minlength:30,maxlength:4000,required:true},
 proposedChanges:{type:String,trim:true,minlength:30,maxlength:5000,required:true},
 proposedMilestones:{type:[milestoneSchema],default:[]},
 awardAmountSnapshot:{type:Number,min:0,required:true,immutable:true},
 currencySnapshot:{type:String,uppercase:true,match:/^[A-Z]{3}$/,required:true,immutable:true},
 status:{type:String,enum:["submitted","approved","rejected","revision_requested"],default:"submitted",required:true},
 requestedBy:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
 reviewedBy:{type:Schema.Types.ObjectId,ref:"User",default:null},
 reviewedAt:{type:Date,default:null},
 reviewNote:{type:String,trim:true,maxlength:1000,default:""},
 events:{type:[eventSchema],default:[]}
},{timestamps:true,versionKey:false});
schema.index({organizationId:1,agreementId:1,status:1},{partialFilterExpression:{status:"submitted"},unique:true});
schema.index({organizationId:1,status:1,createdAt:-1});
schema.index({applicantId:1,status:1,createdAt:-1});
export const GrantChangeRequest=model("GrantChangeRequest",schema);
