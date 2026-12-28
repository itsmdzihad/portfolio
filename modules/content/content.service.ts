import type { Model } from 'mongoose';
import type { ZodType } from 'zod';
import connectDB from '@/lib/mongodb';
import {PostModel,ProjectModel,type Stored} from './content.model';
import {contentValidation,idSchema,revision,references,type PostInput,type ProjectInput,type RecordInfo} from './content.validation';
import { Media } from '@/modules/media/media.model';
import {ContentError} from '@/lib/errors';
import {normalizeVideoLink} from './video-links';
import {escapeRegex} from '@/lib/search';
import {clampPage,normalizePageNumber,normalizePageSize,normalizeQuery,normalizeStatus,WORKSPACE_PAGE_SIZE,type PageResult} from '@/lib/pagination';
async function validatedMedia(data:PostInput|ProjectInput){
 const ids=references(data);
 if(!ids.length)return [];
 const assets=await Media.find({_id:{$in:ids},deleting:false});
 if(assets.length!==ids.length)throw new ContentError('A file is missing. Select it again from the library.');
 for(const item of assets){
  const video='video' in data && data.video===`/api/media/${item._id}`;
  if((video && item.kind!=='video')||(!video && item.kind!=='image')||(data.cover.endsWith(item._id)&&item.kind!=='image'))throw new ContentError('Select the correct media type.');
 }
 return ids;
}
function serialize<T>(doc:Stored<T>):T & RecordInfo{
 const {createdAt,updatedAt,mediaIds,...data}=doc;
 return {...data,createdAt:createdAt.toISOString(),updatedAt:updatedAt.toISOString()} as T & RecordInfo;
}
async function prepareVideoPayload(payload:unknown){
 if(typeof payload!=='object'||payload===null||Array.isArray(payload))return payload;
 const source=payload as Record<string,unknown>;
 const next={...source};
 let changed=false;
 for(const key of ['video','youtubeVideo','linkedinVideo'] as const){
  if(typeof source[key]!=='string')continue;
  const value=await normalizeVideoLink(key,source[key] as string);
  if(value!==source[key]){next[key]=value;changed=true}
 }
 return changed?next:payload;
}
function service<T extends PostInput|ProjectInput>(model:Model<Stored<T>>,validator:ZodType<T>){
 const list=async(includeDrafts=false)=>{
 await connectDB();
 const docs=await model.find(includeDrafts?{}:{published:true}).exec();
 const entries=docs.map(d=>serialize<T>(d.toObject()));
 const date=(entry:T&RecordInfo)=>'publishedAt' in entry&&entry.publishedAt?entry.publishedAt:entry.updatedAt;
 return entries.sort((a,b)=>Date.parse(date(b))-Date.parse(date(a))||a._id.localeCompare(b._id));
 };
 const getPublished=async(id:string)=>{
 if(!idSchema.safeParse(id).success)return null;
 await connectDB();const doc=await model.findOne({_id:id,published:true});
 return doc?serialize<T>(doc.toObject()):null;
 };
 const get=async(id:string)=>{
 if(!idSchema.safeParse(id).success)return null;
 await connectDB();const doc=await model.findById(id);
 return doc?serialize<T>(doc.toObject()):null;
 };
 const page=async(options:{page?:unknown;pageSize?:unknown;status?:unknown;query?:unknown}={}):Promise<PageResult<T&RecordInfo>>=>{
 await connectDB();
 const filter:Record<string,unknown>={};
 const status=normalizeStatus(options.status);
 if(status==='published')filter.published=true;
 else if(status==='drafts')filter.published=false;
 const query=normalizeQuery(options.query);
 if(query)filter.title={$regex:escapeRegex(query),$options:'i'};
 const requested=normalizePageNumber(options.page);
 const pageSize=normalizePageSize(options.pageSize,WORKSPACE_PAGE_SIZE);
 const total=await model.countDocuments(filter).exec();
 const actual=total?clampPage(requested,total,pageSize):1;
 const docs=await model.find(filter).sort({updatedAt:-1,_id:1}).skip((actual-1)*pageSize).limit(pageSize).lean().exec();
 const items=docs.map(doc=>serialize<T>(doc as unknown as Stored<T>));
 return {items,total,page:actual,pageSize,hasMore:actual*pageSize<total};
 };
 const counts=async()=>{
 await connectDB();
 const [total,drafts]=await Promise.all([model.countDocuments({}).exec(),model.countDocuments({published:false}).exec()]);
 return {total,drafts};
 };
 const create=async(payload:unknown)=>{
 const data=validator.parse(await prepareVideoPayload(payload));await connectDB();
 const doc=await new model({...data,mediaIds:await validatedMedia(data)}).save();
 return serialize<T>(doc.toObject());
 };
 const update=async(payload:unknown)=>{
 const prepared=await prepareVideoPayload(payload);
 const where=revision.parse(prepared),data=validator.parse(prepared);await connectDB();
 const doc=await model.findOneAndUpdate(where,{$set:{...data,mediaIds:await validatedMedia(data)},$inc:{version:1}},{returnDocument:'after',runValidators:true});
 if(!doc)throw new ContentError('This item changed. Refresh before editing again.');
 return serialize<T>(doc.toObject());
 };
 const remove=async(_id:string,version:number)=>{
 const where=revision.parse({_id,version});await connectDB();
 if(!(await model.deleteOne(where)).deletedCount)throw new ContentError('Already changed or deleted. Refresh the list.');
 };
 return {list,getPublished,get,page,counts,create,update,remove};
}
export const postService=service<PostInput>(PostModel,contentValidation.post);
export const projectService=service<ProjectInput>(ProjectModel,contentValidation.project);
