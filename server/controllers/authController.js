import User from '../models/User.js';
import PilotCounter from '../models/PilotCounter.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {config} from '../lib/config.js';
import {cookieOptions} from '../middleware/auth.js';
import {apiError} from '../lib/helpers.js';
export const publicUser=u=>({id:String(u._id),name:u.name,email:u.email,role:u.role,usedBytes:u.usedBytes,quotaBytes:u.quotaBytes,disabled:u.disabled,createdAt:u.createdAt});
function session(res,u){res.cookie('apnacloud',jwt.sign({},config.secret,{algorithm:'HS256',subject:String(u._id),expiresIn:'12h'}),{...cookieOptions(),maxAge:12*60*60*1000});return res.json({user:publicUser(u)})}
export async function register(req,res){
 const {name,email,password,invite}=req.body||{};
 if(typeof name!=='string'||!name.trim()||name.length>80||typeof email!=='string'||email.length>254||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<10||Buffer.byteLength(password)>72)throw apiError(400,'Enter a valid name, email and password (10–72 bytes).');
 const slot=await PilotCounter.findOneAndUpdate({_id:'users',count:{$lt:config.maxUsers}},{$inc:{count:1}},{new:true});
 if(!slot)throw apiError(409,'The pilot is full.');
 try{const u=await User.create({name:name.trim(),email:email.trim().toLowerCase(),passwordHash:await bcrypt.hash(password,12),quotaBytes:config.quotaBytes});return session(res,u)}
 catch(e){await PilotCounter.updateOne({_id:'users'},{$inc:{count:-1}});if(e.code===11000)throw apiError(409,'This email is already registered.');throw e}
}
export async function login(req,res){
 const {email,password}=req.body||{};
 if(typeof email!=='string'||typeof password!=='string'||Buffer.byteLength(password)>72)throw apiError(400,'Invalid credentials.');
 const u=await User.findOne({email:email.trim().toLowerCase()}).select('+passwordHash');
 if(!u||u.disabled||!await bcrypt.compare(password,u.passwordHash))throw apiError(401,'Invalid email or password.');
 return session(res,u)
}
export function me(req,res){res.json({user:publicUser(req.user)})}
export function logout(req,res){res.clearCookie('apnacloud',cookieOptions());res.json({ok:true})}
