import z from 'zod';
import {ContentError} from '@/lib/errors';
import {defaults} from './templates';
import type {Field,Site} from './types';
const payload=z.object({version:z.number().int().nonnegative(),groups:z.array(z.object({id:z.string(),hidden:z.boolean(),rows:z.array(z.object({template:z.number().int().nonnegative(),hidden:z.boolean().optional(),fields:z.array(z.object({value:z.string().max(5000)})).max(100)})).max(60)})).max(50)});
function validate(field:Field){
 const value=field.value.trim();
 if(field.kind==='text')return true;
 if(field.kind==='email')return z.email().safeParse(value).success;
 if(!value||value!==field.value||/[\\\x00-\x1f]/.test(value))return false;
 if(value.startsWith('/api/media/'))return z.uuid().safeParse(value.slice(11)).success;
 if(/^\/(?!\/)/.test(value))return true;
 if(field.kind==='url'&&/^(#[\w-]+|mailto:[^\s]+|tel:[+\d -]+)$/.test(value))return true;
 return z.url({protocol:field.kind==='image'?/^https$/:/^https?$/}).safeParse(value).success;
}
export function validateSite(input:unknown){return rebuild(input,defaults(),true)}

// Drafts may have unfinished URLs. Never trust cached field types or template markup.
export function restoreSiteDraft(input:unknown,saved:Site){
 return rebuild(input,{...saved,groups:saved.groups.map(group=>({...group}))},false);
}
function rebuild(input:unknown,site:Site,publishing:boolean){
 const data=payload.parse(input);
 if(!publishing&&data.version!==site.version)throw new ContentError('The published portfolio has changed.');
 site.version=data.version;
 if(data.groups.length!==site.groups.length)throw new ContentError('Reload the editor and try again.');
 for(const [i,g] of site.groups.entries()){
 const source=data.groups[i];
 if(g.id!==source.id||(!g.repeatable&&source.rows.length!==1))throw new ContentError('Invalid section.');
 g.hidden=source.hidden;
 g.rows=source.rows.map(({template,fields,hidden})=>{
 const base=g.templates[template];
 if(!base||base.fields.length!==fields.length)throw new ContentError('Invalid layout in '+g.label);
 return {template,...(hidden?{hidden:true}:{}),fields:base.fields.map((original,index)=>{
 const field={...original,value:fields[index].value};
 if(publishing&&!validate(field))throw new ContentError(`${g.label}: check ${field.label}.`);
 return field;
 })};
 });
 }
 return site;
}
