import type { Model } from 'mongoose';
import type { ZodType } from 'zod';
import connectDB from '@/lib/mongodb';
import {PostModel,ProjectModel,type Stored} from './content.model';
import {contentValidation,idSchema,revision,references,type PostInput,type ProjectInput,type RecordInfo} from './content.validation';
import { Media } from '@/modules/media/media.model';
import {ContentError} from '@/lib/errors';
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
 const create=async(payload:unknown)=>{
 const data=validator.parse(payload);await connectDB();
 const doc=await new model({...data,mediaIds:await validatedMedia(data)}).save();
 return serialize<T>(doc.toObject());
 };
 const update=async(payload:unknown)=>{
 const where=revision.parse(payload),data=validator.parse(payload);await connectDB();
 const doc=await model.findOneAndUpdate(where,{$set:{...data,mediaIds:await validatedMedia(data)},$inc:{version:1}},{returnDocument:'after',runValidators:true});
 if(!doc)throw new ContentError('This item changed. Refresh before editing again.');
 return serialize<T>(doc.toObject());
 };
 const remove=async(_id:string,version:number)=>{
 const where=revision.parse({_id,version});await connectDB();
 if(!(await model.deleteOne(where)).deletedCount)throw new ContentError('Already changed or deleted. Refresh the list.');
 };
 return {list,getPublished,create,update,remove};
}
export const postService=service<PostInput>(PostModel,contentValidation.post);
export const projectService=service<ProjectInput>(ProjectModel,contentValidation.project);
