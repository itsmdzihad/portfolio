import {useState,type ReactNode} from 'react';
import type {Field,Row} from '@/modules/site/types';

const captions: Record<string, Record<number,string>> = {
  hero: {0:'Full name',1:'Job title',2:'Subtitle',4:'Profile photo'},
  credentials: {0:'Lightbox title',1:'Certificate',3:'Certificate name',4:'Award or issuer'},
  footer: {0:'Closing message',1:'Copyright line'},
  contact: {9:'Name placeholder',10:'Email placeholder',11:'Message placeholder',12:'Send button',13:'Copy email button',14:'Phone number to copy',15:'Copy phone button'},
  settings:{0:'Browser title'},
  highlights:{0:'Category'},
  directory:{5:'All filter',6:'Full-stack filter',7:'DevOps filter',8:'AI filter',9:'Empty message'},
};

function category(id:string,field:Field,i:number){
  const {label,kind}=field;
  if(label==='Accessible label'||label==='Alternative text'||label==='Viewer title')return 'Advanced';
  if(id==='contact')return i<8?'Contact':'Contact form';
  if(id==='navbar')return i>=18?'Menu':i<10?'Navigation':'External & CTA';
  if(id==='directory'&&i>=5)return 'Filters';
  if(kind==='url'||label==='Link text'||label==='Button text')return 'Links';
  if(['cases','bento'].includes(id)){
    if(kind==='image'||label==='Display address')return 'Media';
    if(i>=3&&!['Description'].includes(label))return 'Details';
  }
  if(id==='settings'&&i>1)return 'Galleries';
  return 'Content';
}

export function FieldLayout({row,group,render}:{row:Row;group:string;render:(f:Field,i:number)=>ReactNode}){
  const [part,setPart]=useState('');
  const sections=new Map<string,number[]>();
  for(let i=0;i<row.fields.length;){
    const field=row.fields[i];
    const key=category(group,field,i);
    if(!sections.has(key))sections.set(key,[]);
    sections.get(key)!.push(i);
    i+=field.inline?.length??1;
  }
  const tabs=[...sections.keys()].filter(name=>name!=='Advanced');
  const active=tabs.includes(part)?part:tabs[0];
  if(!active&&!sections.has('Advanced'))return null;
  function field(i:number){
    const f=row.fields[i];
    let label=captions[group]?.[i]??f.label;
    const previous=row.fields[i-1];
    if(label==='Accessible label'&&previous)label=previous.label.replace(' URL','')+' label';
    if(label==='Link URL')label='Destination';
    if(label==='Text'&&active==='Details')label='Description';
    if(label==='Text'&&group==='cases'&&row.template===1)label=`Skill ${i-2}`;
    let value=f.value;
    if(f.inline){
      const rest=row.fields.slice(i+1,i+f.inline.length);
      if(rest.some(part=>part.value)){
        value+=rest.map(part=>part.label==='Title'&&part.value?`**${part.value}**`:part.value).join('')+f.inline.suffix;
      }
    }
    return render({...f,label,value},i);
  }
  const fields=sections.get(active)??[];
  return <div className="focus-fields">
    {tabs.length>1&&<div className="focus-tabs" role="group" aria-label="Field groups">
      {tabs.map(tab=><button key={tab} aria-pressed={active===tab} onClick={()=>setPart(tab)}>{tab}</button>)}
    </div>}
    {fields.map((i,pos)=>{
      if(row.fields[i].kind==='url'&&row.fields[i+1]?.label==='Link text'&&fields.includes(i+1)){
        return <div className="focus-link" key={i}>{field(i+1)}{field(i)}</div>;
      }
      if(pos&&row.fields[i].label==='Link text'&&row.fields[i-1]?.kind==='url')return null;
      return field(i);
    })}
    {sections.has('Advanced')&&<details className="focus-advanced">
      <summary>Advanced settings</summary>
      <div className="grid gap-4 pt-4">{sections.get('Advanced')!.map(field)}</div>
    </details>}
  </div>;
}
