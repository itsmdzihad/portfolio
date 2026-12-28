"use client";
import {useEffect,useState} from 'react';
import {AlertCircle,CheckCircle2,Info,X} from 'lucide-react';

export type ToastTone='success'|'error'|'info';
export type ToastInput={title:string;description?:string;tone?:ToastTone};
type ToastItem=ToastInput & {id:number};

let nextId=0;
export function toast(input:string|ToastInput){
 if(typeof window==='undefined')return;
 const value=typeof input==='string'?{title:input}:input;
 window.dispatchEvent(new CustomEvent<ToastItem>('studio:toast',{detail:{tone:'success',...value,id:++nextId}}));
}

export function Toaster(){
 const [items,setItems]=useState<ToastItem[]>([]);
 useEffect(()=>{
  function receive(event:Event){
   const detail=(event as CustomEvent<ToastItem>).detail;
   setItems(list=>[...list.filter(item=>item.id!==detail.id).slice(-3),detail]);
   window.setTimeout(()=>setItems(list=>list.filter(item=>item.id!==detail.id)),4500);
  }
  window.addEventListener('studio:toast',receive as EventListener);
  return()=>window.removeEventListener('studio:toast',receive as EventListener);
 },[]);
 if(!items.length)return null;
 return <div className="studio-toaster" aria-live="polite" aria-label="Notifications">
  {items.map(item=>{
   const tone=item.tone??'success';
   const Icon=tone==='success'?CheckCircle2:tone==='error'?AlertCircle:Info;
   return <div key={item.id} className="studio-toast" data-tone={tone} role={tone==='error'?'alert':'status'}>
    <span className="studio-toast-icon" aria-hidden="true"><Icon size={18}/></span>
    <div className="studio-toast-copy"><strong>{item.title}</strong>{item.description&&<p>{item.description}</p>}</div>
    <button type="button" className="studio-toast-close" aria-label="Dismiss notification" onClick={()=>setItems(list=>list.filter(next=>next.id!==item.id))}><X size={15}/></button>
   </div>;
  })}
 </div>;
}
