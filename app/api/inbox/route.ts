import z from 'zod';
import {admin} from '@/lib/auth';
import {ContentError} from '@/lib/errors';
import {inbox} from '@/modules/inbox/inbox.service';

function json(data:unknown,status=200){
 return Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
}
const id=z.string().regex(/^[a-f0-9]{64}$/);
const change=z.discriminatedUnion('action',[
 z.strictObject({action:z.enum(['read','unread','notify']),id}),
 z.strictObject({action:z.literal('reply'),id,text:z.string().trim().min(1).max(10000),requestId:z.uuid()}),
]);
async function owner(work:()=>Promise<Response>){
 try{
  if(!await admin())return json({error:'Please sign in with the owner account.'},401);
  return await work();
 }catch(e){
  if(e instanceof ContentError)return json({error:e.message},404);
  return json({error:'Could not confirm this action. Refresh the inbox and check before retrying.'},503);
 }
}
export function GET(request:Request){
 return owner(async()=>{
  const params=new URL(request.url).searchParams;
  return json(await inbox.page({query:params.get('q'),filter:params.get('filter'),page:params.get('page')}));
 });
}
export function POST(request:Request){
 return owner(async()=>{
  if(request.headers.get('sec-fetch-site')==='cross-site'||request.headers.get('content-type')?.split(';')[0]!=='application/json'||request.headers.get('x-studio-action')!=='inbox')return json({error:'Invalid origin.'},403);
  const result=change.safeParse(await request.json().catch(()=>null));
  if(!result.success)return json({error:'Check the message and try again.'},400);
  const data=result.data;
  if(data.action==='reply')return json(await inbox.reply({id:data.id,text:data.text,requestId:data.requestId}));
  if(data.action==='notify')await inbox.notify(data.id);
  return json(await inbox.thread(data.id,data.action==='notify'?undefined:data.action==='unread'));
 });
}
