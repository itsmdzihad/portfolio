"use client";
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ChevronLeft,ChevronRight,Inbox,Mail,MailCheck,MailOpen,RefreshCw,Reply,Search,Send} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {toast} from '@/components/ui/toaster';
import {ownerEmail} from '@/policy.mjs';
import {contactInitials} from '@/modules/inbox/initials';
import {sendScope,type Delivery,type InboxPage,type Thread} from '@/modules/inbox/types';

type Action='read'|'unread'|'notify'|'reply';
const statusLabel:Record<Delivery,string>={sent:'Sent',sending:'Sending…',failed:'Not sent',not_sent:'Not sent',unknown:'Unconfirmed · check Gmail Sent'};
function stamp(value:string,short=false){
 const date=new Date(value);
 if(!short)return date.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
 return date.toDateString()===new Date().toDateString()?date.toLocaleTimeString(undefined,{timeStyle:'short'}):date.toLocaleDateString(undefined,{month:'short',day:'numeric'});
}
function Initials({name}:{name:string}){
 return <span className="mail-avatar" aria-hidden="true">{contactInitials(name)}</span>;
}
async function request<T>(url:string,options:RequestInit):Promise<T>{
 const response=await fetch(url,{...options,cache:'no-store'});
 const data=await response.json();
 if(!response.ok)throw new Error(data.error||'Could not open your inbox.');
 return data;
}
function GmailConnection({connected,disabled,id}:{connected:boolean;disabled:boolean;id?:string}){
 const [opening,setOpening]=useState(false);
 const result=new URLSearchParams(location.search).get('gmail');
 async function connect(){
  setOpening(true);
  try{
   const {signIn}=await import('next-auth/react');
   await signIn('google',{callbackUrl:'/dashboard/inbox?gmail=return'+(id?'&message='+id:'')},{
    scope:`openid email profile ${sendScope}`,prompt:'consent',access_type:'offline',login_hint:ownerEmail,
   });
  }catch{toast({title:'Could not open Google. Please try again.',tone:'error'})}
  finally{setOpening(false)}
 }
 const error=result==='error'||(result==='return'&&!connected);
 return <div className="mail-account" data-linked={connected}>
  {connected?<MailCheck size={19}/>:<Mail size={19}/>}
  <div><strong>{connected?'Gmail connected':'Get notifications and reply from Gmail'}</strong>
   {connected?<span>{ownerEmail}</span>:<p>Messages are saved here. Enable the <a href="https://console.cloud.google.com/apis/library/gmail.googleapis.com" target="_blank" rel="noreferrer">Gmail API</a> and grant send access for {ownerEmail}.</p>}
   {error&&<p role="alert" className="text-destructive">Could not link Gmail. Check your Google permissions and try again.</p>}
  </div>
  <Button variant={connected?'ghost':'default'} size="sm" onClick={connect} disabled={disabled||opening}>{opening?'Opening Google…':connected?'Reconnect':'Connect Gmail'}</Button>
 </div>;
}

export default function ContactInbox({onUnread}:{onUnread:(count:number)=>void}){
 const [list,setList]=useState<InboxPage>();
 const [query,setQuery]=useState('');
 const [filter,setFilter]=useState('all');
 const [page,setPage]=useState(1);
 const [revision,refresh]=useState(0);
 const [loading,setLoading]=useState(true);
 const [listError,setListError]=useState('');
 const [thread,setThread]=useState<Thread>();
 const [busy,setBusy]=useState<Action>();
 const [drafts,setDrafts]=useState<Record<string,string>>({});
 const attempts=useRef(new Map<string,string>());
 const locked=useRef(false);
 const historyPanel=useRef<HTMLDivElement>(null);
 const draft=thread?drafts[thread.id]||'':'';
 const connected=!!list?.connected;
 const reload=()=>refresh(n=>n+1);
 useEffect(()=>{
  const controller=new AbortController();
  const {signal}=controller;
  const params=new URLSearchParams({q:query,filter,page:String(page)});
  setLoading(true);
  const timeout=setTimeout(async()=>{
   try{
    const data=await request<InboxPage>('/api/inbox?'+params,{signal});
    if(signal.aborted)return;
    setList(data);onUnread(data.unread);setListError('');
   }catch(error){if(!signal.aborted)setListError(error instanceof Error?error.message:'Could not load messages.')}
   finally{if(!signal.aborted)setLoading(false)}
  },query?220:0);
  return ()=>{clearTimeout(timeout);controller.abort()};
 },[query,filter,page,revision,onUnread]);
 useEffect(()=>{
  const id=new URLSearchParams(location.search).get('message');
  if(id&&/^[a-f0-9]{64}$/.test(id))void act('read',id);
  const focus=()=>reload();
  window.addEventListener('focus',focus);
  return ()=>window.removeEventListener('focus',focus);
 },[]);
 function edit(id:string,text:string){
  attempts.current.delete(id);
  setDrafts(prev=>({...prev,[id]:text}));
 }
 function select(next?:Thread){
  setThread(next);
  if(location.pathname!=='/dashboard/inbox')return;
  const url=new URL(location.href);
  if(next)url.searchParams.set('message',next.id);else url.searchParams.delete('message');
  window.history.replaceState(window.history.state,'',url.pathname+url.search);
 }
 async function act(action:Action,id:string){
  if(locked.current)return;
  locked.current=true;setBusy(action);
  try{
   const body:{action:Action;id:string;requestId?:string;text?:string}={action,id};
   if(action==='reply'){
    if(!connected||thread?.id!==id||!draft.trim())return;
    body.text=draft.trim();body.requestId=attempts.current.get(id)??crypto.randomUUID();
    attempts.current.set(id,body.requestId);
   }
   const next=await request<Thread>('/api/inbox',{method:'POST',headers:{'Content-Type':'application/json','x-studio-action':'inbox'},
    body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
   select(action==='unread'?undefined:next);
   if(action==='reply'){
    const status=next.replies.find(r=>r.id===body.requestId)?.status;
    if(status==='sent'){
     edit(id,'');toast({title:'Reply sent',description:next.email});
    }else if(status==='failed'||status==='not_sent'){
     attempts.current.delete(id);
     toast({title:'Reply not sent',description:'Check the Gmail API and reconnect your account. Your draft is still here.',tone:'error'});
    }else toast({title:'Delivery not confirmed. Check Gmail Sent before retrying.',tone:'info'});
    requestAnimationFrame(()=>{const node=historyPanel.current;if(node)node.scrollTop=node.scrollHeight});
   }else if(action==='notify'&&next.notification!=='sent')toast({title:'Could not confirm the notification. Check Gmail.',tone:'error'});
   reload();
  }catch(error){
   toast({title:action==='reply'?'Could not confirm delivery. Check Gmail Sent before retrying.':error instanceof Error?error.message:'Could not load message.',tone:'error'});
  }finally{locked.current=false;setBusy(undefined)}
 }
 return <section className="studio-inbox" aria-label="Contact inbox">
  <div className="mail-heading"><h1 className="font-semibold text-3xl tracking-tight">Inbox</h1>
   {list&&<span aria-live="polite">{list.unread} unread</span>}
   <Button size="icon" variant="outline" aria-label="Refresh inbox" title="Refresh inbox" disabled={loading||!!busy} onClick={()=>thread?act('read',thread.id):reload()}><RefreshCw/></Button>
  </div>
  {list&&<GmailConnection connected={connected} disabled={!!busy} id={thread?.id}/>}
  {listError&&<p role="alert" className="text-destructive">{listError} <button className="underline" onClick={reload}>Retry</button></p>}
  <div className="mail-split" data-open={!!thread}>
   <section className="mail-list" aria-label="Messages">
    <div className="mail-tools">
     <div className="mail-search"><Search size={16}/><Input type="search" aria-label="Search messages" maxLength={80} placeholder="Search messages" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/></div>
     <div className="mail-filters" role="group" aria-label="Filter messages">{['All','Unread','Replied'].map(label=>
      <button key={label} aria-pressed={filter===label.toLowerCase()} onClick={()=>{setFilter(label.toLowerCase());setPage(1)}}>{label}</button>)}</div>
    </div>
    <div className="mail-rows" key={list?.page+filter+query} aria-busy={loading}>
     {list?.items.map(item=><button key={item.id} className="mail-row" disabled={!!busy} aria-current={item.id===thread?.id} onClick={()=>act('read',item.id)}>
      <Initials name={item.name}/><span className="mail-snippet">
       <span>{item.unread&&<span className="mail-dot" role="img" aria-label="Unread"/>}<strong>{item.name}</strong><time dateTime={item.createdAt}>{stamp(item.createdAt,true)}</time></span>
       <span>{item.replied&&<Reply size={14} aria-label="Replied"/>}{item.preview}</span>
      </span>
     </button>)}
     {!list?.items.length&&!listError&&<div className="mail-empty" role="status"><Inbox/><strong>{loading?'Loading messages…':query?'No matching messages':filter==='all'?'No messages yet':filter==='unread'?'All caught up':'No replies yet'}</strong>
      {!loading&&!query&&filter==='all'&&<p>New contact form submissions will appear here.</p>}</div>}
    </div>
    {list&&list.pages>1&&<div className="mail-pages"><span>{list.page} of {list.pages} · {list.total} messages</span>
     <Button size="icon-sm" variant="ghost" disabled={loading||list.page===1} aria-label="Previous page" onClick={()=>setPage(list.page-1)}><ChevronLeft/></Button>
     <Button size="icon-sm" variant="ghost" disabled={loading||list.page===list.pages} aria-label="Next page" onClick={()=>setPage(list.page+1)}><ChevronRight/></Button></div>}
   </section>
   <section className="mail-detail" aria-label="Conversation" aria-busy={!!busy}>
    {!thread?<div className="mail-empty"><MailOpen/><strong>{busy?'Opening message…':'Select a message'}</strong><p>Read the conversation and reply by email.</p></div>:<>
     <div className="mail-person">
      <Button className="mail-back" variant="ghost" size="icon" disabled={!!busy} aria-label="Back to messages" onClick={()=>select()}><ArrowLeft/></Button>
      <Initials name={thread.name}/><div><h2>{thread.name}</h2><p>{thread.email}</p></div>
      <Button size="icon-sm" variant="ghost" aria-label="Mark unread" title="Mark unread" disabled={!!busy} onClick={()=>act('unread',thread.id)}><Mail/></Button>
     </div>
     <div className="mail-history" ref={historyPanel} key={thread.id}>
      <div className="mail-meta"><time dateTime={thread.createdAt}>{stamp(thread.createdAt)}</time></div>
      <p className="mail-text" dir="auto">{thread.message}</p>
      <div className="mail-meta"><span>Notification {statusLabel[thread.notification].toLowerCase()}</span>
       {connected&&['not_sent','failed'].includes(thread.notification)&&<button disabled={!!busy} onClick={()=>act('notify',thread.id)}>{busy==='notify'?'Sending…':'Send notification'}</button>}
      </div>
      {thread.replies.map(reply=><article className="mail-response" key={reply.id}>
       <div className="mail-meta"><strong>You</strong><time dateTime={reply.createdAt}>{stamp(reply.createdAt)}</time></div>
       <p className="mail-text" dir="auto">{reply.text}</p>
       <div className="mail-meta"><span className={reply.status==='sent'?'text-emerald-800':'text-destructive'}>{statusLabel[reply.status]}</span>
        {!draft&&['failed','not_sent'].includes(reply.status)&&<button disabled={!!busy} onClick={()=>edit(thread.id,reply.text)}>Use as draft</button>}</div>
      </article>)}
     </div>
     <form className="mail-compose" onSubmit={event=>{event.preventDefault();void act('reply',thread.id)}}>
      <label htmlFor="mail-reply"><Reply size={15}/>Reply to {thread.email}</label>
      <Textarea id="mail-reply" aria-label="Reply" dir="auto" placeholder={connected?'Write your reply…':'Connect Gmail to reply'} rows={4} maxLength={10000} value={draft} disabled={!connected||!!busy} onChange={e=>edit(thread.id,e.target.value)}/>
      <div><span>From {ownerEmail}</span><Button disabled={!connected||!!busy||!draft.trim()} type="submit"><Send/>{busy==='reply'?'Sending…':'Send reply'}</Button></div>
     </form>
    </>}
   </section>
  </div>
 </section>;
}
