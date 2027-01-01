import {createHash} from 'node:crypto';
import z from 'zod';
import connectDB from '@/lib/mongodb';
import {ContentError} from '@/lib/errors';
import {clampPage,normalizePageNumber,normalizeQuery} from '@/lib/pagination';
import {ContactMessage,ContactLimit,type ContactRecord} from './inbox.model';
import {gmailLinked,sendGmail} from './gmail';
import type {InboxPage,Thread} from './types';

export const contactInput=z.strictObject({
 name:z.string().trim().min(1).max(100).regex(/^[^\x00-\x1f\x7f]+$/),
 email:z.string().trim().max(254).pipe(z.email()).transform(s=>s.toLowerCase()),
 message:z.string().trim().min(1).max(5000),requestId:z.uuid(),website:z.string().max(500).optional(),
});
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
export class RateLimited extends Error{}
async function limit(key:string,max:number){
 const windowMs=10*60*1000;
 const bucket=Math.floor(Date.now()/windowMs);
 const counter=await ContactLimit.findOneAndUpdate({_id:hash(`${bucket}:${key}`)},
  {$inc:{count:1},$setOnInsert:{expires:new Date((bucket+1)*windowMs)}},{upsert:true,returnDocument:'after'}).lean();
 if(counter.count>max)throw new RateLimited();
}
async function receive(data:z.infer<typeof contactInput>,ip:string){
 if(data.website)return;
 await connectDB();
 const {requestId,name,email,message}=data;
 const id=hash(JSON.stringify([requestId,name,email,message]));
 if(await ContactMessage.exists({_id:id}))return;
 if(ip)await limit('ip:'+ip,5);
 await limit('email:'+email,4);
 await limit('all',40);
 try{await ContactMessage.create({_id:id,name,email,message})}
 catch(error){if(error instanceof Error&&'code' in error&&error.code===11000)return;throw error}
 // Intake is durable even when email authorization or notification delivery fails.
 await notify(id).catch(()=>undefined);
}

async function notify(id:string){
 await connectDB();
 const row=await ContactMessage.findOneAndUpdate({_id:id,notification:{$in:['not_sent','failed']}},
  {$set:{notification:'sending',notificationAt:new Date()}},{returnDocument:'after'}).lean();
 if(!row)return;
 const status=await sendGmail(row);
 await ContactMessage.updateOne({_id:id},{$set:{notification:status}});
}

const replyInput=z.strictObject({id:z.string().regex(/^[a-f0-9]{64}$/),requestId:z.uuid(),text:z.string().trim().min(1).max(10000)});
async function reply(input:unknown){
 const {id,requestId,text}=replyInput.parse(input);
 await connectDB();
 // Reserve the request before contacting Gmail, including across parallel retries.
 const row=await ContactMessage.findOneAndUpdate({_id:id,'replies.id':{$ne:requestId}},
  {$push:{replies:{id:requestId,text,createdAt:new Date(),status:'sending'}}},{returnDocument:'after'}).lean();
 if(row){
  const status=await sendGmail(row,text);
  await ContactMessage.updateOne({_id:id,'replies.id':requestId},{$set:{'replies.$.status':status,...(status==='sent'?{unread:false}:{})}});
 }
 return thread(id);
}

async function unread(){await connectDB();return ContactMessage.countDocuments({unread:true})}
async function page(input:{query?:unknown;filter?:unknown;page?:unknown}):Promise<InboxPage>{
 await connectDB();
 const term=normalizeQuery(input.query,80).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const search=new RegExp(term,'i');
 const filter={
  ...(input.filter==='unread'?{unread:true}:input.filter==='replied'?{'replies.status':'sent' as const}:{}),
  ...(term?{$or:[{name:search},{email:search},{message:search}]}:{}),
 };
 const size=12;
 const [total,count,connected]=await Promise.all([ContactMessage.countDocuments(filter),unread(),gmailLinked()]);
 const current=clampPage(normalizePageNumber(input.page),total,size);
 const records=await ContactMessage.find(filter,{name:1,email:1,createdAt:1,unread:1,preview:{$substrCP:['$message',0,115]},replied:{$in:['sent','$replies.status']}})
  .sort({createdAt:-1,_id:-1}).skip((current-1)*size).limit(size).lean<Array<Pick<ContactRecord,'_id'|'name'|'email'|'unread'|'createdAt'>&{preview:string;replied:boolean}>>();
 return {total,unread:count,page:current,pages:Math.max(1,Math.ceil(total/size)),connected,
  items:records.map(({_id,createdAt,...rest})=>({...rest,id:_id,createdAt:createdAt.toISOString()}))};
}
async function thread(id:string,markUnread?:boolean):Promise<Thread>{
 await connectDB();
 const row=await (markUnread===undefined?ContactMessage.findById(id):ContactMessage.findByIdAndUpdate(id,{unread:markUnread},{returnDocument:'after'})).lean();
 if(!row)throw new ContentError('Message not found.');
 const {name,email,message,unread,notification,createdAt,replies}=row;
 const state=(status:ContactRecord['notification'],at:Date)=>status==='sending'&&Date.now()-at.getTime()>60000?'unknown':status;
 return {id,name,email,message,unread,notification:state(notification,row.notificationAt),createdAt:createdAt.toISOString(),preview:message.slice(0,115),
  replied:replies.some(r=>r.status==='sent'),replies:replies.map(r=>({...r,status:state(r.status,r.createdAt),createdAt:r.createdAt.toISOString()}))};
}
export const inbox={receive,page,thread,unread,notify,reply};
