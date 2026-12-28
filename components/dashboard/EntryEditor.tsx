"use client";
import {lazy,Suspense,useRef,useState,useEffect} from 'react';
import {ArrowLeft,ImagePlus,Video,X,Plus,Send} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogDescription,DialogTitle} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Textarea} from '@/components/ui/textarea';
import {saveEntry} from '@/actions/dashboard';
import {ConfirmDialog} from '@/components/ui/confirm-dialog';
import {mediaUrl,type Entry,type Kind,type PostInput,type ProjectInput} from '@/modules/content/content.validation';
import {cleanVideoInput,normalizeVideoFields} from '@/components/blog/video';
import type {AuthorProfile} from '@/components/blog/PostArticle';
import type {LibraryProps} from './MediaLibrary';
import {PanelSkeleton} from '@/components/Loading';
import {Spinner} from '@/components/ui/spinner';
const MediaLibrary=lazy(()=>import('./MediaLibrary').then(m=>({default:m.MediaLibrary})));
const PostWriter=lazy(()=>import('./PostWriter'));

type Props=LibraryProps & {entry?:Entry;kind:Kind;onSaved:(entry:Entry)=>void;onClose:()=>void;initialMode?:'live'|'preview';profile?:AuthorProfile|null};
const emptyPost:PostInput={title:'',published:false,cover:'',alt:'',body:'',video:'',youtubeVideo:'',linkedinVideo:'',publishedAt:''};
const emptyProject:ProjectInput={title:'',published:false,cover:'',alt:'',category:'fullstack',links:[],stack:'',description:''};
function initialValue(kind:Kind,entry?:Entry):PostInput|ProjectInput{
 if(!entry)return {...(kind==='post'?emptyPost:emptyProject)};
 if(kind==='post'&&'body' in entry)return {...entry,...normalizeVideoFields(entry)};
 return entry;
}
function ProjectFields({value,change}:{value:ProjectInput,change:(p:ProjectInput)=>void}){
 const links=value.links;
 return <div className="space-y-4"><Label htmlFor="description">Description</Label><Textarea required id="description" rows={5} maxLength={1400} value={value.description} onChange={e=>change({...value,description:e.target.value})}/>
 <div className="grid sm:grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="category">Category</Label><select className="w-full rounded-md border h-9 px-2" id="category" value={value.category} onChange={e=>change({...value,category:e.target.value as ProjectInput['category']})}><option value="fullstack">Full-stack</option><option value="devops">DevOps & systems</option><option value="ai">AI & campus</option></select></div><div className="space-y-2"><Label htmlFor="stack">Tech stack</Label><Input id="stack" value={value.stack} maxLength={100} placeholder="Next.js · MongoDB" onChange={e=>change({...value,stack:e.target.value})}/></div></div>
 <p className="font-medium">Project links</p>
 {links.map((link,i)=><div className="flex flex-wrap items-center gap-2" key={i}><Input className="w-28" aria-label={`Link ${i+1} label`} maxLength={50} required placeholder="Source code" value={link.label} onChange={e=>change({...value,links:links.map((l,n)=>n===i?{...l,label:e.target.value}:l)})}/><Input className="min-w-28 flex-1" type="url" required aria-label={`Link ${i+1} URL`} placeholder="https://…" value={link.url} onChange={e=>change({...value,links:links.map((l,n)=>n===i?{...l,url:e.target.value}:l)})}/><Button type="button" variant="ghost" size="icon" aria-label="Remove link" onClick={()=>change({...value,links:links.filter((_,n)=>n!==i)})}><X/></Button></div>)}
 <Button type="button" variant="outline" disabled={links.length>=8} onClick={()=>change({...value,links:[...links,{label:'',url:''}]})}><Plus/>Add link</Button></div>
}
export function EntryEditor({kind,entry,onSaved,onClose,initialMode='live',profile=null,...library}:Props){
 const [baseline,setBaseline]=useState<PostInput|ProjectInput>(()=>initialValue(kind,entry));
 const [value,set]=useState<PostInput|ProjectInput>(baseline);
 const [current,setCurrent]=useState<Entry|undefined>(entry);
 const [error,setError]=useState('');const [busy,lock]=useState(false);
 const [leave,setLeave]=useState(false);
 const [picker,pick]=useState<'cover'|'inline'|'video'|null>(null);
 const insertImage=useRef<((src:string,name:string)=>void)|null>(null);
 const dirty=baseline!==value;
 useEffect(()=>{if(!dirty)return;function warn(event:BeforeUnloadEvent){event.preventDefault();event.returnValue=true}window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[dirty]);
 async function submit(published:boolean){
 if('body' in value&&value.body.length>100000){setError('Shorten your post to 100,000 characters before saving.');return}
 lock(true);setError('');
 try{
  const result=await saveEntry(kind,{...value,published});
  if(!result.success){setError(result.message);return}
  const savedValue=initialValue(kind,result.data);
  set(savedValue);setBaseline(savedValue);setCurrent(result.data);
  onSaved(result.data);
 }catch{setError('Unable to save. Your changes are still here.')}finally{lock(false)}
 }
 const media=<>
 <div className="space-y-3"><p className="font-medium">Cover image</p>{value.cover&&<><img className="rounded-md w-full max-h-40 object-contain bg-muted" src={value.cover} alt={value.alt}/><Input aria-label="Cover description" placeholder="Describe this image" value={value.alt} maxLength={240} onChange={e=>set({...value,alt:e.target.value})}/></>}
 <div className="flex gap-2"><Button type="button" variant="outline" className="flex-1" onClick={()=>pick('cover')}><ImagePlus/>{value.cover?'Change':'Choose image'}</Button>{value.cover&&<Button type="button" variant="ghost" size="icon" aria-label="Remove cover" onClick={()=>set({...value,cover:'',alt:''})}><X/></Button>}</div></div>
 {'body' in value&&<div className="space-y-3">
  <div><p className="font-medium">Videos</p><p className="text-xs text-muted-foreground">Shown beside the post. Paste a video link or full embed iframe; YouTube appears first and LinkedIn below.</p></div>
  <div className="space-y-2"><Label htmlFor="youtubeVideo">YouTube video</Label><div className="flex gap-1"><Input id="youtubeVideo" type="url" value={value.youtubeVideo} placeholder="https://youtu.be/…" onChange={e=>set({...value,youtubeVideo:cleanVideoInput(e.target.value)})}/>{value.youtubeVideo&&<Button type="button" size="icon" variant="ghost" aria-label="Remove YouTube video" onClick={()=>set({...value,youtubeVideo:''})}><X/></Button>}</div></div>
  <div className="space-y-2"><Label htmlFor="linkedinVideo">LinkedIn video</Label><div className="flex gap-1"><Input id="linkedinVideo" type="url" value={value.linkedinVideo} placeholder="Paste LinkedIn post link, embed URL or iframe" onChange={e=>set({...value,linkedinVideo:cleanVideoInput(e.target.value)})}/>{value.linkedinVideo&&<Button type="button" size="icon" variant="ghost" aria-label="Remove LinkedIn video" onClick={()=>set({...value,linkedinVideo:''})}><X/></Button>}</div></div>
  <div className="space-y-2"><Label htmlFor="video">Uploaded video</Label>
   {value.video.startsWith('/api/media/')?<video controls preload="metadata" className="max-h-40" src={value.video}/>:<Input id="video" type="url" value={value.video} placeholder="Upload a file or paste an MP4/WebM URL" onChange={e=>set({...value,video:e.target.value})}/>}
   <div className="flex gap-1"><Button type="button" variant="outline" className="flex-1" onClick={()=>pick('video')}><Video/>Choose video</Button>{value.video&&<Button type="button" size="icon" variant="ghost" aria-label="Remove uploaded video" onClick={()=>set({...value,video:''})}><X/></Button>}</div>
  </div>
 </div>}
 </>;
 return <>
 <form onSubmit={e=>{e.preventDefault();submit((e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='publish')}}>
 <fieldset disabled={busy} aria-busy={busy||undefined} className="min-w-0 space-y-6"><div className="flex flex-wrap justify-between items-center gap-4"><div className="flex gap-3 items-center"><Button type="button" variant="outline" size="icon" aria-label="Back to list" onClick={()=>{if(dirty)setLeave(true);else onClose()}}><ArrowLeft/></Button><h1 className="font-semibold text-2xl tracking-tight">{current?'Edit':'New'} {kind}</h1></div>
 <div className="flex gap-2"><Button variant="outline" type="submit" value="draft">{current?.published?'Move to drafts':'Save draft'}</Button><Button type="submit" value="publish" aria-busy={busy||undefined}>{busy?<Spinner size={15}/>:<Send/>}{busy?'Saving…':current?.published?'Save changes':'Publish'}</Button></div></div>
 {error&&<p role="alert" className="text-destructive">{error}</p>}
 {'body' in value?<Suspense fallback={<PanelSkeleton panel="editor"/>}>
   <PostWriter post={value} change={set} busy={busy} media={media} initialMode={initialMode} profile={profile} chooseImage={insert=>{insertImage.current=insert;pick('inline')}}/>
 </Suspense>:<div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px] items-start">
 <div className="bg-white border rounded-xl p-4 sm:p-6 min-w-0 space-y-5"><div className="space-y-2"><Label htmlFor="title">Title</Label><Input required id="title" className="h-12 md:text-xl font-semibold" value={value.title} maxLength={180} placeholder="Project name" onChange={e=>set({...value,title:e.target.value})}/></div>
 <ProjectFields value={value} change={set}/></div>
 <aside className="space-y-5 bg-white border rounded-xl p-5 min-w-0">{media}<p className="pt-4 border-t text-muted-foreground text-xs leading-relaxed">Published projects appear under Selected GitHub Repositories. Drafts are private.</p></aside>
 </div>}
 </fieldset>
 <Dialog open={picker!==null} onOpenChange={open=>!open&&pick(null)}><DialogContent className="sm:max-w-2xl"><DialogHeader><DialogTitle>Media library</DialogTitle><DialogDescription>Select an existing file or upload one.</DialogDescription></DialogHeader>
 <Suspense fallback={<PanelSkeleton panel="media"/>}><MediaLibrary {...library} kind={picker==='video'?'video':'image'} onSelect={file=>{
 const src=mediaUrl(file._id);if(picker==='cover')set({...value,cover:src,alt:''});else if('body' in value){if(picker==='video')set({...value,video:src});else insertImage.current?.(src,file.name)}
 pick(null);
 }}/></Suspense></DialogContent></Dialog></form>
 {leave&&<ConfirmDialog kind="discard" title="Discard unsaved changes?" description={`Your unsaved changes to this ${kind} will be lost.`}
  cancelLabel="Keep editing" confirmLabel="Discard changes" onCancel={()=>setLeave(false)} onConfirm={()=>{setLeave(false);onClose();}}/>}
 </>
}
