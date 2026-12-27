"use client";
import {useEffect,useRef,useState} from 'react';
import {Pencil,Search,Trash2,CloudUpload,Check,X,ExternalLink} from 'lucide-react';
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogFooter} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Card} from '@/components/ui/card';
import {signFileUpload,completeFileUpload,deleteFile,renameFile} from '@/actions/dashboard';
import type {Asset} from '@/modules/media/media.model';
import {mediaUrl} from '@/modules/content/content.validation';
export type LibraryProps={files:Asset[];onFiles:(items:Asset[])=>void};
type Props=LibraryProps & {onSelect?:(file:Asset)=>void;kind?:Asset['kind'];searchTarget?:{name:string}};
const imageTypes=['image/jpeg','image/png','image/webp'];
const videoTypes=['video/mp4','video/webm'];
async function prepareDirectUpload(file:File){
 if(file.type.startsWith('video/')){
  if(!videoTypes.includes(file.type))throw new Error('Choose an MP4 or WebM video.');
  if(file.size>25*1024**2)throw new Error('Videos can be up to 25 MB.');
  return {kind:'video' as const,payload:file};
 }
 if(!imageTypes.includes(file.type))throw new Error('Choose a JPEG, PNG, WebP, MP4 or WebM file.');
 if(file.size>8*1024**2)throw new Error('Images can be up to 8 MB.');
 const url=URL.createObjectURL(file);
 try{
  const image=await new Promise<HTMLImageElement>((resolve,reject)=>{
   const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Choose a valid JPEG, PNG or WebP image.'));img.src=url;
  });
  if(image.naturalWidth*image.naturalHeight>32_000_000)throw new Error('Image dimensions are too large.');
  const scale=Math.min(1,2000/image.naturalWidth);
  const width=Math.max(1,Math.round(image.naturalWidth*scale)),height=Math.max(1,Math.round(image.naturalHeight*scale));
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d');if(!context)throw new Error('Could not prepare this image.');
  context.drawImage(image,0,0,width,height);
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',0.87));
  if(!blob||blob.type!=='image/webp')throw new Error('This browser could not convert the image to WebP.');
  return {kind:'image' as const,payload:new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:'image/webp'})};
 }finally{URL.revokeObjectURL(url)}
}
async function uploadDirect(file:File):Promise<Asset>{
 const {kind,payload}=await prepareDirectUpload(file);
 const ticket=await signFileUpload({name:file.name,kind,size:file.size,type:file.type});
 if(!ticket.success)throw new Error(ticket.message);
 const form=new FormData();
 for(const [key,value] of Object.entries(ticket.data.fields))form.append(key,value);
 form.append('file',payload);
 const response=await fetch(ticket.data.uploadUrl,{method:'POST',body:form});
 const result=await response.json().catch(()=>({})) as {error?:{message?:string}};
 if(!response.ok)throw new Error(result.error?.message||'Cloudinary could not accept this file.');
 const done=await completeFileUpload({id:ticket.data.id,name:file.name,kind});
 if(!done.success)throw new Error(done.message);
 return done.data;
}
export function MediaLibrary({files,onFiles,onSelect,kind,searchTarget}:Props){
 const input=useRef<HTMLInputElement>(null);
 const [query,setQuery]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 useEffect(()=>{if(searchTarget)setQuery(searchTarget.name)},[searchTarget]);
 const [edit,setEdit]=useState<Asset|null>(null);const [remove,setRemove]=useState<Asset|null>(null);
 const shown=files.filter(f=>(!kind||f.kind===kind)&&f.name.toLowerCase().includes(query.trim().toLowerCase()));
 async function act<T>(work:()=>Promise<{success:true,data:T}|{success:false,message:string}>,apply:(result:T)=>void){
 if(busy)return;setBusy(true);setError('');
 try{const result=await work();if(result.success)apply(result.data);else setError(result.message)}catch(error){setError(error instanceof Error?error.message:'Transfer failed. Check your connection or file size.')}finally{setBusy(false)}
 }
 function upload(file:File){
 act(async()=>{
  try{return {success:true as const,data:await uploadDirect(file)}}
  catch(error){return {success:false as const,message:error instanceof Error?error.message:'Upload failed. Check your connection and try again.'}}
 },asset=>{onFiles([asset,...files]);setQuery('');onSelect?.(asset)});
 }
 return <div className="space-y-5">
 <div className="flex flex-wrap items-center gap-3"><div className="relative flex-1 min-w-36"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input aria-label="Search files" className="bg-white pl-9" placeholder="Search files" value={query} onChange={e=>setQuery(e.target.value)}/></div>
 <input hidden type="file" ref={input} aria-label="Upload file" accept={kind==='video'?'video/mp4,video/webm':kind==='image'?'image/png,image/jpeg,image/webp':'image/png,image/jpeg,image/webp,video/mp4,video/webm'} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)upload(file)}}/>
 <Button type="button" disabled={busy} onClick={()=>input.current?.click()}><CloudUpload/>{busy?'Working…':'Upload'}</Button></div>
 <p className="text-xs text-muted-foreground">{kind!=='video'&&'JPEG, PNG or WebP up to 8 MB. '}{kind!=='image'&&'MP4 or WebM up to 25 MB.'}</p>
 {error&&<p role="alert" className="text-destructive">{error}</p>}
 {!shown.length&&<div className="rounded-xl border border-dashed bg-white p-10 text-center text-muted-foreground">{query?'No matching files.':'No files here yet.'}</div>}
 <div className={`grid gap-4 sm:grid-cols-2 ${onSelect?'':'xl:grid-cols-3 2xl:grid-cols-4'}`}>
 {shown.map(file=>{const src=mediaUrl(file._id);return <Card key={file._id} className="gap-3 p-3 min-w-0">
 <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-muted">{file.kind==='image'?<img src={src} loading="lazy" alt={file.name} className="size-full object-contain"/>:<video src={src} controls preload="metadata" className="size-full"/>}</div>
 {edit?._id===file._id?<div className="flex"><Input aria-label="File name" value={edit.name} maxLength={140} onChange={e=>setEdit({...edit,name:e.target.value})}/><Button type="button" variant="ghost" size="icon" aria-label="Save file name" disabled={busy||!edit.name.trim()} onClick={()=>act(()=>renameFile(file._id,edit.name),item=>{onFiles(files.map(f=>f._id===file._id?item:f));setEdit(null)})}><Check/></Button><Button type="button" variant="ghost" size="icon" aria-label="Cancel rename" onClick={()=>setEdit(null)}><X/></Button></div>:<div><p className="truncate font-medium" title={file.name}>{file.name}</p><p className="text-xs text-muted-foreground mt-1">{file.format.toUpperCase()} · {Math.ceil(file.bytes/1024).toLocaleString('en-US')} KB</p></div>}
 {onSelect?<Button type="button" disabled={busy} variant="outline" onClick={()=>onSelect(file)}>Use {file.kind}</Button>:<div className="flex items-center gap-1 border-t pt-2"><Button asChild variant="ghost" size="sm" className="mr-auto"><a target="_blank" rel="noreferrer" href={src}>View <ExternalLink/></a></Button><Button size="icon" variant="ghost" aria-label="Rename file" disabled={busy} onClick={()=>setEdit(file)}><Pencil/></Button><Button size="icon" variant="ghost" aria-label="Delete file" disabled={busy} onClick={()=>setRemove(file)}><Trash2/></Button></div>}
 </Card>})}</div>
 <Dialog open={!!remove} onOpenChange={open=>!open&&setRemove(null)}><DialogContent><DialogHeader><DialogTitle>Delete file?</DialogTitle><DialogDescription className="break-all">Remove {remove?.name} from Cloudinary? This cannot be undone.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={()=>setRemove(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={()=>{if(remove){setRemove(null);act(()=>deleteFile(remove._id),()=>onFiles(files.filter(f=>f._id!==remove._id)))}}}>Delete permanently</Button></DialogFooter></DialogContent></Dialog>
 </div>
}
