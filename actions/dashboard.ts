"use server";
import {revalidatePath} from 'next/cache';
import {ZodError} from 'zod';
import {admin} from '@/lib/auth';
import {ContentError} from '@/lib/errors';
import {postService,projectService} from '@/modules/content/content.service';
import type {Kind,Revision,Entry} from '@/modules/content/content.validation';
import {mediaService} from '@/modules/media/media.service';
import {siteService} from '@/modules/site/site.service';
export async function saveSite(input:unknown){return ownerAction(()=>siteService.save(input))}
async function ownerAction<T>(work:()=>Promise<T>){
 try{
 if(!await admin())throw new ContentError('Sign in with the owner account to continue.');
 const data=await work();
 revalidatePath('/dashboard','layout');revalidatePath('/');revalidatePath('/blog','layout');
 return {success:true as const,data};
 }catch(error){
 const message=error instanceof ContentError?error.message:error instanceof ZodError?error.issues[0].message:'Could not save. Check your connection and try again.';
 return {success:false as const,message};
 }
}
function service(kind:Kind){if(kind==='post')return postService;if(kind==='project')return projectService;throw new ContentError('Unknown content type.');}
export async function saveEntry(kind:Kind,payload:object){return ownerAction<Entry>(()=>{const store=service(kind);return '_id' in payload?store.update(payload):store.create(payload)})}
export async function deleteEntry(kind:Kind,item:Revision){return ownerAction(()=>service(kind).remove(item._id,item.version))}
export async function saveFile(form:FormData){return ownerAction(()=>mediaService.upload(form.get('file') as File))}
export async function signFileUpload(input:unknown){return ownerAction(()=>mediaService.signUpload(input))}
export async function completeFileUpload(input:unknown){return ownerAction(()=>mediaService.completeUpload(input))}
export async function deleteFile(id:string){return ownerAction(()=>mediaService.remove(id))}
export async function renameFile(id:string,name:string){return ownerAction(()=>mediaService.rename(id,name))}
