import {Schema,model} from "mongoose";
const eligibilitySchema=new Schema({
 key:{type:String,required:true,trim:true,lowercase:true,match:/^[a-z][a-z0-9_]{1,39}$/},
 label:{type:String,required:true,trim:true,minlength:2,maxlength:160},
 responseType:{type:String,enum:["boolean","text","number","single_select"],required:true},
 required:{type:Boolean,default:true},
 options:{type:[String],default:[]},
 helpText:{type:String,trim:true,maxlength:500}
},{_id:false});
const fundingOpportunitySchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 programId:{type:Schema.Types.ObjectId,ref:"GrantProgram",required:true},
 title:{type:String,required:true,trim:true,minlength:3,maxlength:160},
 code:{type:String,required:true,trim:true,uppercase:true,minlength:2,maxlength:32},
 summary:{type:String,required:true,trim:true,minlength:10,maxlength:500},
 description:{type:String,required:true,trim:true,maxlength:8000},
 currency:{type:String,required:true,uppercase:true,match:/^[A-Z]{3}$/},
 minimumAward:{type:Number,min:0,required:true},
 maximumAward:{type:Number,min:0,required:true},
 opensAt:{type:Date,required:true},
 closesAt:{type:Date,required:true},
 eligibilityCriteria:{type:[eligibilitySchema],default:[]},
 status:{type:String,enum:["draft","published","closed","archived"],default:"draft",required:true},
 publishedAt:{type:Date,default:null}
},{timestamps:true});
fundingOpportunitySchema.index({organizationId:1,programId:1,status:1});
fundingOpportunitySchema.index({organizationId:1,code:1},{unique:true});
fundingOpportunitySchema.index({status:1,opensAt:1,closesAt:1});
export const FundingOpportunity=model("FundingOpportunity",fundingOpportunitySchema);
