import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import mongoose from 'mongoose';
import {POST} from '@/app/api/contact/route';
import {inbox} from '@/modules/inbox/inbox.service';
import {contactNotification} from '@/modules/inbox/notification';
import {findGroup,defaults} from '@/modules/site/templates';
import {auth} from '@/lib/auth';
import {sendScope} from '@/modules/inbox/types';

process.env.DB_URL='mongodb://127.0.0.1:27017';
process.env.DB_NAME='portfolio_inbox_test_'+randomUUID();
const draft={name:'  Sam  ',email:'sam@example.org',message:'  হ্যালো! <em>test</em>\nSecond line  ',requestId:randomUUID()};
function post(body:unknown,ip='192.0.2.1'){
 return POST(new Request('https://example.org/api/contact',{method:'POST',headers:{'Content-Type':'application/json','x-forwarded-for':ip},body:JSON.stringify(body)}));
}
test.after(async()=>{
 if(mongoose.connection.name===process.env.DB_NAME)await mongoose.connection.dropDatabase();
 await mongoose.disconnect();
});

test('contact is saved without Gmail; retries do not duplicate a private submission',async()=>{
 assert.equal(findGroup(defaults(),'contact').rows[0].fields.length,16);
 for(const res of await Promise.all([post(draft),post(draft)])){
  assert.equal(res.status,201);assert.deepEqual(await res.json(),{success:true});
 }
 const page=await inbox.page({});
 assert.equal(page.total,1);assert.equal(page.unread,1);
 const thread=await inbox.thread(page.items[0].id);
 assert.equal(thread.name,'Sam');assert.equal(thread.message,draft.message.trim());
 assert.equal(thread.notification,'not_sent');assert.deepEqual(thread.replies,[]);
 assert.equal((await inbox.page({query:'অন্য'})).total,0);
 assert.equal((await inbox.page({query:'হ্যালো'})).total,1);
});

test('rejects invalid or excessive data and never accepts a mail recipient from the browser',async()=>{
 for(const patch of [{email:'sam@example.org\r\nBcc: bad@evil.com'},{name:' '},{message:' '},{message:'a'.repeat(5001)},{to:'other@example.org'},{email:'not-an-address'}]){
  assert.equal((await post({...draft,...patch})).status,400);
 }
 assert.equal((await post({...draft,message:'a'.repeat(35000)})).status,413);
 await post({...draft,website:'bot',requestId:randomUUID()});
 assert.equal((await inbox.page({})).total,1);
});

test('a burst from one visitor is throttled across changing addresses',async()=>{
 for(let n=0;n<5;n++)assert.equal((await post({...draft,requestId:randomUUID(),email:`visitor${n}@example.org`},'192.0.2.2')).status,201);
 assert.equal((await post({...draft,requestId:randomUUID(),email:'six@example.org'},'192.0.2.2')).status,429);
});

test('notification renders the original Dhaka timestamp, safe lines and only a configured studio link',()=>{
 const contact={_id:'a'.repeat(64),name:'মোঃ জিহাদ',email:'demo+mail@example.org',createdAt:new Date('2026-12-31T18:03:00Z'),
  message:'<img src=x onerror="alert(1)">\r\n\r\nবাংলা & English'};
 for(const origin of [undefined,'invalid','javascript:alert(1)']){
  const {text,html}=contactNotification(contact,origin);
  assert.ok(html.includes('1 Jan 2027 · 12:03 AM (Dhaka)'));
  assert.ok(html.includes('>মোঃজি</div>'),'initials preserve Bengali vowel signs');
  assert.ok(html.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;<br><br>বাংলা &amp; English'));
  assert.ok(html.includes('href="mailto:demo+mail@example.org"'));
  assert.doesNotMatch(html,/javascript:|<img|Open in Inbox/i);
  assert.ok(text.includes(contact.message)&&!text.includes('Open in Portfolio Studio'));
 }
});

test('only verified owner consent links Gmail; notifications and idempotent replies use the stored address',async t=>{
 const owner='mdzihad2244@gmail.com';
 process.env.NEXTAUTH_URL='https://portfolio.example.org';
 process.env.NEXTAUTH_SECRET=randomUUID();process.env.GOOGLE_CLIENT_ID='test';process.env.GOOGLE_CLIENT_SECRET=randomUUID();
 const consent=(email:string,scope:string)=>auth.callbacks!.signIn!({
  user:{id:'owner',email},profile:{email,...{email_verified:true}},
  account:{provider:'google',type:'oauth',providerAccountId:'owner',scope,refresh_token:randomUUID()},
 });
 assert.equal(await consent('wrong@example.org',sendScope),false);
 assert.equal(await consent(owner,'openid email profile'),true);
 assert.equal((await inbox.page({})).connected,false);
 assert.equal(await consent(owner,`openid email ${sendScope}`),true);
 assert.equal((await inbox.page({})).connected,true);
 const mail:string[]=[];
 let fail=false,revoked=false,uncertain=false;
 t.mock.method(globalThis,'fetch',async(url:string,options:RequestInit)=>{
  if(revoked)return Response.json({error:'invalid_grant'},{status:400});
  if(url==='https://oauth2.googleapis.com/token')return Response.json({access_token:'isolated-test'});
  assert.equal(url,'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
  if(fail)return Response.json({error:{}},{status:403});
  mail.push(Buffer.from(JSON.parse(String(options.body)).raw,'base64url').toString());
  if(uncertain)throw new Error('Connection closed after sending');
  return Response.json({id:'gmail-test'});
 });
 const input={...draft,requestId:randomUUID(),name:'Sam & <Team>',email:'hello@example.org'};
 assert.equal((await post(input)).status,201);
 assert.equal(mail.length,1);assert.ok(mail[0].includes('To: '+owner+'\r\n'));
 assert.match(mail[0],/Reply-To: hello@example.org\r\n/);
 const {id}=(await inbox.page({query:input.email})).items[0];
 const boundary=mail[0].match(/Content-Type: multipart\/alternative; boundary="([^"]+)"\r\n/)?.[1];
 assert.ok(boundary,'Notifications need HTML and a plain-text alternative');
 const [header,plain,rich,end]=mail[0].split(`--${boundary}`);
 assert.match(header,/Subject: New message from your portfolio\r\n/);
 assert.equal(end,'--\r\n');
 function decode(part:string,type:string){
  const [headers,body]=part.trim().split('\r\n\r\n');
  assert.ok(headers.includes(`Content-Type: text/${type}; charset=UTF-8`));
  assert.ok(headers.includes('Content-Transfer-Encoding: base64'));
  assert.ok(body.split('\r\n').every(line=>line.length<=76));
  return Buffer.from(body,'base64').toString('utf8');
 }
 const text=decode(plain,'plain'),html=decode(rich,'html');
 const link=`https://portfolio.example.org/dashboard/inbox?message=${id}`;
 assert.ok(text.includes(input.message.trim())&&text.includes(input.email)&&text.includes(link));
 assert.ok(html.includes('Sam &amp; &lt;Team&gt;')&&html.includes(input.email));
 assert.ok(html.includes('হ্যালো! &lt;em&gt;test&lt;/em&gt;<br>Second line'));
 assert.ok(html.includes(`href="${link}"`)&&html.includes('Open in Inbox'));
 assert.doesNotMatch(html,/<em>test|<Team>|<script|<img/i);
 assert.equal((await inbox.thread(id,false)).unread,false);
 assert.equal((await inbox.thread(id)).notification,'sent');
 const reply={id,text:'ধন্যবাদ!',requestId:randomUUID()};
 await Promise.all([inbox.reply(reply),inbox.reply(reply)]);
 assert.equal(mail.length,2);assert.ok(mail[1].includes('From: '+owner+'\r\n'));
 assert.match(mail[1],/To: hello@example.org\r\n/);
 assert.match(mail[1],/Content-Type: text\/plain; charset=UTF-8/);
 assert.doesNotMatch(mail[1],/multipart|Reply-To:|text\/html/);
 assert.ok(Buffer.from(mail[1].split('\r\n\r\n')[1],'base64').toString().includes(reply.text));
 assert.equal((await inbox.thread(id)).replies.length,1);
 assert.equal((await inbox.page({filter:'replied'})).items[0].id,id);
 fail=true;
 const rejected={...input,email:'failure@example.org',requestId:randomUUID()};
 assert.equal((await post(rejected)).status,201);
 const failedId=(await inbox.page({query:rejected.email})).items[0].id;
 assert.equal((await inbox.thread(failedId)).notification,'failed');
 const failed=await inbox.reply({...reply,id:failedId,requestId:randomUUID()});
 assert.equal(failed.replies[0].status,'failed');assert.equal(failed.replied,false);
 fail=false;await inbox.notify(failedId);await inbox.notify(failedId);
 assert.equal(mail.length,3);assert.equal((await inbox.thread(failedId)).notification,'sent');
 uncertain=true;
 const attempt={id,text:'Uncertain delivery',requestId:randomUUID()};
 assert.equal((await inbox.reply(attempt)).replies.at(-1)?.status,'unknown');
 await inbox.reply(attempt);
 assert.equal(mail.length,4);
 uncertain=false;revoked=true;
 const expired=await inbox.reply({...attempt,requestId:randomUUID()});
 assert.equal(expired.replies.at(-1)?.status,'failed');
 assert.equal((await inbox.page({})).connected,false,'revoked Gmail must show Connect Gmail again');
 assert.equal(mail.length,4);
});
