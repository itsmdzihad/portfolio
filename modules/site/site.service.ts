import {cache} from 'react';
import connectDB from '@/lib/mongodb';
import {ContentError} from '@/lib/errors';
import {Media} from '../media/media.model';
import {SiteModel} from './site.model';
import {validateSite} from './site.validation';
import {defaults,findGroup} from './templates';
import type {Site} from './types';
async function read():Promise<Site>{
 await connectDB();const doc=await SiteModel.findById('home').lean();
 return doc?validateSite(doc):defaults();
}
const parent:Record<string,string>={jobs:'experience',education:'experience',awards:'highlights',cases:'work',bento:'work',credentials:'certificates',links:'footer',terraignis:'work',aquarium:'work',proctor:'work',transport:'work'};
async function save(input:unknown){
 const site=validateSite(input);await connectDB();
 const ids=new Set<string>(),visible=new Set<string>();
 for(const group of site.groups){
 for(const row of group.rows)for(const field of row.fields){
 if(field.kind!=='image'||!field.value.startsWith('/api/media/'))continue;
 const id=field.value.slice(11);ids.add(id);
 const inherited=parent[group.id]?findGroup(site,parent[group.id]):undefined;
 if(!group.hidden&&!row.hidden&&!(inherited&&(inherited.hidden||inherited.rows[0]?.hidden)))visible.add(id);
 }}
 const mediaIds=[...ids];
 if(ids.size&&await Media.countDocuments({_id:{$in:mediaIds},kind:'image',deleting:false})!==ids.size)throw new ContentError('Choose an available image from Media library.');
 const groups=site.groups.map(({id,hidden,rows})=>({id,hidden,rows}));
 const record={groups,mediaIds,publicIds:[...visible],version:site.version+1};
 const stale=new ContentError('Another edit was saved. Reload before editing again.');
 if(site.version===0){
 try{await SiteModel.create({_id:'home',...record})}catch(e){if((e as {code?:number}).code===11000)throw stale;throw e}
 }else if(!(await SiteModel.updateOne({_id:'home',version:site.version},{$set:record})).matchedCount)throw stale;
 return {...site,version:record.version};
}
export const siteService={read,save};
export const publicSite=cache(()=>read().catch(()=>defaults()));
