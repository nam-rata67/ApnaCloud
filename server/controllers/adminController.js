import User from '../models/User.js';
import Item from '../models/Item.js';
import {publicUser} from './authController.js';
import {freeBytes} from '../lib/storage.js';
import {objectId,apiError,MB} from '../lib/helpers.js';
import {config} from '../lib/config.js';
export async function dashboard(req,res){const users=await User.find({}).sort({createdAt:-1}).limit(1000);res.json({users:users.map(publicUser),fileCount:await Item.countDocuments({kind:'file'}),usedBytes:users.reduce((n,u)=>n+u.usedBytes,0),freeBytes:await freeBytes(),maxUsers:config.maxUsers})}
export async function change(req,res){
 if(!objectId(req.params.id)||req.params.id===String(req.user._id))throw apiError(400,'You cannot change your own admin account.');
 const u=await User.findById(req.params.id);if(!u||u.role==='admin')throw apiError(404,'Account not found.');
 const changes={};if(typeof req.body?.disabled==='boolean')changes.disabled=req.body.disabled;
 if(req.body?.quotaMb!==undefined){const n=Number(req.body.quotaMb);if(!Number.isInteger(n)||n<1||n>102400||n*MB<u.usedBytes)throw apiError(400,'Quota must be above current usage (1–102400 MB).');changes.quotaBytes=n*MB}
 const filter={_id:u._id,role:'user'};if(changes.quotaBytes!==undefined)filter.usedBytes={$lte:changes.quotaBytes};const updated=await User.findOneAndUpdate(filter,{$set:changes},{new:true,runValidators:true});if(!updated)throw apiError(409,'Storage usage changed. Refresh and retry.');res.json({user:publicUser(updated)})
}
