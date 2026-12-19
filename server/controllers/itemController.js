import Item from '../models/Item.js';
import User from '../models/User.js';
import Share from '../models/Share.js';
import {config} from '../lib/config.js';
import {apiError,cleanName,objectId,asFolder,safeNumber,token,hashToken} from '../lib/helpers.js';
import {blobPath,removeBlob} from '../lib/storage.js';
export const dto=i=>({id:String(i._id),parent:i.parent?String(i.parent):null,kind:i.kind,name:i.name,size:i.size,mime:i.mime,starred:i.starred,trashedAt:i.trashedAt,createdAt:i.createdAt,updatedAt:i.updatedAt});
async function folder(owner,parent){if(parent!==null&&!await Item.exists({_id:parent,owner,kind:'folder',trashedAt:null}))throw apiError(404,'Folder not found.')}
async function getItem(req,select=false){if(!objectId(req.params.id))throw apiError(404,'Item not found.');let q=Item.findOne({_id:req.params.id,owner:req.user._id});if(select)q=q.select('+blobKey');const i=await q;if(!i)throw apiError(404,'Item not found.');return i}
export async function stats(req,res){const counts=await Item.aggregate([{$match:{owner:req.user._id,trashedAt:null}},{$group:{_id:'$kind',total:{$sum:1}}}]);const trash=await Item.aggregate([{$match:{owner:req.user._id,kind:'file',trashedAt:{$ne:null}}},{$group:{_id:null,total:{$sum:'$size'}}}]);res.json({usedBytes:req.user.usedBytes,quotaBytes:req.user.quotaBytes,trashBytes:trash[0]?.total||0,files:counts.find(x=>x._id==='file')?.total||0,folders:counts.find(x=>x._id==='folder')?.total||0,maxFileBytes:config.maxFileBytes})}
export async function list(req,res){
 const view=req.query.view||'files',parent=asFolder(req.query.parent);
 if(parent===undefined)throw apiError(400,'Invalid folder.');
 const q={owner:req.user._id,trashedAt:null};
 if(view==='trash')q.trashedAt={$ne:null};else if(view==='starred')q.starred=true;else if(view==='recent'||view==='storage')q.kind='file';else if(view==='shared'){const active=await Share.find({owner:req.user._id,expiresAt:{$gt:new Date()}}).select('item');q._id={$in:active.map(x=>x.item)};}else if(view==='files'){await folder(req.user._id,parent);q.parent=parent}else throw apiError(400,'Invalid view.');
 let breadcrumb=[];if(view==='files'&&parent){let cursor=parent;for(let n=0;cursor&&n<30;n++){const a=await Item.findOne({_id:cursor,owner:req.user._id,kind:'folder',trashedAt:null});if(!a)break;breadcrumb.unshift(dto(a));cursor=a.parent}}
 const items=await Item.find(q).sort(view==='storage'?{size:-1,updatedAt:-1}:view==='recent'?{updatedAt:-1}:{kind:-1,name:1}).limit(1000);
 res.json({items:items.map(dto),breadcrumb})
}
export async function search(req,res){const text=typeof req.query.q==='string'?req.query.q.trim().slice(0,80):'';if(!text)return res.json({items:[]});const all=await Item.find({owner:req.user._id,trashedAt:null,name:{$regex:text.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&'),$options:'i'}}).sort({updatedAt:-1}).limit(200);res.json({items:all.map(dto)})}
export async function folders(req,res){const rows=await Item.find({owner:req.user._id,kind:'folder',trashedAt:null}).sort({name:1}).limit(1000);res.json({folders:rows.map(dto)})}
export async function moveFile(req,res){const item=await getItem(req);const parent=asFolder(req.body?.parent);if(item.kind!=='file'||item.trashedAt||parent===undefined)throw apiError(400,'Choose a file and a valid destination.');await folder(req.user._id,parent);item.parent=parent;await item.save();res.json({item:dto(item)})}
export async function createFolder(req,res){const name=cleanName(req.body?.name),parent=asFolder(req.body?.parent);if(!name||parent===undefined)throw apiError(400,'Invalid folder name.');await folder(req.user._id,parent);if(await Item.countDocuments({owner:req.user._id})>=2000)throw apiError(409,'Item limit reached.');const i=await Item.create({owner:req.user._id,parent,kind:'folder',name});res.status(201).json({item:dto(i)})}
export async function upload(req,res){
 const file=req.file;if(!file)throw apiError(400,'Choose one file.');let reserved=false,item;
 try{
 const name=cleanName(file.originalname),parent=asFolder(req.body?.parent);
 if(!name||parent===undefined||!file.size)throw apiError(400,'Invalid or empty file.');
 await folder(req.user._id,parent);
 if(await Item.countDocuments({owner:req.user._id})>=2000)throw apiError(409,'Item limit reached.');
 // Atomic per-user quota reservation, including concurrent requests.
 const reservation=await User.findOneAndUpdate({_id:req.user._id,disabled:false,$expr:{$lte:[{$add:['$usedBytes',file.size]},'$quotaBytes']}},{$inc:{usedBytes:file.size}},{new:true});
 if(!reservation)throw apiError(409,'Storage quota exceeded.');reserved=true;
 item=await Item.create({owner:req.user._id,parent,kind:'file',name,size:file.size,mime:String(file.mimetype||'application/octet-stream').slice(0,100),blobKey:file.filename});
 return res.status(201).json({item:dto(item)})
 }catch(e){if(!item){if(reserved)await User.updateOne({_id:req.user._id},{$inc:{usedBytes:-file.size}});await removeBlob(file.filename)}throw e}
}
export async function rename(req,res){const i=await getItem(req),name=cleanName(req.body?.name);if(i.trashedAt||!name)throw apiError(400,'Enter a valid name.');i.name=name;await i.save();res.json({item:dto(i)})}
export async function star(req,res){const i=await getItem(req);if(i.trashedAt||typeof req.body?.starred!=='boolean')throw apiError(400,'Invalid request.');i.starred=req.body.starred;await i.save();res.json({item:dto(i)})}
export async function trash(req,res){
 const i=await getItem(req);if(i.trashedAt)return res.json({ok:true});
 if(i.kind==='folder'&&await Item.exists({owner:req.user._id,parent:i._id}))throw apiError(409,'Only empty folders can be trashed. Move or delete their contents first.');
 i.trashedAt=new Date();await i.save();await Share.deleteMany({owner:req.user._id,item:i._id});res.json({ok:true})
}
export async function restore(req,res){const i=await getItem(req);if(i.parent&&!await Item.exists({_id:i.parent,owner:req.user._id,kind:'folder',trashedAt:null}))i.parent=null;i.trashedAt=null;await i.save();res.json({item:dto(i)})}
export async function purge(req,res){
 const i=await getItem(req,true);if(!i.trashedAt)throw apiError(409,'Move this item to Trash first.');
 if(i.kind==='folder'&&await Item.exists({owner:req.user._id,parent:i._id}))throw apiError(409,'Folder is not empty.');
 const deleted=await Item.findOneAndDelete({_id:i._id,owner:req.user._id,trashedAt:{$ne:null}}).select('+blobKey');if(!deleted)throw apiError(409,'Item already changed.');
 await Share.deleteMany({owner:req.user._id,item:i._id});
 if(deleted.kind==='file'){try{await removeBlob(deleted.blobKey)}catch(e){console.error('Unlinked file cleanup required for '+deleted._id)}await User.updateOne({_id:req.user._id},{$inc:{usedBytes:-deleted.size}})}
 res.json({ok:true})
}
export async function download(req,res){const i=await getItem(req,true);if(i.kind!=='file'||i.trashedAt)throw apiError(404,'File unavailable.');res.set('Content-Type','application/octet-stream');res.download(blobPath(i.blobKey),i.name)}
export async function createShare(req,res){
 const i=await getItem(req);if(i.kind!=='file'||i.trashedAt)throw apiError(404,'File unavailable.');
 const hours=safeNumber(req.body?.hours,1,168,24);const code=token(),expiresAt=new Date(Date.now()+hours*3600000);
 await Share.findOneAndUpdate({owner:req.user._id,item:i._id},{$set:{hash:hashToken(code),expiresAt}},{upsert:true,new:true,runValidators:true});res.json({code,expiresAt})
}
export async function revokeShare(req,res){const i=await getItem(req);await Share.deleteMany({owner:req.user._id,item:i._id});res.json({ok:true})}
export async function shares(req,res){const rows=await Share.find({owner:req.user._id,expiresAt:{$gt:new Date()}}).select('item expiresAt');res.json({shares:rows.map(x=>({item:String(x.item),expiresAt:x.expiresAt}))})}
async function publicFile(code){if(typeof code!=='string'||!(/^[a-f0-9]{64}$/.test(code)))throw apiError(404,'Share link expired or unavailable.');const s=await Share.findOne({hash:hashToken(code),expiresAt:{$gt:new Date()}});if(!s||!await User.exists({_id:s.owner,disabled:false}))throw apiError(404,'Share link expired or unavailable.');const item=await Item.findOne({_id:s.item,owner:s.owner,kind:'file',trashedAt:null}).select('+blobKey');if(!item)throw apiError(404,'File unavailable.');return {item,s}}
export async function publicInfo(req,res){const {item,s}=await publicFile(req.params.code);res.json({name:item.name,size:item.size,expiresAt:s.expiresAt})}
export async function publicDownload(req,res){const {item}=await publicFile(req.params.code);res.set('Content-Type','application/octet-stream');res.download(blobPath(item.blobKey),item.name)}
