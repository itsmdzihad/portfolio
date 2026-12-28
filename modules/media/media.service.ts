import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import z from 'zod';
import {cloud,destroyFile,storeFile,uploadTicket} from '@/lib/cloudinary';
import connectDB from '@/lib/mongodb';
import {ContentError} from '@/lib/errors';
import {PostModel,ProjectModel} from '../content/content.model';
import {idSchema} from '../content/content.validation';
import {Media,type Asset} from './media.model';
import {SiteModel} from '../site/site.model';
import {escapeRegex} from '@/lib/search';
import {clampPage,normalizePageNumber,normalizePageSize,normalizeQuery,MEDIA_PAGE_SIZE,type PageResult} from '@/lib/pagination';

export async function prepareUpload(file:File){
 if(!(file instanceof File)||!file.size)throw new ContentError('Choose a file.');
 const video=['video/mp4','video/webm'].includes(file.type);
 if(file.size>(video?25:8)*1024**2)throw new ContentError('Images can be up to 8 MB, videos up to 25 MB.');
 const bytes=Buffer.from(await file.arrayBuffer());
 if(video){
 const valid=file.type==='video/mp4'?bytes.toString('ascii',4,8)==='ftyp':bytes.subarray(0,4).equals(Buffer.from('1a45dfa3','hex'));
 if(!valid)throw new ContentError('Invalid video.');
 return {kind:'video' as const,bytes};
 }
 try{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error();
 const image=sharp(bytes,{limitInputPixels:32000000});
 if(!['jpeg','png','webp'].includes((await image.metadata()).format||''))throw new Error();
 return {kind:'image' as const,bytes:await image.rotate().resize({width:2000,withoutEnlargement:true}).webp({quality:87}).toBuffer()};
 }catch{throw new ContentError('Choose a JPEG, PNG, WebP, MP4 or WebM file.')}
}
const fileName=z.string().trim().min(1).max(140);
function dto({_id,name,kind,format,bytes}:Asset):Asset{return {_id,name,kind,format,bytes}}
const uploadRequest=z.object({name:fileName,kind:z.enum(['image','video']),size:z.number().int().positive(),type:z.string()});
const completion=z.object({id:idSchema,name:fileName,kind:z.enum(['image','video'])});
const maxBytes={image:8*1024**2,video:25*1024**2};
async function signUpload(input:unknown){
 const request=uploadRequest.parse(input);
 if(request.size>maxBytes[request.kind])throw new ContentError(request.kind==='image'?'Images can be up to 8 MB.':'Videos can be up to 25 MB.');
 if(request.kind==='image'&&!['image/jpeg','image/png','image/webp'].includes(request.type))throw new ContentError('Choose a JPEG, PNG, WebP, MP4 or WebM file.');
 if(request.kind==='video'&&!['video/mp4','video/webm'].includes(request.type))throw new ContentError('Choose a JPEG, PNG, WebP, MP4 or WebM file.');
 const id=randomUUID(),publicId=`zihad-portfolio/${id}`;
 const params={public_id:publicId,type:'authenticated',allowed_formats:request.kind==='image'?'webp':'mp4,webm'};
 const {cloudName,apiKey,timestamp,sign}=uploadTicket();
 const signature=sign(params);
 return {id,name:request.name,kind:request.kind,publicId,uploadUrl:`https://api.cloudinary.com/v1_1/${cloudName}/${request.kind}/upload`,fields:{...params,timestamp:String(timestamp),api_key:apiKey,signature}};
}
async function completeUpload(input:unknown){
 const done=completion.parse(input),publicId=`zihad-portfolio/${done.id}`;
 await connectDB();
 const existing=await Media.findById(done.id).lean();
 if(existing){
  if(existing.deleting||existing.kind!==done.kind||existing.publicId!==publicId)throw new ContentError('This file is no longer available.');
  return dto(existing);
 }
 let resource:{public_id?:string,format?:string,bytes?:number};
 try{resource=await cloud().api.resource(publicId,{type:'authenticated',resource_type:done.kind})}catch{throw new ContentError('Upload was not found in Cloudinary. Try again.')}
 const format=String(resource.format||''),bytes=Number(resource.bytes||0);
 const valid=resource.public_id===publicId&&bytes>0&&bytes<=maxBytes[done.kind]&&(done.kind==='image'?format==='webp':['mp4','webm'].includes(format));
 if(!valid){try{await destroyFile({kind:done.kind,publicId})}catch{}throw new ContentError('Cloudinary could not accept this file.')}
 // Concurrent retries must never remove a file another request already registered.
 const item=await Media.findOneAndUpdate({_id:done.id},
  {$setOnInsert:{name:done.name,kind:done.kind,publicId,format,bytes,deleting:false}},
  {upsert:true,returnDocument:'after',runValidators:true});
 if(!item||item.deleting||item.kind!==done.kind||item.publicId!==publicId)throw new ContentError('This file is no longer available.');
 return dto(item);
}
async function upload(file:File,id:string=randomUUID()){
 idSchema.parse(id);const {bytes,kind}=await prepareUpload(file);
 const name=fileName.parse(file.name.slice(0,140));await connectDB();
 const result=await storeFile(bytes,kind,id);
 const data={_id:id,name,kind,publicId:result.public_id,format:result.format,bytes:result.bytes};
 try{return dto(await Media.create(data))}catch(error){await destroyFile(data);throw error}
}
async function list(){
 await connectDB();
 return Media.find({deleting:false}).select('_id name kind format bytes').sort({createdAt:-1}).lean<Asset[]>();
}
async function page(options:{page?:unknown;pageSize?:unknown;query?:unknown;kind?:unknown}={}):Promise<PageResult<Asset>>{
 await connectDB();
 const filter:Record<string,unknown>={deleting:false};
 if(options.kind==='image'||options.kind==='video')filter.kind=options.kind;
 const query=normalizeQuery(options.query);
 if(query)filter.name={$regex:escapeRegex(query),$options:'i'};
 const requested=normalizePageNumber(options.page);
 const pageSize=normalizePageSize(options.pageSize,MEDIA_PAGE_SIZE,60);
 const total=await Media.countDocuments(filter).exec();
 const actual=total?clampPage(requested,total,pageSize):1;
 const items=await Media.find(filter).select('_id name kind format bytes').sort({createdAt:-1,_id:1}).skip((actual-1)*pageSize).limit(pageSize).lean<Asset[]>();
 return {items,total,page:actual,pageSize,hasMore:actual*pageSize<total};
}
async function count(){
 await connectDB();
 return Media.countDocuments({deleting:false}).exec();
}
async function inUse(id:string,publishedOnly:boolean){
 const filter={mediaIds:id,...(publishedOnly?{published:true}:{})};
 return Boolean(await PostModel.exists(filter)||await ProjectModel.exists(filter)||await SiteModel.exists(publishedOnly?{publicIds:id}:{mediaIds:id}));
}
async function isPublic(id:string){await connectDB();return inUse(idSchema.parse(id),true)}
async function rename(id:string,name:string){
 await connectDB();const item=await Media.findOneAndUpdate({_id:idSchema.parse(id),deleting:false},{name:fileName.parse(name)},{returnDocument:'after'});
 if(!item)throw new ContentError('File not found.');return dto(item);
}
async function remove(id:string){
 await connectDB();const item=await Media.findOneAndUpdate({_id:idSchema.parse(id),deleting:false},{deleting:true});
 if(!item)throw new ContentError('File no longer available.');
 try{
 if(await inUse(id,false))throw new ContentError('File in use. Remove it from posts, projects and portfolio sections first.');
 await destroyFile(item);
 }catch(error){await Media.updateOne({_id:id},{deleting:false});throw error}
 await Media.deleteOne({_id:id});
}
export const mediaService={list,page,count,upload,signUpload,completeUpload,rename,remove,isPublic};
