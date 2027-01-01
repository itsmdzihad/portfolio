// Use the local Next build for the public page and dashboard styles, an isolated MongoDB
// for contact storage, and a test transport in place of Google and the owner session.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {chromium}=require('playwright-core');
const {build}=require('esbuild');
const mongoose=require('mongoose');
const base='http://localhost:3017';
const db='portfolio_inbox_qa_'+randomUUID();
Object.assign(process.env,{DB_NAME:db,DB_URL:'mongodb://127.0.0.1:27017',NEXTAUTH_SECRET:randomUUID(),GOOGLE_CLIENT_ID:'qa',GOOGLE_CLIENT_SECRET:randomUUID(),NEXTAUTH_URL:base});
const {POST}=require('../app/api/contact/route.ts');
const {inbox}=require('../modules/inbox/inbox.service.ts');
const {linkGmail}=require('../modules/inbox/gmail.ts');
const {sendScope}=require('../modules/inbox/types.ts');

async function bundle(){
 const result=await build({write:false,bundle:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},
  stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
   import {createRoot} from 'react-dom/client';
   import Inbox from './components/dashboard/ContactInbox';
   import {Toaster} from './components/ui/toaster';
   const root=createRoot(document.getElementById('test'));
   const count=n=>window.unread=n;
   window.mount=()=>root.render(<><Inbox key={Math.random()} onUnread={count}/><Toaster/></>);
   window.mount();`},plugins:[{name:'test-consent',setup(b){
    b.onResolve({filter:/^next-auth\/react$/},()=>({path:'auth',namespace:'test'}));
    b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:'export const signIn=(...args)=>{window.consent=args}'}));
   }}]});
 return result.outputFiles[0].text;
}

test('visitor to owner inbox: retry, consent, notification, reply and mobile navigation',async t=>{
 const {ownerEmail}=require('../policy.mjs');
 let user='another@example.org';
 t.mock.module('next-auth',{exports:{getServerSession:async()=>({verified:true,user:{email:user}})}});
 const api=require('../app/api/inbox/route.ts');
 assert.equal((await api.GET(new Request(base+'/api/inbox'))).status,401);
 user=ownerEmail;
 const script=await bundle();
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true});
 t.after(async()=>{
  await browser.close();
  if(mongoose.connection.name===db)await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
 });
 const sent=[],errors=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(url==='https://oauth2.googleapis.com/token')return Response.json({access_token:'test'});
  assert.equal(url,'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
  sent.push(Buffer.from(JSON.parse(options.body).raw,'base64url').toString());return Response.json({id:'isolated'});
 });
 const page=await browser.newPage({viewport:{width:1440,height:940}});
 page.setDefaultTimeout(7000);
 page.on('pageerror',e=>errors.push(e.message));
 const button=name=>page.getByRole('button',{name,exact:true});
 const shot=async name=>{
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  if(process.env.STUDIO_SHOTS)await page.screenshot({path:`${process.env.STUDIO_SHOTS}/${name}.png`,fullPage:true});
 };
 await page.route('**/*',route=>route.request().url().startsWith(base+'/')&&route.request().method()==='GET'?route.continue():route.abort());
 let attempts=0;
 await page.route('**/api/contact',async route=>{
  const res=await POST(new Request(base+'/api/contact',{method:'POST',headers:route.request().headers(),body:route.request().postData()}));
  if(++attempts===1)return route.abort(); // Response lost after the message was saved.
  await route.fulfill({status:res.status,json:await res.json()});
 });
 await page.goto(base+'/#contact');
 await page.locator('#contactName').fill('Avery Chen');
 await page.locator('#contactEmail').fill('avery@example.org');
 const msg='Hi! I liked your portfolio. Are you available to work on a design system?\n\nধন্যবাদ!';
 await page.locator('#contactMsg').fill(msg);
 const submit=page.locator('#contactForm [type=submit]');
 await submit.click();await page.locator('.contact-status[data-error=true]').waitFor();
 assert.equal(await page.locator('#contactMsg').inputValue(),msg);
 await submit.click();await page.getByText('Thanks! Your message is in my inbox.').waitFor();
 assert.equal(await page.locator('#contactMsg').inputValue(),'');assert.equal(attempts,2);
 const first=await inbox.page({});assert.equal(first.total,1);assert.equal(first.unread,1);
 const post={method:'POST',headers:{'Content-Type':'application/json','x-studio-action':'inbox'},body:JSON.stringify({action:'reply',id:first.items[0].id,requestId:randomUUID(),text:'hello',to:'override@example.org'})};
 assert.equal((await api.POST(new Request(base+'/api/inbox',post))).status,400);
 assert.equal((await api.POST(new Request(base+'/api/inbox',{...post,headers:{...post.headers,'sec-fetch-site':'cross-site'}}))).status,403);
 assert.equal(sent.length,0);
 await page.goto(base+'/dashboard/inbox');
 const styles=await page.evaluate(()=>Array.from(document.styleSheets,s=>s.href).filter(Boolean));
 await page.route('**/api/inbox**',async route=>{
  const req=route.request(),method=req.method();
  const response=await api[method](new Request(req.url(),{method,headers:req.headers(),body:req.postData()}));
  await route.fulfill({status:response.status,json:await response.json()});
 });
 await page.setContent(`<html data-theme="dark"><head>${styles.map(href=>`<link rel="stylesheet" href="${href}">`).join('')}</head><body><main class="mx-auto max-w-6xl px-4 sm:px-8 py-7" id="test"></main></body></html>`);
 await page.evaluate(()=>window.process={env:{}});await page.addScriptTag({content:script});
 await button('Connect Gmail').click();await page.waitForFunction(()=>window.consent);
 const [provider,options,scope]=await page.evaluate(()=>window.consent);
 assert.equal(provider,'google');assert.equal(scope.access_type,'offline');assert.equal(scope.prompt,'consent');
 assert.ok(scope.scope.includes(sendScope));assert.match(options.callbackUrl,/^\/dashboard\/inbox/);
 await linkGmail(randomUUID());
 await inbox.receive({name:'Jordan Park',email:'jordan@example.org',message:'Could we arrange a short call next week?',requestId:randomUUID()},'');
 await page.evaluate(id=>{history.replaceState(null,'','?message='+id);window.mount()},first.items[0].id);
 await button('Send notification').click();await page.getByText('Notification sent').first().waitFor();
 await page.waitForFunction(()=>window.unread===1);
 const draft=page.getByRole('textbox',{name:'Reply'});
 await draft.fill('Thanks for reaching out! I’m available next month.');
 await page.getByRole('button',{name:/Jordan Park/}).click();await page.getByText('jordan@example.org',{exact:true}).waitFor();
 assert.equal(await draft.inputValue(),'');
 await page.getByRole('button',{name:/Avery Chen/}).click();await page.getByText('avery@example.org',{exact:true}).first().waitFor();
 assert.match(await draft.inputValue(),/Thanks for reaching out/);
 await button('Send reply').click();await page.waitForFunction(()=>document.querySelector('textarea')?.value==='');
 assert.equal(sent.length,3);assert.match(sent[2],/To: avery@example.org\r\n/);
 await button('Replied').click();await page.waitForFunction(()=>window.unread===0);await page.getByRole('button',{name:/Jordan Park/}).waitFor({state:'hidden'});
 await button('All').click();await page.getByRole('button',{name:/Jordan Park/}).waitFor();
 await shot('inbox-desktop');
 for(const width of [830,760,390,320]){
  await page.setViewportSize({width,height:850});await shot('inbox-'+width);
 }
 await button('Back to messages').click();await page.evaluate(()=>document.documentElement.dataset.theme='light');
 const search=page.getByRole('searchbox');await search.fill('avery');
 await page.getByRole('button',{name:/Jordan Park/}).waitFor({state:'hidden'});
 await page.getByRole('button',{name:/Avery Chen/}).click();
 await button('Mark unread').click();await page.waitForFunction(()=>window.unread===1);
 await button('Unread').click();await page.getByRole('button',{name:/Avery Chen/}).waitFor();await shot('inbox-list');
 assert.deepEqual(errors,[]);
});
