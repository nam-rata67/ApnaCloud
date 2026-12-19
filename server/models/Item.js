import mongoose from 'mongoose';
const schema=new mongoose.Schema({owner:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},parent:{type:mongoose.Schema.Types.ObjectId,ref:'Item',default:null},kind:{type:String,enum:['file','folder'],required:true},name:{type:String,required:true,maxlength:180},size:{type:Number,default:0,min:0},blobKey:{type:String,select:false},mime:{type:String,default:'application/octet-stream'},starred:{type:Boolean,default:false},trashedAt:{type:Date,default:null}},{timestamps:true});
schema.index({owner:1,parent:1,trashedAt:1});schema.index({owner:1,starred:1,trashedAt:1});
export default mongoose.model('Item',schema);
