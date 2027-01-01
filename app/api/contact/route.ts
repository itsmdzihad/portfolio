import {contactInput,inbox,RateLimited} from '@/modules/inbox/inbox.service';

const maxBytes=32*1024;
function error(status:number,message:string){return Response.json({success:false,message},{status})}
export async function POST(request:Request){
 const headers=request.headers;
 if(headers.get('content-type')?.split(';')[0].trim()!=='application/json'||headers.get('sec-fetch-site')==='cross-site')return error(415,'Submit the form from the portfolio.');
 const tooLarge=()=>error(413,'Please shorten your message.');
 if(Number(headers.get('content-length'))>maxBytes)return tooLarge();
 let input:unknown;
 try{
  const reader=request.body?.getReader();
  if(!reader)return error(400,'Please fill in all fields.');
  const chunks:Uint8Array[]=[];
  let size=0;
  while(true){
   const {value,done}=await reader.read();if(done)break;
   size+=value.byteLength;
   if(size>maxBytes){await reader.cancel();return tooLarge()}
   chunks.push(value);
  }
  input=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 }catch{return error(400,'Invalid submission. Please try again.')}
 const result=contactInput.safeParse(input);
 if(!result.success)return error(400,'Enter your name, a valid email and a message of up to 5,000 characters.');
 const ip=(headers.get('x-vercel-forwarded-for')||headers.get('x-forwarded-for')||'').split(',')[0].trim().slice(0,64);
 try{
  await inbox.receive(result.data,ip);
  return Response.json({success:true},{status:201});
 }catch(e){
  if(e instanceof RateLimited)return error(429,'Too many messages. Please try again in 10 minutes.');
  return error(503,'Could not save your message. Please try again.');
 }
}
