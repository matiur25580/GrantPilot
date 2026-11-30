import {Schema,model} from "mongoose";
export type AccountType="sponsor"|"applicant";
const userSchema=new Schema({email:{type:String,required:true,unique:true,lowercase:true,trim:true},displayName:{type:String,required:true,trim:true,maxlength:100},passwordHash:{type:String,required:true,select:false},accountType:{type:String,enum:["sponsor","applicant"],required:true,default:"sponsor"},status:{type:String,enum:["active","disabled"],default:"active",required:true}},{timestamps:true});
userSchema.index({email:1},{unique:true});
export const User=model("User",userSchema);
