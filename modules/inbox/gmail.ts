import {randomUUID} from 'node:crypto';
import mongoose,{Schema,type Model} from 'mongoose';
import {encode,decode} from 'next-auth/jwt';
import {ownerEmail} from '@/policy.mjs';
import connectDB from '@/lib/mongodb';
import type {Delivery} from './types';
import {contactNotification,type NotificationContact} from './notification';

type Grant={_id:string;sealed:string};
const grants=new Schema<Grant>({_id:String,sealed:{type:String,required:true,select:false}},{versionKey:false});
const GrantModel:Model<Grant>=mongoose.models.GmailGrant||mongoose.model('GmailGrant',grants,'gmail_grants');
const salt='portfolio-gmail-send-v1';

// Called only after NextAuth has verified the owner, provider and send scope.
export async function linkGmail(refresh:string){
 const secret=process.env.NEXTAUTH_SECRET;
 if(!secret)throw new Error('Missing server configuration');
 await connectDB();
 const sealed=await encode({secret,salt,token:{refresh},maxAge:365*24*60*60});
 await GrantModel.updateOne({_id:ownerEmail},{$set:{sealed}},{upsert:true});
}
async function credentials(){
 const {NEXTAUTH_SECRET:secret,GOOGLE_CLIENT_ID:client_id,GOOGLE_CLIENT_SECRET:client_secret}=process.env;
 if(!secret||!client_id||!client_secret)return;
 await connectDB();
 const grant=await GrantModel.findById(ownerEmail).select('+sealed').lean();
 if(!grant)return;
 const decoded=await decode({secret,salt,token:grant.sealed}).catch(()=>null);
 if(typeof decoded?.refresh!=='string')return;
 return {sealed:grant.sealed,params:{client_id,client_secret,refresh_token:decoded.refresh,grant_type:'refresh_token'}};
}
export async function gmailLinked(){return Boolean(await credentials())}

function mimePart(type:'plain'|'html',content:string){
 const body=Buffer.from(content,'utf8').toString('base64').match(/.{1,76}/g)?.join('\r\n');
 return [`Content-Type: text/${type}; charset=UTF-8`,'Content-Transfer-Encoding: base64','',body].join('\r\n');
}

// Only owner notifications include HTML and the private studio link.
function mime(to:string,subject:string,{text,html,replyTo}:{text:string;html?:string;replyTo?:string}){
 if(/[\r\n]/.test(to+(replyTo??'')))throw new Error('Invalid recipient');
 const parts=[mimePart('plain',text)];
 if(html){
  const boundary=`portfolio-${randomUUID()}`;
  parts.unshift(`Content-Type: multipart/alternative; boundary="${boundary}"`,'',`--${boundary}`);
  parts.push(`--${boundary}`,mimePart('html',html),`--${boundary}--`,'');
 }
 const raw=[`From: ${ownerEmail}`,`To: ${to}`,...(replyTo?[`Reply-To: ${replyTo}`]:[]),
  `Subject: ${subject}`,`Date: ${new Date().toUTCString()}`,'MIME-Version: 1.0',...parts].join('\r\n');
 return Buffer.from(raw).toString('base64url');
}
export async function sendGmail(contact:NotificationContact,reply?:string):Promise<Delivery>{
 let dispatched=false;
 try{
  const grant=await credentials();
  if(!grant)return 'not_sent';
  const token=await fetch('https://oauth2.googleapis.com/token',{
   method:'POST',body:new URLSearchParams(grant.params),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000),
  });
  if(!token.ok){
   // A revoked grant is unusable. Never invalidate a newer concurrent reconnect.
   if(token.status===400&&(await token.json()).error==='invalid_grant'){
    await GrantModel.deleteOne({_id:ownerEmail,sealed:grant.sealed});
   }
   return 'failed';
  }
  const {access_token}=await token.json();
  if(typeof access_token!=='string'||!access_token)return 'failed';
  const raw=reply===undefined?
   mime(ownerEmail,'New message from your portfolio',{...contactNotification(contact,process.env.NEXTAUTH_URL),replyTo:contact.email}):
   mime(contact.email,'Re: Your portfolio inquiry',{text:reply});
  dispatched=true;
  const res=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{
   method:'POST',headers:{Authorization:`Bearer ${access_token}`,'Content-Type':'application/json'},
   body:JSON.stringify({raw}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000),
  });
  if(!res.ok)return res.status>=500?'unknown':'failed';
  return (await res.json()).id?'sent':'unknown';
 }catch{
  // A lost response after dispatch is not proof that Gmail rejected the mail.
  return dispatched?'unknown':'failed';
 }
}
