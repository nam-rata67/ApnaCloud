import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import {config} from '../lib/config.js';
export const cookieOptions=()=>({httpOnly:true,sameSite:'strict',secure:config.production,path:'/'});
export async function auth(req,res,next){
 try{const raw=req.cookies.apnacloud; if(!raw)throw Error();const p=jwt.verify(raw,config.secret,{algorithms:['HS256']});const user=await User.findById(p.sub);if(!user||user.disabled)return res.status(401).json({error:'Your session is no longer active.'});req.user=user;next()}catch{res.status(401).json({error:'Please sign in.'})}
}
export function admin(req,res,next){if(req.user.role!=='admin')return res.status(403).json({error:'Admin access required.'});next()}
