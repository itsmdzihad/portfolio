"use client";
import {useEffect,useRef,useState} from 'react';
import {Pencil,Search,Trash2,CloudUpload,Check,X,ExternalLink,ChevronLeft,ChevronRight} from 'lucide-react';
import {ConfirmDialog} from '@/components/ui/confirm-dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Card} from '@/components/ui/card';
import {Spinner} from '@/components/ui/spinner';
import {toast} from '@/components/ui/toaster';
import {signFileUpload,completeFileUpload,deleteFile,renameFile,listMediaPage} from '@/actions/dashboard';
import type {Asset} from '@/modules/media/media.model';
import {mediaUrl} from '@/modules/content/content.validation';
import {MEDIA_PAGE_SIZE} from '@/lib/pagination';
export type LibraryProps={files?:Asset[];onFiles?:(items:Asset[])=>void};
type Props=LibraryProps & {
 onSelect?:(file:Asset)=>void;
 kind?:Asset['kind'];
 searchTarget?:{name:string};
 initialQuery?:string;
 initialPage?:number;
 initialTotal?:number;
 manageUrl?:boolean;
 onCountDelta?:(delta:number)=>void;
};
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
function MediaSkeleton(){
 return <div role="status" aria-label="Loading media" className="media-skeleton-grid">
  {Array.from({length:6},(_,i)=><div key={i} className="media-skeleton-card studio-skeleton"><span/><span/><span/></div>)}
 </div>;
}
export function MediaLibrary({files=[] as Asset[],onFiles,onSelect,kind,searchTarget,initialQuery='',initialPage=0,initialTotal,manageUrl=false,onCountDelta}:Props){
 const input=useRef<HTMLInputElement>(null);
 const startingQuery=initialQuery||searchTarget?.name||'';
 const startingPage=Math.max(0,initialPage);
 const [items,setItems]=useState<Asset[]>(files);
 const [total,setTotal]=useState(initialTotal??files.length);
 const [page,setPage]=useState(startingPage);
 const [query,setQuery]=useState(startingQuery);
 const [debounced,setDebounced]=useState(startingQuery);
 const [loading,setLoading]=useState(false);
 const [uploading,setUploading]=useState(false);
 const [rowBusy,setRowBusy]=useState<string|null>(null);
 const [retry,retryNow]=useState(0);
 const [error,setError]=useState('');
 const [loadError,setLoadError]=useState('');
 const [edit,setEdit]=useState<Asset|null>(null);
 const [remove,setRemove]=useState<Asset|null>(null);
 const requestSeq=useRef(0);
 const hasInitial=initialTotal!==undefined||files.length>0;
 const loadedKey=useRef(hasInitial?`${startingPage}|${startingQuery}|${kind??''}`:'');
 const pendingSearch=query!==debounced;
 const busy=uploading||rowBusy!==null;

 function publish(next:Asset[],nextTotal:number){
  setItems(next);
  onFiles?.(next);
  setTotal(nextTotal);
 }

 useEffect(()=>{
  if(query===debounced)return;
  const timer=setTimeout(()=>{setDebounced(query);setPage(0)},240);
  return()=>clearTimeout(timer);
 },[query,debounced]);

 useEffect(()=>{
  if(!manageUrl)return;
  const url=new URL(window.location.href);
  if(page>0)url.searchParams.set('page',String(page+1));else url.searchParams.delete('page');
  if(debounced.trim())url.searchParams.set('file',debounced.trim());else url.searchParams.delete('file');
  url.searchParams.delete('saved');
  if(url.href!==window.location.href)window.history.replaceState(window.history.state,'',url.pathname+url.search);
 },[manageUrl,page,debounced]);

 useEffect(()=>{
  const key=`${page}|${debounced}|${kind??''}`;
  if(key===loadedKey.current)return;
  const seq=++requestSeq.current;
  setLoading(true);setLoadError('');
  listMediaPage({page:page+1,query:debounced,kind}).then(async result=>{
   if(seq!==requestSeq.current)return;
   if(result.success){
    const actual=Math.max(0,result.data.page-1);
    loadedKey.current=`${actual}|${debounced}|${kind??''}`;
    publish(result.data.items,result.data.total);
    if(actual!==page)setPage(actual);
   }else{
    setLoadError(result.message);
    toast({title:'Could not load media',description:result.message,tone:'error'});
   }
  }).catch(()=>{
   if(seq!==requestSeq.current)return;
   setLoadError('Could not load media. Check your connection and try again.');
   toast({title:'Could not load media',description:'Check your connection and try again.',tone:'error'});
  }).finally(()=>{if(seq===requestSeq.current)setLoading(false)});
 },[page,debounced,kind,retry]);

 async function upload(file:File){
  if(uploading)return;
  setUploading(true);setError('');
  try{
   const asset=await uploadDirect(file);
   if(debounced.trim()===''&&page===0){
    const next=[asset,...items].slice(0,MEDIA_PAGE_SIZE);
    publish(next,total+1);
   }else{
    setQuery('');setDebounced('');setPage(0);
    setTotal(total+1);
   }
   onCountDelta?.(1);
   toast({title:'File uploaded',description:asset.name,tone:'success'});
   onSelect?.(asset);
  }catch(caught){
   const message=caught instanceof Error?caught.message:'Upload failed. Check your connection and try again.';
   setError(message);toast({title:'Upload failed',description:message,tone:'error'});
  }finally{setUploading(false)}
 }

 async function saveRename(file:Asset){
  if(rowBusy||!edit?.name.trim())return;
  setRowBusy(file._id);setError('');
  try{
   const result=await renameFile(file._id,edit.name.trim());
   if(!result.success){setError(result.message);toast({title:'Could not rename file',description:result.message,tone:'error'});return}
   const next=items.map(item=>item._id===file._id?result.data:item);
   setItems(next);onFiles?.(next);setEdit(null);
   toast({title:'File renamed',description:result.data.name,tone:'success'});
  }catch{
   setError('Could not rename the file. Try again.');
  }finally{setRowBusy(null)}
 }

 async function confirmRemove(){
  if(!remove||rowBusy)return;
  const target=remove;
  setRowBusy(target._id);setError('');
  try{
   const result=await deleteFile(target._id);
   if(!result.success){setError(result.message);return}
   onCountDelta?.(-1);
   setRemove(null);
   loadedKey.current='';
   retryNow(value=>value+1);
   toast({title:'Deleted successfully',description:`“${target.name}” was permanently deleted.`,tone:'success'});
  }catch{
   setError('Could not delete the file. Try again.');
  }finally{setRowBusy(null)}
 }

 const counts=`${page*MEDIA_PAGE_SIZE+1}–${page*MEDIA_PAGE_SIZE+items.length} of ${total}`;
 return <div className="space-y-5">
 <div className="flex flex-wrap items-center gap-3"><div className="relative flex-1 min-w-36"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input aria-label="Search files" aria-busy={pendingSearch||loading||undefined} className="bg-white pl-9 pr-9" placeholder="Search files" value={query} onChange={e=>setQuery(e.target.value)}/>{pendingSearch||loading?<span role="status" aria-label="Loading media" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"><Spinner size={15}/></span>:null}</div>
 <input hidden type="file" ref={input} aria-label="Upload file" accept={kind==='video'?'video/mp4,video/webm':kind==='image'?'image/png,image/jpeg,image/webp':'image/png,image/jpeg,image/webp,video/mp4,video/webm'} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)upload(file)}}/>
 <Button type="button" disabled={busy} aria-busy={uploading||undefined} onClick={()=>input.current?.click()}>{uploading?<><Spinner size={15}/>Uploading…</>:<><CloudUpload/>Upload</>}</Button></div>
 <p className="text-xs text-muted-foreground">{kind!=='video'&&'JPEG, PNG or WebP up to 8 MB. '}{kind!=='image'&&'MP4 or WebM up to 25 MB.'}</p>
 {error&&!remove&&<p role="alert" className="text-destructive">{error}</p>}
 {loading?<MediaSkeleton/>:<>
  {!items.length&&<div className="rounded-xl border border-dashed bg-white p-10 text-center text-muted-foreground">{query.trim()?'No matching files.':'No files here yet.'}</div>}
  <div className={`grid gap-4 sm:grid-cols-2 ${onSelect?'':'xl:grid-cols-3 2xl:grid-cols-4'}`}>
  {items.map(file=>{const src=mediaUrl(file._id);return <Card key={file._id} className="gap-3 p-3 min-w-0" aria-busy={rowBusy===file._id||undefined}>
  <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-muted">{file.kind==='image'?<img src={src} loading="lazy" decoding="async" alt={file.name} className="size-full object-contain"/>:<video src={src} controls preload="none" className="size-full"/>}</div>
  {edit?._id===file._id?<div className="flex"><Input aria-label="File name" value={edit.name} maxLength={140} onChange={e=>setEdit({...edit,name:e.target.value})}/><Button type="button" variant="ghost" size="icon" aria-label="Save file name" disabled={busy||!edit.name.trim()} onClick={()=>saveRename(file)}>{rowBusy===file._id?<Spinner size={15}/>:<Check/>}</Button><Button type="button" variant="ghost" size="icon" aria-label="Cancel rename" disabled={rowBusy===file._id} onClick={()=>setEdit(null)}><X/></Button></div>:<div><p className="truncate font-medium" title={file.name}>{file.name}</p><p className="text-xs text-muted-foreground mt-1">{file.format.toUpperCase()} · {Math.ceil(file.bytes/1024).toLocaleString('en-US')} KB</p></div>}
  {onSelect?<Button type="button" disabled={busy} variant="outline" onClick={()=>onSelect(file)}>Use {file.kind}</Button>:<div className="flex items-center gap-1 border-t pt-2"><Button asChild variant="ghost" size="sm" className="mr-auto"><a target="_blank" rel="noreferrer" href={src}>View <ExternalLink/></a></Button><Button size="icon" variant="ghost" aria-label="Rename file" disabled={busy} onClick={()=>setEdit(file)}><Pencil/></Button><Button size="icon" variant="ghost" aria-label="Delete file" disabled={busy} onClick={()=>{setError('');setRemove(file)}}><Trash2/></Button></div>}
  </Card>})}
  </div>
 </>}
 {loadError&&!loading&&<p role="alert" className="flex flex-wrap items-center gap-2 text-destructive">{loadError}<Button type="button" size="sm" variant="outline" onClick={()=>retryNow(value=>value+1)}>Try again</Button></p>}
 {total>0&&<div className="studio-pager"><span>{counts}</span><div className="studio-pager-buttons">
  <Button type="button" variant="outline" size="icon-sm" aria-label="Previous page" disabled={loading||page===0} onClick={()=>{setError('');setPage(Math.max(0,page-1))}}><ChevronLeft/></Button>
  <Button type="button" variant="outline" size="icon-sm" aria-label="Next page" disabled={loading||(page+1)*MEDIA_PAGE_SIZE>=total} onClick={()=>{setError('');setPage(page+1)}}><ChevronRight/></Button>
 </div></div>}
 {remove&&<ConfirmDialog kind="delete" title="Delete file?" confirmLabel="Delete permanently" busyLabel="Deleting…"
   description={`“${remove.name}” will be permanently deleted from Cloudinary. This can’t be undone.`}
   error={error} busy={rowBusy===remove._id} onCancel={()=>{if(rowBusy)return;setRemove(null);setError('')}}
   onConfirm={confirmRemove}/>}
 </div>;
}
