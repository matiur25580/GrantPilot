import {Schema,model} from "mongoose";

const criteriaSnapshotSchema=new Schema({
 key:{type:String,required:true},
 label:{type:String,required:true},
 responseType:{type:String,enum:["boolean","text","number","single_select"],required:true},
 required:{type:Boolean,required:true},
 options:{type:[String],default:[]},
 helpText:{type:String}
},{_id:false});

const applicationSchema=new Schema({
 applicantId:{type:Schema.Types.ObjectId,ref:"User",required:true,index:true},
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 opportunityId:{type:Schema.Types.ObjectId,ref:"FundingOpportunity",required:true},
 opportunitySnapshot:{
  title:{type:String,required:true},
  code:{type:String,required:true},
  organizationName:{type:String,required:true},
  programName:{type:String,required:true},
  criteriaVersion:{type:Number,required:true,default:1},
  eligibilityCriteria:{type:[criteriaSnapshotSchema],default:[]}
 },
 responses:{type:Schema.Types.Mixed,default:{}},
 status:{type:String,enum:["draft","submitted"],default:"draft",required:true},
 submittedAt:{type:Date,default:null}
},{timestamps:true});
applicationSchema.index({applicantId:1,opportunityId:1},{unique:true});
applicationSchema.index({organizationId:1,status:1,submittedAt:-1});
applicationSchema.index({applicantId:1,updatedAt:-1});
export const Application=model("Application",applicationSchema);
