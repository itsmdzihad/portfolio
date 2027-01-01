import mongoose,{Schema,type Model} from 'mongoose';
import type {Delivery} from './types';

type Attempt={id:string;text:string;createdAt:Date;status:Delivery};
export type ContactRecord={
 _id:string;name:string;email:string;message:string;createdAt:Date;unread:boolean;
 notification:Delivery;notificationAt:Date;replies:Attempt[];
};
const attempt=new Schema<Attempt>({id:String,text:String,createdAt:Date,status:String},{_id:false});
const schema=new Schema<ContactRecord>({
 _id:String,name:{type:String,required:true},email:{type:String,required:true},message:{type:String,required:true},
 createdAt:{type:Date,default:Date.now},unread:{type:Boolean,default:true},
 notification:{type:String,default:'not_sent'},notificationAt:{type:Date,default:Date.now},replies:[attempt],
},{versionKey:false});
schema.index({createdAt:-1,_id:-1});
schema.index({unread:1,createdAt:-1});
export const ContactMessage:Model<ContactRecord>=mongoose.models.ContactMessage||mongoose.model('ContactMessage',schema,'contact_messages');

type Limit={_id:string;count:number;expires:Date};
const limits=new Schema<Limit>({_id:String,count:Number,expires:{type:Date,expires:0}},{versionKey:false});
export const ContactLimit:Model<Limit>=mongoose.models.ContactLimit||mongoose.model('ContactLimit',limits,'contact_limits');
