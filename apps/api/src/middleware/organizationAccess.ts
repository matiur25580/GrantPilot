import type {Request,Response,NextFunction} from "express";
import {Organization} from "../models/Organization.js";
import {Membership,type OrganizationRole} from "../models/Membership.js";
export async function requireOrganizationRole(req:Request,res:Response,next:NextFunction){
 try{
  if(!req.actor||req.actor.accountType!=="sponsor")return res.status(404).json({error:{code:"NOT_FOUND",message:"Organization not found"}});
  const organization=await Organization.findOne({_id:req.params.organizationId,status:"active"}).select("_id");
  if(!organization)return res.status(404).json({error:{code:"NOT_FOUND",message:"Organization not found"}});
  const membership=await Membership.findOne({organizationId:organization._id,userId:req.actor.id,status:"active"}).select("role");
  if(!membership)return res.status(404).json({error:{code:"NOT_FOUND",message:"Organization not found"}});
  res.locals.organizationId=organization._id.toString();
  res.locals.membershipRole=membership.role as OrganizationRole;
  next();
 }catch(error){next(error);}
}
export function requireRoles(...roles:OrganizationRole[]){return (_req:Request,res:Response,next:NextFunction)=>roles.includes(res.locals.membershipRole as OrganizationRole)?next():res.status(403).json({error:{code:"FORBIDDEN",message:"Insufficient organization permissions"}});}
