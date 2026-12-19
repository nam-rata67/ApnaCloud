import mongoose from 'mongoose';
const schema=new mongoose.Schema({owner:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},item:{type:mongoose.Schema.Types.ObjectId,ref:'Item',required:true,unique:true},hash:{type:String,unique:true,required:true},expiresAt:{type:Date,required:true}},{timestamps:true});
schema.index({expiresAt:1},{expireAfterSeconds:0});
export default mongoose.model('Share',schema);
