import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
import User from './models/User.js';
import PilotCounter from './models/PilotCounter.js';
import {config,checkConfig} from './lib/config.js';
checkConfig();
const rl=createInterface({input:stdin,output:stdout});
try{
 const email=(await rl.question('Admin email: ')).trim().toLowerCase();
 if(!/^\S+@\S+\.\S+$/.test(email)||email.length>254)throw Error('Invalid email.');
 await mongoose.connect(config.mongo,{serverSelectionTimeoutMS:5000});await PilotCounter.updateOne({_id:'users'},{$setOnInsert:{count:await User.countDocuments()}},{upsert:true});
 if(await User.exists({email}))throw Error('Email already in use. Use a new admin email.');
 const slot=await PilotCounter.findOneAndUpdate({_id:'users',count:{$lt:config.maxUsers}},{$inc:{count:1}},{new:true});if(!slot)throw Error('Pilot is full.');
 const password=crypto.randomBytes(18).toString('base64url');
 try{await User.create({name:'ApnaCloud Admin',email,passwordHash:await bcrypt.hash(password,12),role:'admin',quotaBytes:config.quotaBytes})}catch(e){await PilotCounter.updateOne({_id:'users'},{$inc:{count:-1}});throw e}
 console.log('Admin created. Save this generated password privately. It will not be printed again: '+password);
}catch(e){console.error(e.message);process.exitCode=1}finally{rl.close();await mongoose.disconnect()}
