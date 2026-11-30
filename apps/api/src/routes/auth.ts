import {Router} from "express";
import {randomBytes} from "node:crypto";
import rateLimit from "express-rate-limit";
import {z} from "zod";
import {User} from "../models/User.js";
import {Organization} from "../models/Organization.js";
import {Membership} from "../models/Membership.js";
import {RefreshSession} from "../models/RefreshSession.js";
import {createOpaqueToken,digestToken,hashPassword,signAccessToken,verifyPassword} from "../services/auth.js";
import {authenticate} from "../middleware/authenticate.js";
import {env} from "../config/env.js";
const router=Router();
const authLimiter=rateLimit({windowMs:15*60*1000,limit:env.NODE_ENV==="test"?100:10,standardHeaders:"draft-7",legacyHeaders:false});
const refreshLimiter=rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:"draft-7",legacyHeaders:false});
const credentials=z.object({email:z.string().email().max(254),password:z.string().min(12).max(128)});
const sponsorRegistration=credentials.extend({displayName:z.string().trim().min(2).max(100),organizationName:z.string().trim().min(2).max(120)});
const applicantRegistration=credentials.extend({displayName:z.string().trim().min(2).max(100)});
function cookieOptions(){return {httpOnly:true,secure:env.NODE_ENV==="production",sameSite:(env.NODE_ENV==="production"?"none":"lax") as "none"|"lax",path:"/api/v1/auth",maxAge:7*24*60*60*1000};}
function setCookie(res:import("express").Response,token:string){const o=cookieOptions();res.cookie("gp_refresh",token,o);}
function clearCookie(res:import("express").Response){const o=cookieOptions();res.clearCookie("gp_refresh",{httpOnly:true,secure:o.secure,sameSite:o.sameSite,path:o.path});}
function readCookie(req:import("express").Request){const raw=req.headers.cookie||"";const part=raw.split(";").map(x=>x.trim()).find(x=>x.startsWith("gp_refresh="));return part?decodeURIComponent(part.slice("gp_refresh=".length)):null;}
function requireTrustedOrigin(req:import("express").Request,res:import("express").Response,next:import("express").NextFunction){const origin=req.header("origin");if(origin!==env.CLIENT_ORIGIN)return res.status(403).json({error:{code:"ORIGIN_REJECTED",message:"Request origin is not allowed"}});next();}
async function issueSession(userId:unknown){const token=createOpaqueToken();const familyId=randomBytes(24).toString("hex");await RefreshSession.create({userId,tokenHash:digestToken(token),familyId,expiresAt:new Date(Date.now()+7*24*60*60*1000)});return token;}
function safeUser(user:{_id:{toString():string};email:string;displayName:string;accountType:string}){return {id:user._id.toString(),email:user.email,displayName:user.displayName,accountType:user.accountType};}
router.post("/register",authLimiter,async(req,res,next)=>{try{
 const parsed=sponsorRegistration.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Invalid registration details"}});
 const email=parsed.data.email.toLowerCase();if(await User.exists({email}))return res.status(409).json({error:{code:"CONFLICT",message:"An account with this email already exists"}});
 const user=await User.create({email,displayName:parsed.data.displayName,passwordHash:await hashPassword(parsed.data.password),accountType:"sponsor"});
 const organizationName=parsed.data.organizationName;
 const slug=(organizationName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"workspace")+"-"+randomBytes(3).toString("hex");
 let organizationId:string|undefined;
 try{const organization=await Organization.create({name:organizationName,slug});organizationId=organization._id.toString();await Membership.create({userId:user._id,organizationId:organization._id,role:"owner",status:"active"});}
 catch(error){await User.deleteOne({_id:user._id});if(organizationId)await Organization.deleteOne({_id:organizationId});throw error;}
 if(!organizationId)throw new Error("Organization setup failed");
 const refresh=await issueSession(user._id);setCookie(res,refresh);
 res.status(201).json({accessToken:signAccessToken(user._id.toString(),user.email),user:safeUser(user),organization:{id:organizationId,name:organizationName,slug,role:"owner"}});
 }catch(e){next(e);}});
router.post("/applicant/register",authLimiter,async(req,res,next)=>{try{
 const parsed=applicantRegistration.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Invalid registration details"}});
 const user=await User.create({email:parsed.data.email.toLowerCase(),displayName:parsed.data.displayName,passwordHash:await hashPassword(parsed.data.password),accountType:"applicant"});
 const refresh=await issueSession(user._id);setCookie(res,refresh);res.status(201).json({accessToken:signAccessToken(user._id.toString(),user.email),user:safeUser(user),memberships:[]});
 }catch(e){next(e);}});
router.post("/login",authLimiter,async(req,res,next)=>{try{
 const parsed=credentials.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Invalid credentials"}});
 const user=await User.findOne({email:parsed.data.email.toLowerCase(),status:"active"}).select("+passwordHash email displayName accountType");
 if(!user||!(await verifyPassword(parsed.data.password,user.passwordHash)))return res.status(401).json({error:{code:"INVALID_CREDENTIALS",message:"Email or password is incorrect"}});
 const memberships=user.accountType==="sponsor"?await Membership.find({userId:user._id,status:"active"}).populate({path:"organizationId",select:"name slug status",match:{status:"active"}}): [];
 const refresh=await issueSession(user._id);setCookie(res,refresh);
 res.json({accessToken:signAccessToken(user._id.toString(),user.email),user:safeUser(user),memberships:memberships.filter(m=>m.organizationId&&typeof m.organizationId==="object"&&"name" in m.organizationId).map(m=>({id:(m.organizationId as unknown as {_id:{toString():string};name:string;slug:string})._id.toString(),name:(m.organizationId as unknown as {name:string}).name,slug:(m.organizationId as unknown as {slug:string}).slug,role:m.role}))});
 }catch(e){next(e);}});
router.post("/refresh",refreshLimiter,requireTrustedOrigin,async(req,res,next)=>{try{
 const token=readCookie(req);if(!token)return res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Refresh session unavailable"}});
 const hash=digestToken(token);const session=await RefreshSession.findOne({tokenHash:hash});
 if(!session)return res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Refresh session unavailable"}});
 if(session.revokedAt){if(session.replacedByTokenHash)await RefreshSession.updateMany({familyId:session.familyId},{revokedAt:new Date()});clearCookie(res);return res.status(401).json({error:{code:"SESSION_REVOKED",message:"Refresh session is no longer valid"}});}
 if(session.expiresAt.getTime()<=Date.now()){session.revokedAt=new Date();await session.save();clearCookie(res);return res.status(401).json({error:{code:"SESSION_EXPIRED",message:"Refresh session expired"}});}
 const user=await User.findOne({_id:session.userId,status:"active"});if(!user){session.revokedAt=new Date();await session.save();clearCookie(res);return res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Refresh session unavailable"}});}
 const nextToken=createOpaqueToken();const nextHash=digestToken(nextToken);const now=new Date();
 const rotated=await RefreshSession.findOneAndUpdate({_id:session._id,revokedAt:null,expiresAt:{$gt:now}},{$set:{revokedAt:now,replacedByTokenHash:nextHash}},{new:true});
 if(!rotated){const raced=await RefreshSession.findById(session._id);if(raced?.replacedByTokenHash)await RefreshSession.updateMany({familyId:session.familyId},{revokedAt:new Date()});clearCookie(res);return res.status(401).json({error:{code:"SESSION_REVOKED",message:"Refresh session is no longer valid"}});}
 await RefreshSession.create({userId:user._id,tokenHash:nextHash,familyId:session.familyId,expiresAt:new Date(Date.now()+7*24*60*60*1000)});
 setCookie(res,nextToken);res.json({accessToken:signAccessToken(user._id.toString(),user.email)});
 }catch(e){next(e);}});
router.post("/logout",refreshLimiter,requireTrustedOrigin,async(req,res,next)=>{try{const token=readCookie(req);if(token)await RefreshSession.updateOne({tokenHash:digestToken(token),revokedAt:null},{$set:{revokedAt:new Date()}});clearCookie(res);res.status(204).end();}catch(e){next(e);}});
router.post("/logout-all",authenticate,async(req,res,next)=>{try{await RefreshSession.updateMany({userId:req.actor!.id,revokedAt:null},{$set:{revokedAt:new Date()}});clearCookie(res);res.status(204).end();}catch(e){next(e);}});
router.get("/me",authenticate,async(req,res,next)=>{try{const user=await User.findById(req.actor!.id).select("email displayName accountType");if(!user)return res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Authentication required"}});const memberships=user.accountType==="sponsor"?await Membership.find({userId:user._id,status:"active"}).populate("organizationId","name slug status"):[];res.json({user:safeUser(user),memberships:memberships.filter(m=>m.organizationId&&typeof m.organizationId==="object"&&"name" in m.organizationId).map(m=>({id:(m.organizationId as unknown as {_id:{toString():string};name:string;slug:string})._id.toString(),name:(m.organizationId as unknown as {name:string}).name,slug:(m.organizationId as unknown as {slug:string}).slug,role:m.role}))});}catch(e){next(e);}});
export {router as authRouter};
