import {randomBytes,createHash} from "node:crypto";
import bcrypt from "bcryptjs";
import jwt,{type JwtPayload} from "jsonwebtoken";
import {env} from "../config/env.js";
export async function hashPassword(password:string){return bcrypt.hash(password,12);}
export async function verifyPassword(password:string,hash:string){return bcrypt.compare(password,hash);}
export function digestToken(token:string){return createHash("sha256").update(token).digest("hex");}
export function createOpaqueToken(){return randomBytes(48).toString("base64url");}
export function signAccessToken(userId:string,email:string){return jwt.sign({email},env.JWT_ACCESS_SECRET,{subject:userId,issuer:env.JWT_ISSUER,audience:env.JWT_AUDIENCE,expiresIn:"15m"});}
export function verifyAccessToken(token:string){const payload=jwt.verify(token,env.JWT_ACCESS_SECRET,{issuer:env.JWT_ISSUER,audience:env.JWT_AUDIENCE});if(typeof payload==="string"||!payload.sub)throw new Error("Invalid access token");return payload as JwtPayload&{email:string};}
