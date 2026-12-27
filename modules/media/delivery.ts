import {admin} from '@/lib/auth';
import {deliveryUrl} from '@/lib/cloudinary';
import {idSchema} from '../content/content.validation';
import {Media} from './media.model';
import {mediaService} from './media.service';
export async function serveMedia(request:Request,id:string){
 const missing=()=>new Response(null,{status:404});
 if(!idSchema.safeParse(id).success)return missing();
 try{
 if(!await mediaService.isPublic(id)&&!await admin())return missing();
 const asset=await Media.findOne({_id:id,deleting:false});if(!asset)return missing();
 const range=request.headers.get('range');
 const file=await fetch(deliveryUrl(asset),{cache:'no-store',headers:range?{Range:range}:{},signal:request.signal});
 if(!file.ok)return new Response(null,{status:file.status===416?416:502});
 const headers=new Headers({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Type':`${asset.kind}/${asset.format}`});
 for(const name of ['content-length','content-range','accept-ranges']){const value=file.headers.get(name);if(value)headers.set(name,value)}
 return new Response(file.body,{status:file.status,headers});
 }catch{return new Response(null,{status:503})}
}
