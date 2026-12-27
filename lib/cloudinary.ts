import {v2 as cloudinary,type UploadApiResponse} from 'cloudinary';
import type {MediaRecord} from '@/modules/media/media.model';
import {ContentError} from './errors';
export function cloud(){
 const {CLOUDINARY_API_KEY:api_key,CLOUDINARY_API_SECRET:api_secret,CLOUDINARY_CLOUD_NAME:cloud_name}=process.env;
 if(!cloud_name||!api_key||!api_secret)throw new ContentError('Cloudinary is not configured.');
 cloudinary.config({cloud_name,api_key,api_secret,secure:true});return cloudinary;
}
export function uploadTicket(){
 const config=cloud();
 const cloudName=process.env.CLOUDINARY_CLOUD_NAME!,apiKey=process.env.CLOUDINARY_API_KEY!,apiSecret=process.env.CLOUDINARY_API_SECRET!;
 const timestamp=Math.floor(Date.now()/1000);
 function sign(params:Record<string,string|number>){
  return config.utils.api_sign_request({...params,timestamp},apiSecret);
 }
 return {cloudName,apiKey,timestamp,sign};
}
export function storeFile(bytes:Buffer,kind:'image'|'video',id:string){
 return new Promise<UploadApiResponse>((resolve,reject)=>{
 const stream=cloud().uploader.upload_stream({type:'authenticated',resource_type:kind,public_id:`zihad-portfolio/${id}`,overwrite:false,allowed_formats:kind==='image'?['webp']:['mp4','webm']},(error,uploaded)=>{
 if(error||!uploaded||uploaded.existing)return reject(new ContentError('Cloudinary could not accept this file.'));resolve(uploaded);
 });stream.on('error',reject);stream.end(bytes);
 });
}
export async function destroyFile(asset:Pick<MediaRecord,'kind'|'publicId'>){
 const result=await cloud().uploader.destroy(asset.publicId,{type:'authenticated',resource_type:asset.kind,invalidate:true});
 if(!['ok','not found'].includes(result.result))throw new ContentError('Cloudinary could not remove this file.');
}
export function deliveryUrl(asset:MediaRecord){return cloud().url(asset.publicId,{resource_type:asset.kind,type:'authenticated',format:asset.format,secure:true,sign_url:true});}
