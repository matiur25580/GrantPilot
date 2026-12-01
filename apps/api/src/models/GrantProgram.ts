import {Schema,model} from "mongoose";
const grantProgramSchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 name:{type:String,required:true,trim:true,minlength:2,maxlength:120},
 code:{type:String,required:true,trim:true,uppercase:true,minlength:2,maxlength:32},
 description:{type:String,required:true,trim:true,maxlength:4000},
 focusAreas:{type:[String],default:[]},
 status:{type:String,enum:["draft","active","archived"],default:"draft",required:true}
},{timestamps:true});
grantProgramSchema.index({organizationId:1,code:1},{unique:true});
grantProgramSchema.index({organizationId:1,status:1,updatedAt:-1});
export const GrantProgram=model("GrantProgram",grantProgramSchema);
