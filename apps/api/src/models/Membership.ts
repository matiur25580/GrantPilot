import {Schema,model} from "mongoose";
export const ORGANIZATION_ROLES=["owner","program_administrator","grants_officer","reviewer","finance_officer","auditor"] as const;
export type OrganizationRole=typeof ORGANIZATION_ROLES[number];
const membershipSchema=new Schema({userId:{type:Schema.Types.ObjectId,ref:"User",required:true},organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true},role:{type:String,enum:ORGANIZATION_ROLES,required:true},status:{type:String,enum:["active","invited","suspended"],default:"active",required:true}},{timestamps:true});
membershipSchema.index({organizationId:1,userId:1},{unique:true});
membershipSchema.index({userId:1,status:1});
membershipSchema.index({organizationId:1,status:1,role:1});
export const Membership=model("Membership",membershipSchema);
