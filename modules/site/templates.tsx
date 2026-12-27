import {Children,cloneElement,isValidElement,type ReactNode} from 'react';
import type {Field,Group,Row,Site} from './types';
import galleries from './galleries.json';
import type {Project} from '@/modules/content/content.validation';
import {Navbar} from '@/components/portfolio/Navbar';
import {Hero} from '@/components/portfolio/Hero';
import {Experience} from '@/components/portfolio/Experience';
import {Highlights} from '@/components/portfolio/Highlights';
import {Work} from '@/components/portfolio/Work';
import {ProjectDirectory} from '@/components/portfolio/ProjectDirectory';
import {Certificates} from '@/components/portfolio/Certificates';
import {Contact} from '@/components/portfolio/Contact';
import {Footer} from '@/components/portfolio/Footer';
const sections={hero:Hero,navbar:Navbar,experience:Experience,highlights:Highlights,work:Work,directory:(projects:Project[]=[])=>ProjectDirectory({projects}),blog:()=> <div className="section-bar reveal"><div><h2>Blog</h2><p>Articles, videos and notes from my projects.</p></div><a className="pill-btn pill-btn--black" href="/blog">All posts →</a></div>,certificates:Certificates,contact:Contact,footer:Footer};
type Section=keyof typeof sections;
const labels:Record<Section,string>={hero:'Profile & introduction',navbar:'Navigation',experience:'Experience & education',highlights:'Featured recognition',work:'Selected work',directory:'Project directory',blog:'Blog introduction',certificates:'Certificates & awards',contact:'Contact & social links',footer:'Footer'};
const lists:Record<string,[string,string]>={'highlights-subgrid':['awards','Highlight cards'],'work-stack':['cases','Case studies'],'bento-grid':['bento','More work'],'cert-grid':['credentials','Certificate cards'],'footer-links':['links','Footer links']};
const textLabels:Record<string,string>={h1:'Heading',h2:'Heading',h3:'Title',p:'Description',strong:'Title',li:'Detail',a:'Link text',button:'Button text','exp-org':'Organization','exp-date':'Dates','hero-bio':'Biography','case-label':'Project label','device-url':'Display address'};
function group(id:string,label:string,rows:Row[],repeatable=false):Group{return {id,label,rows,templates:structuredClone(rows),hidden:false,repeatable}}
export function findGroup(site:Site,id:string){return site.groups.find(g=>g.id===id)!}
// Next's public file lookup expects %26 in filenames, not in query parameters.
export function imageSource(value:string){
 if(!value.startsWith('/'))return value;
 return value.replace(/^[^?#]+/,path=>path.replaceAll('&','%26'));
}
// Only bind plain content and allowlisted attributes. JSX structure, styles,
// event hooks and SVGs always come from trusted server components.
function bind(section:Section,site:Site,collect:boolean,projects:Project[]=[],owner=false){
 let column=0;
 function register(id:string,label:string,rows:Row[],repeatable=false){
 if(!collect)return findGroup(site,id);
 const g=group(id,label,rows,repeatable);site.groups.push(g);return g;
 }
 function rowView(root:ReactNode,row:Row){
 let index=0;
 function field(label:string,value:string,kind:Field['kind']='text'){
 if(collect)row.fields.push({label,value,kind});
 return row.fields[index++]?.value??value;
 }
 function visit(node:ReactNode):ReactNode{
 if(!isValidElement<Record<string,unknown>>(node))return node;
 const p=node.props,tag=String(node.type),cls=String(p.className||'').split(' ')[0];
 if(tag==='footer'&&(g.hidden||g.rows[0]?.hidden))return null;
 if(tag==='svg'||p.id==='repoGrid'||p.id==='galleryModal'||p.id==='backToTop'||p.id==='themeToggle')return node;
 const attrs:Record<string,unknown>={};
 if(!collect&&typeof p['data-project']==='string'){
 const gallery=findGroup(site,p['data-project']);
 if(gallery.hidden||!gallery.rows.some(row=>!row.hidden))attrs.disabled=true;
 }
 const children=Children.toArray(p.children as ReactNode);
 const list=cls==='exp-col'?(++column===1?['jobs','Employment']:['education','Education']):lists[cls];
 if(list){
 const cards=children.filter(c=>isValidElement(c)&&(cls!=='work-stack'||c.type==='article'));
 const g=register(list[0],list[1],cards.map((_,template)=>({template,fields:[]})),true);
 const used=new Set<number>();
 const items=g.rows.map((item,i)=>{
 if(item.hidden)return null;
 const child=rowView(cards[item.template],item);
 const duplicate=used.has(item.template);used.add(item.template);
 return isValidElement<{id?:string}>(child)?cloneElement(child,{key:i,...(duplicate?{id:undefined}:{})}):child;
 });
 const extra=cls==='work-stack'?children.filter(c=>!cards.includes(c)).map(visit):[];
 return cloneElement(node,{},g.hidden?null:items,extra);
 }
 const title=String(p['aria-label']||'Link');
 if(typeof p.href==='string'){
 if(p.href.startsWith('mailto:'))attrs.href='mailto:'+field('Contact email',p.href.slice(7),'email');
 else attrs.href=field(title+' URL',p.href,'url');
 }
 if(typeof p['data-copy']==='string')attrs['data-copy']=p['data-copy'].includes('@')?'email':field('Copy value',p['data-copy']);
 if(typeof p.placeholder==='string')attrs.placeholder=field('Placeholder',p.placeholder);
 if(typeof p.src==='string')attrs.src=imageSource(field('Image',p.src,'image'));
 if(tag==='img'&&section!=='hero'){
  attrs.loading='lazy';attrs.decoding='async';
 }
 if(typeof p.alt==='string')attrs.alt=field('Alternative text',p.alt);
 if(typeof p['data-title']==='string'){
 attrs['data-title']=field('Viewer title',p['data-title']);
 if(cls!=='cert-card')attrs['data-img']=imageSource(field('Certificate image',String(p['data-img']),'image'));
 }
 if(p['aria-label']&&tag!=='nav')attrs['aria-label']=field('Accessible label',String(p['aria-label']));
 if(!children.length)return cloneElement(node,attrs);
 const label=cls==='hero-line'?['Name','Role','Second line'][index]:textLabels[cls]||textLabels[tag]||'Text';
 const start=index;
 const content=children.map(child=>{
 if(typeof child!=='string'||!child.trim()||child.trim()==='©'||child.trim()==='.')return visit(child);
 return field(label,child);
 });
 // Keep the original slots for existing documents. New edits occupy the first slot.
 if((tag==='p'||tag==='li')&&index-start>1&&typeof children[0]==='string'&&
   children.every(child=>typeof child==='string'||(isValidElement(child)&&child.type==='strong'))){
   const first=row.fields[start];
   if(collect)first.inline={length:index-start,suffix:children.at(-1)==='.'?'.':''};
   else if(row.fields.slice(start+1,index).every(f=>!f.value)){
     const parts=first.value.split(/(\*\*[^*]+\*\*)/g);
     return cloneElement(node,attrs,...parts.map((part,i)=>i%2?<strong key={i}>{part.slice(2,-2)}</strong>:part));
   }
 }
 if(cls==='cert-card')attrs['data-img']=imageSource(row.fields.find(f=>f.kind==='image')?.value??'');
 return cloneElement(node,attrs,...content);
 }
 return visit(root);
 }
 const g=register(section,labels[section],[{template:0,fields:[]}]);
 if(section!=='footer'&&(g.hidden||g.rows[0]?.hidden))return null;
 const view=section==='navbar'?Navbar({owner}):sections[section](projects);
 return rowView(view,g.rows[0]);
}
export function defaults():Site{
 const site:Site={version:0,groups:[]};
 for(const key of Object.keys(sections) as Section[])bind(key,site,true);
 for(const [key,gallery] of Object.entries(galleries)){
 site.groups.push(group(key,'Gallery · '+key,gallery.images.map(image=>({template:0,fields:[{label:'Image',kind:'image',value:image.src},{label:'Alternative text',kind:'text',value:image.alt}]})),true));
 }
 const settings={title:'Md Kawsar Ahmed Zihad — Full Stack Engineer & Web Instructor','Blog description':'Project notes, articles and videos by Md Zihad.',...Object.fromEntries(Object.entries(galleries).map(([k,v])=>[k+' gallery title',v.title]))};
 site.groups.push(group('settings','Page & gallery titles',[{template:0,fields:Object.entries(settings).map(([label,value])=>({label,value,kind:'text' as const}))}]));
 for(const g of site.groups)g.templates=structuredClone(g.rows);
 return site;
}
export function renderSection(key:Section,site:Site,projects:Project[]=[],owner=false){return bind(key,site,false,projects,owner)}
export function galleryData(site:Site){return Object.fromEntries(Object.keys(galleries).map((key,i)=>{
 const g=findGroup(site,key),settings=findGroup(site,'settings'),work=findGroup(site,'work');
 return [key,{title:settings.hidden||settings.rows[0]?.hidden?'Gallery':settings.rows[0].fields[i+2].value,images:g.hidden||work.hidden||work.rows[0]?.hidden?[]:g.rows.filter(row=>!row.hidden).map(({fields})=>({src:imageSource(fields[0].value),alt:fields[1].value}))}]
}))}
export function author(site:Site){
 const hero=findGroup(site,'hero');
 if(hero.hidden||hero.rows[0]?.hidden)return null;
 const fields=hero.rows[0].fields;
 return {name:fields[0].value,role:fields[1].value,image:imageSource(fields[4].value)};
}
