import mongoose from 'mongoose';
const schema=new mongoose.Schema({name:{type:String,required:true,maxlength:80},email:{type:String,required:true,unique:true,lowercase:true},passwordHash:{type:String,required:true,select:false},role:{type:String,enum:['user','admin'],default:'user'},quotaBytes:{type:Number,required:true,min:0},usedBytes:{type:Number,default:0,min:0},disabled:{type:Boolean,default:false}},{timestamps:true});
export default mongoose.model('User',schema);
