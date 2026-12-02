import {Schema,model} from "mongoose";
const scoreSchema=new Schema({criterionKey:{type:String,required:true},score:{type:Number,min:1,max:5,required:true},rationale:{type:String,trim:true,minlength:10,maxlength:2000,required:true}},{_id:false});
const eventSchema=new Schema({type:{type:String,enum:["assigned","reassigned","review_submitted"],required:true},actorId:{type:Schema.Types.ObjectId,ref:"User",required:true},reviewerId:{type:Schema.Types.ObjectId,ref:"User"},at:{type:Date,required:true,default:Date.now},detail:{type:String,maxlength:500}},{_id:false});
const reviewSchema=new Schema({organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},applicationId:{type:Schema.Types.ObjectId,ref:"Application",required:true},applicantId:{type:Schema.Types.ObjectId,ref:"User",required:true},assignedReviewerId:{type:Schema.Types.ObjectId,ref:"User",required:true},assignedById:{type:Schema.Types.ObjectId,ref:"User",required:true},status:{type:String,enum:["assigned","submitted"],default:"assigned",required:true},scores:{type:[scoreSchema],default:[]},recommendation:{type:String,enum:["advance","decline","more_information"]},overallComment:{type:String,trim:true,maxlength:4000},submittedAt:{type:Date},events:{type:[eventSchema],default:[]}
},{timestamps:true});
reviewSchema.index({organizationId:1,applicationId:1},{unique:true});
reviewSchema.index({organizationId:1,assignedReviewerId:1,status:1,updatedAt:-1});
reviewSchema.index({applicantId:1,organizationId:1});
export const ApplicationReview=model("ApplicationReview",reviewSchema);
