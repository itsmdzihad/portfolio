"use client";
import type {Site,SiteIndex} from '@/modules/site/types';
import {lazy,Suspense,useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {PanelSkeleton} from '@/components/Loading';
import Link from 'next/link';
import {signOut} from 'next-auth/react';
import {ArrowUpRight,ChevronRight,FileText,FolderGit2,Globe2,Images,LayoutDashboard,LogOut,Menu,Pencil,Plus,Search,Trash2,Video,ChevronLeft,ExternalLink,Check,PenLine} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Badge} from '@/components/ui/badge';
import {Card} from '@/components/ui/card';
import {Separator} from '@/components/ui/separator';
import {Tabs,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogHeader,DialogFooter} from '@/components/ui/dialog';
import {ConfirmDialog} from '@/components/ui/confirm-dialog';
import {Sheet,SheetContent,SheetTitle,SheetTrigger} from '@/components/ui/sheet';
import {Table,TableBody,TableHead,TableHeader,TableCell,TableRow} from '@/components/ui/table';
import {deleteEntry} from '@/actions/dashboard';
import type {Entry,Kind,Project} from '@/modules/content/content.validation';
import type {WorkspacePost} from '@/modules/content/post-queries';
import type {Asset} from '@/modules/media/media.model';
import {grouped} from '@/modules/site/categories';
import {cn} from '@/lib/utils';
import {StudioHome} from './StudioHome';
import {WorkspaceSearch} from './WorkspaceSearch';
import {dateLabel,visibleEntries} from './desk';
const PortfolioEditor=lazy(()=>import('./PortfolioEditor').then(m=>({default:m.PortfolioEditor})));
const EntryEditor=lazy(()=>import('./EntryEditor').then(m=>({default:m.EntryEditor})));
const MediaLibrary=lazy(()=>import('./MediaLibrary').then(m=>({default:m.MediaLibrary})));
export type DashboardSection='overview'|'portfolio'|'post'|'project'|'media';
export const dashboardPaths:Record<DashboardSection,string>={
 overview:'/dashboard',
 portfolio:'/dashboard/portfolio',
 post:'/dashboard/posts',
 project:'/dashboard/projects',
 media:'/dashboard/media',
};
type ListItem=WorkspacePost|Project;
const editorPath=(kind:Kind,entry?:ListItem)=>`${dashboardPaths[kind]}/${entry?encodeURIComponent(entry._id):'new'}`;
const navigation=[['overview','Overview',LayoutDashboard],['portfolio','Portfolio',Globe2],['post','Posts',FileText],['project','Projects',FolderGit2],['media','Media library',Images]] as const;
type Section=DashboardSection;
type Props={initialPosts:WorkspacePost[],initialProjects:Project[],initialFiles:Asset[],initialSite?:Site|SiteIndex,initialSection?:DashboardSection,initialPortfolioSection?:string,initialEditor?:{kind:Kind,entry?:Entry},initialFilter?:string,initialMediaFile?:string,initialNotice?:string};
export function DashboardRoute(props:Props){
 const router=useRouter();
 return <Dashboard {...props} navigate={href=>router.push(href)}/>;
}
export default function Dashboard({initialPosts,initialProjects,initialFiles,initialSite,initialSection:section='overview',initialPortfolioSection,initialEditor:editor,initialFilter='all',initialMediaFile='',initialNotice='',navigate=href=>window.location.assign(href)}:Props & {navigate?:(href:string)=>void}){
 const [portfolioDirty,setPortfolioDirty]=useState(false);
 const [site,setSite]=useState(initialSite);
 const [portfolioSection,setPortfolioSection]=useState<string|undefined>(initialPortfolioSection);
 const [mediaSearch]=useState({name:initialMediaFile});
 const [posts,setPosts]=useState(initialPosts),[projects,setProjects]=useState(initialProjects),[files,onFiles]=useState(initialFiles);
 const [menu,setMenu]=useState(false);const [portfolioOpen,setPortfolioOpen]=useState(section==='portfolio');
 const families=site?grouped<SiteIndex['groups'][number]>(site.groups):[];
 const activePortfolio=portfolioSection??site?.groups[0]?.id;
 const category=section==='portfolio'?families.find(([,groups])=>groups.some(g=>g.id===activePortfolio))?.[0]:undefined;
 const [openCategories,setOpenCategories]=useState<Set<string>>(()=>new Set(category?[category]:[]));
 useEffect(()=>{
  if(!category)return;
  setPortfolioOpen(true);
  setOpenCategories(prev=>prev.has(category)?prev:new Set(prev).add(category));
 },[category,activePortfolio]);
 const [query,search]=useState(''),[filter,setFilter]=useState(initialFilter),[page,go]=useState(0);
 const [pending,remove]=useState<ListItem|null>(null);const [busy,lock]=useState(false);
 const [confirmation,setConfirmation]=useState<{kind:'discard'|'signout',title:string,description:string,confirmLabel:string,action:()=>void}|null>(null);
 const [notice,notify]=useState(initialNotice);const [error,setError]=useState('');
 useEffect(()=>{
  if(section!=='portfolio')return;
  function syncPath(){
   const match=window.location.pathname.match(/^\/dashboard\/portfolio(?:\/([^/]+))?$/);
   if(!match)return;
   setPortfolioSection(match[1]?decodeURIComponent(match[1]):undefined);
  }
  window.addEventListener('popstate',syncPath);
  return()=>window.removeEventListener('popstate',syncPath);
 },[section]);
 const kind=section==='project'?'project':'post';
 const items:ListItem[]=kind==='post'?posts:projects;
 const matches=visibleEntries(items,query,filter);const current=Math.min(page,Math.max(0,Math.ceil(matches.length/8)-1));
 const overview=section==='overview';const data=matches.slice(current*8,current*8+8);
 const title=navigation.find(([value])=>section===value)![1];
 const counts={post:posts.length,project:projects.length,media:files.length};
 function askLeave(target:'editor'|'portfolio',action:()=>void){
  setConfirmation({
   kind:'discard',
   title:target==='editor'?'Leave the editor?':'Leave portfolio?',
   description:target==='editor'?'Your unsaved changes will be lost.':'Your unsaved portfolio changes will be lost.',
   confirmLabel:target==='editor'?'Leave editor':'Leave portfolio',
   action,
  });
 }
 function navClick(event:React.MouseEvent,next:Section){
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const proceed=()=>{
   setMenu(false);
   if(section===next&&!editor){notify('');setError('');setFilter('all');search('');go(0);}
   navigate(dashboardPaths[next]);
  };
  if(editor){event.preventDefault();askLeave('editor',proceed);return;}
  if(section==='portfolio'&&next!=='portfolio'&&portfolioDirty){event.preventDefault();askLeave('portfolio',proceed);return;}
  setMenu(false);
  if(section===next&&!editor){notify('');setError('');setFilter('all');search('');go(0);}
 }
 function openPortfolio(event:React.MouseEvent,id?:string){
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  jump(id);
 }
 function enterEditor(href:string){
  // Back must cross a document boundary to trigger the editor's beforeunload guard.
  // An outgoing editor already confirmed this navigation, so skip its second prompt.
  if(editor||portfolioDirty){
   window.addEventListener('beforeunload',event=>event.stopImmediatePropagation(),{capture:true,once:true});
  }
  window.location.assign(href);
 }
 function jump(id?:string){
  const href=id?`/dashboard/portfolio/${encodeURIComponent(id)}`:'/dashboard/portfolio';
  const proceed=()=>{
   setMenu(false);
   if(section!=='portfolio'){enterEditor(href);return;}
   // Update the URL without unmounting a dirty portfolio form.
   setPortfolioSection(id);
   if(window.location.pathname!==href)window.history.pushState(null,'',href);
  };
  if(editor){askLeave('editor',proceed);return;}
  proceed();
 }
 function open(next:Section,status='all',file=''){
  const params=new URLSearchParams();
  if(next==='post'||next==='project'){if(status!=='all')params.set('status',status)}
  if(next==='media'){if(file)params.set('file',file)}
  const query=params.size?`?${params}`:'';
  const proceed=()=>{
   if(section===next&&!editor){search('');setFilter(status);go(0);}
   navigate(dashboardPaths[next]+query);
  };
  if(editor){askLeave('editor',proceed);return true;}
  if(section==='portfolio'&&next!=='portfolio'&&portfolioDirty){askLeave('portfolio',proceed);return true;}
  proceed();
  return true;
 }
 function start(kind:Kind,entry?:ListItem){
  const href=editorPath(kind,entry);
  const proceed=()=>{setMenu(false);enterEditor(href);};
  if(editor){askLeave('editor',proceed);return;}
  if(section==='portfolio'&&portfolioDirty){askLeave('portfolio',proceed);return;}
  proceed();
 }
 function signOutNow(){void signOut({callbackUrl:'/dashboard'})}
 function requestSignOut(){
  if(!portfolioDirty){signOutNow();return;}
  setConfirmation({kind:'signout',title:'Sign out?',description:'You have unsaved portfolio changes. Signing out will discard them.',confirmLabel:'Sign out',action:signOutNow});
 }
 const studio={posts,projects,files,site,start,jump,browse:open};
 function saved(item:Entry){
  const next:Section='body' in item?'post':'project';
  navigate(dashboardPaths[next]+`?saved=${item.published?'published':'draft'}`);
 }
 async function confirmDelete(){if(!pending)return;lock(true);try{
 const result=await deleteEntry(kind,{_id:pending._id,version:pending.version});
 if(!result.success){setError(result.message);return}
 if(kind==='post')setPosts(posts.filter(p=>p._id!==pending._id));else setProjects(projects.filter(p=>p._id!==pending._id));remove(null);notify('Deleted successfully.');
 }catch{setError('Could not delete. Please try again.')}finally{lock(false)}}
 const side=<div className="flex flex-col h-full px-4 py-5"><div className="flex items-center gap-3 px-2"><span className="grid bg-primary text-primary-foreground size-9 place-items-center rounded-lg text-xl font-bold tracking-tighter">Z.</span><div><p className="font-semibold tracking-tight text-base">Portfolio Studio</p><p className="text-xs text-muted-foreground">Md Zihad</p></div></div>
 <p className="text-muted-foreground text-[11px] uppercase tracking-wider font-medium px-3 mt-10 mb-2">Workspace</p>
 <nav className="flex flex-col gap-1">{navigation.filter(([value])=>value!=='portfolio'||site).map(([value,label,Icon])=><div key={value}>
 {value==='post'&&<p className="studio-kicker mt-5">Content</p>}
 {value==='portfolio'?<Button asChild variant="ghost" aria-current={!editor&&section==='portfolio'?'page':undefined} className="h-10 w-full justify-start gap-3 text-muted-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground"><a href={dashboardPaths[value]} onClick={event=>openPortfolio(event)}><Icon/>{label}
 {portfolioDirty&&<span className="ml-auto rounded-full size-2 bg-primary" title="Unsaved changes" aria-label="Unsaved changes"/>}</a></Button>:<Button asChild variant="ghost" aria-current={value===section?'page':undefined} className="h-10 w-full justify-start gap-3 text-muted-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground"><Link href={dashboardPaths[value]} onClick={event=>navClick(event,value)}><Icon/>{label}
 {value!=='overview'&&<span className="ml-auto text-xs tabular-nums">{counts[value]}</span>}</Link></Button>}
 {value==='portfolio'&&site&&<details className="studio-subnav" open={portfolioOpen} onToggle={event=>setPortfolioOpen(event.currentTarget.open)}><summary>Portfolio sections</summary>
  {families.map(([name,items])=><details className="studio-subnav-group" key={name} open={openCategories.has(name)} onToggle={event=>{const isOpen=event.currentTarget.open;setOpenCategories(previous=>{const next=new Set(previous);if(isOpen)next.add(name);else next.delete(name);return next})}}><summary className="studio-subnav-category">{name}</summary>
   {items.map(g=><a key={g.id} href={`/dashboard/portfolio/${g.id}`} onClick={event=>openPortfolio(event,g.id)} aria-current={section==='portfolio'&&activePortfolio===g.id?'page':undefined} className={cn('studio-subnav-link',section==='portfolio'&&activePortfolio===g.id&&'is-active')}><span className="truncate">{g.label}</span>{g.hidden&&<span className="ml-auto shrink-0 text-[10px] opacity-70">Hidden</span>}</a>)}
  </details>)}
 </details>}
 </div>)}</nav>
 <Separator className="my-5"/><Button asChild variant="ghost" className="justify-start gap-3 text-muted-foreground"><a target="_blank" href="/" rel="noreferrer"><Globe2/>View portfolio<ArrowUpRight className="ml-auto"/></a></Button><Button asChild variant="ghost" className="justify-start gap-3 text-muted-foreground"><a href="/blog" target="_blank" rel="noreferrer"><FileText/>View blog<ArrowUpRight className="ml-auto"/></a></Button>
 <div className="mt-auto pt-8"><Separator/><div className="pt-5 flex items-center gap-2"><img alt="" className="rounded-full size-9 bg-slate-100 object-cover" src="/assets/avatar-hero.png"/><div className="flex-1"><p className="font-medium">Md Zihad</p><p className="text-xs text-muted-foreground">Owner</p></div><Button aria-label="Sign out" title="Sign out" variant="ghost" size="icon" onClick={requestSignOut}><LogOut/></Button></div></div></div>;
 return <div className="lg:grid lg:grid-cols-[235px_minmax(0,1fr)] min-h-dvh"><aside className="hidden lg:block border-r bg-card h-dvh sticky top-0 overflow-auto">{side}</aside>
 <div className="min-w-0"><header className="flex items-center gap-3 bg-card border-b px-4 sm:px-8 h-16 text-sm"><Sheet open={menu} onOpenChange={setMenu}><SheetTrigger asChild><Button className="lg:hidden" size="icon" variant="ghost" aria-label="Open navigation"><Menu/></Button></SheetTrigger><SheetContent side="left" aria-describedby={undefined} className="max-w-72"><SheetTitle className="sr-only">Navigation</SheetTitle>{side}</SheetContent></Sheet><span className="hidden sm:inline text-muted-foreground">Dashboard</span><ChevronRight className="hidden sm:block size-3 text-muted-foreground"/>{editor?`${editor.entry?'Edit':'New'} ${editor.kind}`:section==='portfolio'&&site?.groups.find(g=>g.id===activePortfolio)?.label||title}
 <WorkspaceSearch {...studio}/></header>
 <main className="mx-auto max-w-6xl px-4 sm:px-8 py-7 sm:py-10 space-y-6">
 {section==='portfolio'?initialSite&&'version' in initialSite&&<Suspense fallback={<PanelSkeleton panel="portfolio"/>}>
  <PortfolioEditor initialSite={initialSite} files={files} section={portfolioSection} onSectionChange={jump} onSaved={setSite} onDirty={setPortfolioDirty}/>
 </Suspense>:editor?<Suspense fallback={<PanelSkeleton panel="editor"/>}>
  <EntryEditor key={editor.entry?._id??editor.kind} {...editor} files={files} onFiles={onFiles} onSaved={saved} onClose={()=>navigate(dashboardPaths[editor.kind])}/>
 </Suspense>:overview?<StudioHome {...studio}/>:<>
 <div className="flex flex-wrap justify-between items-center gap-4"><div><h1 className="font-semibold text-3xl tracking-tight">{title}</h1><p className="text-muted-foreground mt-1">{overview?'Your portfolio and publishing activity.':section==='media'?'Upload and reuse your images and videos.':section==='post'?'Write and manage your blog.':'Manage the project directory on your portfolio.'}</p></div>{section!=='media'&&<Button onClick={()=>start(kind)}><Plus/>New {kind}</Button>}</div>
 {notice&&<p role="status" className="flex gap-2 items-center text-emerald-800"><Check size={16}/>{notice}</p>}
 {section==='media'?<Suspense fallback={<PanelSkeleton panel="media"/>}><MediaLibrary files={files} onFiles={onFiles} searchTarget={mediaSearch}/></Suspense>:<>
 <Card className="gap-0 py-0 overflow-hidden">
 {overview?<div className="px-5 py-4 flex justify-between items-center"><h2 className="font-semibold text-base">Recent posts</h2><Button size="sm" variant="ghost" onClick={()=>open('post')}>View all<ChevronRight/></Button></div>:<div className="flex flex-wrap justify-between gap-4 p-4 items-center"><Tabs value={filter} onValueChange={value=>{setFilter(value);go(0)}}><TabsList>{['All','Published','Drafts'].map(label=><TabsTrigger key={label} value={label.toLowerCase()}>{label}</TabsTrigger>)}</TabsList></Tabs><div className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input type="search" className="pl-9" aria-label={`Search ${kind}s`} placeholder={`Search ${kind}s`} value={query} onChange={e=>{search(e.target.value);go(0)}}/></div></div>}
 {!data.length?<div className="text-center py-12 px-4 border-t"><p className="font-medium">{items.length?'No matching results':`No ${kind}s yet`}</p><Button variant="link" onClick={()=>items.length?open(section):start(kind)}>{items.length?'Clear filters':`Create your first ${kind}`}</Button></div>:<Table className="table-fixed"><TableHeader><TableRow><TableHead>Title</TableHead><TableHead className="hidden md:table-cell w-32">Status</TableHead><TableHead className="hidden sm:table-cell w-36">Updated</TableHead><TableHead className="w-32 sm:w-36 text-right">Actions</TableHead></TableRow></TableHeader>
 <TableBody>{data.map(item=>{
 const preview='video' in item?`/blog/${item._id}`:`/#project-${item._id}`;
 const Icon='video' in item?(item.video?Video:FileText):FolderGit2;
 return <TableRow key={item._id}><TableCell><button className="flex w-full items-center gap-3 text-left" onClick={()=>start(kind,item)}>
 {item.cover?<img src={item.cover} loading="lazy" decoding="async" className="rounded-md size-10 object-cover hidden sm:block" alt=""/>:<span className="hidden sm:grid bg-muted rounded-md size-10 place-items-center text-muted-foreground shrink-0"><Icon size={18}/></span>}
 <div className="min-w-0"><p className="font-medium truncate">{item.title}</p><p className="mt-0.5 truncate text-xs text-muted-foreground"><span className="md:hidden">{item.published?'Published':'Draft'} · </span>{'stack'in item?item.stack:item.video?'Video':'Article'}</p></div></button></TableCell>
 <TableCell className="hidden md:table-cell"><Badge variant="secondary" className={item.published?'bg-emerald-50 text-emerald-800':'bg-amber-50 text-amber-900'}>{item.published?'Published':'Draft'}</Badge></TableCell><TableCell className="hidden sm:table-cell text-muted-foreground">{dateLabel(item.updatedAt)}</TableCell>
 <TableCell><div className="flex justify-end">{item.published&&<Button asChild size="icon-sm" variant="ghost"><a target="_blank" rel="noreferrer" href={preview} title="View" aria-label={'View '+item.title}><ArrowUpRight/></a></Button>}<Button variant="ghost" size="icon-sm" title="Edit" aria-label={'Edit '+item.title} onClick={()=>start(kind,item)}><Pencil/></Button><Button size="icon-sm" variant="ghost" className="hover:text-destructive" title="Delete" aria-label={'Delete '+item.title} onClick={()=>{setError('');remove(item)}}><Trash2/></Button></div></TableCell></TableRow>})}</TableBody></Table>}
 {!overview&&matches.length>0&&<div className="flex justify-between items-center px-4 py-3 text-xs text-muted-foreground border-t"><span>{current*8+1}–{current*8+data.length} of {matches.length}</span><div className="flex gap-2"><Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={!current} onClick={()=>go(current-1)}><ChevronLeft/></Button><Button variant="outline" size="icon-sm" aria-label="Next page" disabled={(current+1)*8>=matches.length} onClick={()=>go(current+1)}><ChevronRight/></Button></div></div>}</Card>
 </>}
 </>}
 <Dialog open={!!pending} onOpenChange={v=>!v&&!busy&&remove(null)}><DialogContent><DialogHeader><DialogTitle>Delete {kind}?</DialogTitle><DialogDescription className="break-words">“{pending?.title}” will be permanently deleted. Media files stay in the library.</DialogDescription></DialogHeader>{error&&<p role="alert" className="text-destructive">{error}</p>}<DialogFooter><Button disabled={busy} variant="outline" onClick={()=>remove(null)}>Cancel</Button><Button disabled={busy} variant="destructive" onClick={confirmDelete}>Delete permanently</Button></DialogFooter></DialogContent></Dialog>
 {confirmation&&<ConfirmDialog kind={confirmation.kind} title={confirmation.title} description={confirmation.description} confirmLabel={confirmation.confirmLabel}
  onCancel={()=>setConfirmation(null)} onConfirm={()=>{const next=confirmation;setConfirmation(null);next.action();}}/>}</main></div></div>
}
