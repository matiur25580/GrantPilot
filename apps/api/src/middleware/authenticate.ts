import type {Request,Response,NextFunction} from "express";
import {verifyAccessToken} from "../services/auth.js";
import {User} from "../models/User.js";
declare global {namespace Express {interface Request {actor?:{id:string;email:string;accountType:"sponsor"|"applicant"}}}}
export async function authenticate(req:Request,res:Response,next:NextFunction){
 const header=req.header("authorization");
 if(!header?.startsWith("Bearer "))return res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Authentication required"}});
 let claims;
 try{
  claims=verifyAccessToken(header.slice(7));
 }catch{
  return res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Authentication required"}});
 }
 try{
  const user=await User.findOne({_id:claims.sub,status:"active"}).select("email accountType");
  if(!user)return res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Authentication required"}});
  req.actor={id:user._id.toString(),email:user.email,accountType:user.accountType as "sponsor"|"applicant"};
  next();
 }catch(error){
  next(error);
 }
}
