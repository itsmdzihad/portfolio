"use client";
import type {Site,SiteIndex} from '@/modules/site/types';
import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {PanelSkeleton} from '@/components/Loading';
import Link from 'next/link';
import {signOut} from 'next-auth/react';
import {ArrowUpRight,ChevronRight,FileText,FolderGit2,Globe2,Images,Inbox,LayoutDashboard,LogOut,Menu,Pencil,Plus,Search,Trash2,Video,ChevronLeft,PenLine} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Badge} from '@/components/ui/badge';
import {Card} from '@/components/ui/card';
import {Separator} from '@/components/ui/separator';
import {Tabs,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {ConfirmDialog} from '@/components/ui/confirm-dialog';
import {Sheet,SheetContent,SheetTitle,SheetTrigger} from '@/components/ui/sheet';
import {Table,TableBody,TableHead,TableHeader,TableCell,TableRow} from '@/components/ui/table';
import {Spinner} from '@/components/ui/spinner';
import {toast} from '@/components/ui/toaster';
import {deleteEntry,listPostsPage,listProjectsPage} from '@/actions/dashboard';
import type {Entry,Kind,Project} from '@/modules/content/content.validation';
import type {WorkspacePost} from '@/modules/content/post-queries';
import type {Asset} from '@/modules/media/media.model';
import {WORKSPACE_PAGE_SIZE} from '@/lib/pagination';
import {grouped} from '@/modules/site/categories';
import {PortfolioNav,type SectionStatus} from './PortfolioNav';
import {clearSession} from './portfolio-session';
import {StudioHome} from './StudioHome';
import {WorkspaceSearch} from './WorkspaceSearch';
import {dateLabel} from './desk';
import {postHasVideo} from '@/components/blog/video';
import type {AuthorProfile} from '@/components/blog/PostArticle';
const PortfolioEditor=lazy(()=>import('./PortfolioEditor').then(m=>({default:m.PortfolioEditor})));
const EntryEditor=lazy(()=>import('./EntryEditor').then(m=>({default:m.EntryEditor})));
const MediaLibrary=lazy(()=>import('./MediaLibrary').then(m=>({default:m.MediaLibrary})));
const ContactInbox=lazy(()=>import('./ContactInbox'));
export type DashboardSection='overview'|'portfolio'|'post'|'project'|'media'|'inbox';
export const dashboardPaths:Record<DashboardSection,string>={
 overview:'/dashboard',
 portfolio:'/dashboard/portfolio',
 inbox:'/dashboard/inbox',
 post:'/dashboard/posts',
 project:'/dashboard/projects',
 media:'/dashboard/media',
};
type WorkspaceCounts={posts:number;projects:number;media:number;drafts:number};
type ListItem=WorkspacePost|Project;
const editorPath=(kind:Kind,entry?:ListItem,mode?:'live'|'preview')=>`${dashboardPaths[kind]}/${entry?encodeURIComponent(entry._id):'new'}${kind==='post'&&mode==='preview'?'?mode=preview':''}`;
const navigation=[['overview','Overview',LayoutDashboard],['inbox','Inbox',Inbox],['portfolio','Portfolio',Globe2],['post','Posts',FileText],['project','Projects',FolderGit2],['media','Media library',Images]] as const;
type Section=DashboardSection;
type Props={
 initialPosts:WorkspacePost[];
 initialProjects:Project[];
 initialFiles:Asset[];
 initialSite?:Site|SiteIndex;
 initialSection?:DashboardSection;
 initialPortfolioSection?:string;
 initialEditor?:{kind:Kind;entry?:Entry;initialMode?:'live'|'preview'};
 initialProfile?:AuthorProfile|null;
 initialFilter?:string;
 initialQuery?:string;
 initialMediaFile?:string;
 initialNotice?:string;
 initialPage?:number;
 initialPostsTotal?:number;
 initialProjectsTotal?:number;
 initialMediaTotal?:number;
 initialCounts?:WorkspaceCounts;
 initialUnread?:number;
 initialDraftPosts?:WorkspacePost[];
 initialDraftProjects?:Project[];
};
export function DashboardRoute(props:Props){
 const router=useRouter();
 return <Dashboard {...props} navigate={href=>router.push(href)}/>;
}
function ListSkeleton({label}:{label:string}){
 return <div role="status" aria-label={label} className="studio-list-loading">
  {Array.from({length:5},(_,i)=><div key={i} className="studio-list-loading-row studio-skeleton" aria-hidden="true"><span/><span/><span/><span/><span/></div>)}
 </div>;
}
export default function Dashboard({initialPosts,initialProjects,initialFiles,initialSite,initialSection:section='overview',initialPortfolioSection,initialEditor:editor,initialProfile,initialFilter='all',initialQuery='',initialMediaFile='',initialNotice='',initialPage=0,initialPostsTotal,initialProjectsTotal,initialMediaTotal,initialCounts,initialUnread=0,initialDraftPosts,initialDraftProjects,navigate=href=>window.location.assign(href)}:Props & {navigate?:(href:string)=>void}){
 const [unread,setUnread]=useState(initialUnread);
 const [portfolioDirty,setPortfolioDirty]=useState(false);
 const [portfolioStatus,setPortfolioStatus]=useState<Record<string,SectionStatus>>({});
 const [editorEntry,setEditorEntry]=useState<Entry|undefined>(editor?.entry);
 const [site,setSite]=useState(initialSite);
 const [portfolioSection,setPortfolioSection]=useState<string|undefined>(initialPortfolioSection);
 const [posts,setPosts]=useState(initialPosts);
 const [projects,setProjects]=useState(initialProjects);
 const [postsTotal,setPostsTotal]=useState(initialPostsTotal??initialPosts.length);
 const [projectsTotal,setProjectsTotal]=useState(initialProjectsTotal??initialProjects.length);
 const startingCounts:WorkspaceCounts=initialCounts??{
  posts:initialPostsTotal??initialPosts.length,
  projects:initialProjectsTotal??initialProjects.length,
  media:initialMediaTotal??initialFiles.length,
  drafts:[...initialPosts,...initialProjects].filter(item=>!item.published).length,
 };
 const [counts,setCounts]=useState(startingCounts);
 const [menu,setMenu]=useState(false);const [portfolioOpen,setPortfolioOpen]=useState(section==='portfolio');
 const families=site?grouped<SiteIndex['groups'][number]>(site.groups):[];
 const activePortfolio=portfolioSection??site?.groups[0]?.id;
 const category=section==='portfolio'?families.find(([,groups])=>groups.some(g=>g.id===activePortfolio))?.[0]:undefined;
 const [openCategories,setOpenCategories]=useState<Set<string>>(()=>new Set(category?[category]:[]));
 useEffect(()=>{
  try{
   const names=JSON.parse(sessionStorage.getItem('studio:portfolio:groups')??'[]');
   if(Array.isArray(names))setOpenCategories(prev=>new Set([...names,...prev]));
   if(section==='portfolio'&&!initialPortfolioSection){
    const last=sessionStorage.getItem('studio:portfolio:last');
    if(last&&initialSite?.groups.some(g=>g.id===last)){
     setPortfolioSection(last);
     window.history.replaceState(window.history.state,'',`/dashboard/portfolio/${encodeURIComponent(last)}`);
    }
   }
  }catch{}
 },[section,initialPortfolioSection,initialSite]);
 function toggleGroup(name:string){
  const next=new Set(openCategories);
  if(next.has(name))next.delete(name);else next.add(name);
  setOpenCategories(next);
  try{sessionStorage.setItem('studio:portfolio:groups',JSON.stringify([...next]))}catch{}
 }
 useEffect(()=>{
  if(!category)return;
  try{sessionStorage.setItem('studio:portfolio:last',activePortfolio!)}catch{}
  setPortfolioOpen(true);
  setOpenCategories(prev=>prev.has(category)?prev:new Set(prev).add(category));
 },[category,activePortfolio]);
 const [pending,remove]=useState<ListItem|null>(null);const [busy,lock]=useState(false);
 const [error,setError]=useState('');
 const [confirmation,setConfirmation]=useState<{kind:'discard'|'signout',title:string,description:string,confirmLabel:string,action:()=>void}|null>(null);
 const listKind: 'post'|'project'|null=editor?null:section==='project'?'project':section==='post'?'post':null;
 const [filter,setFilter]=useState(initialFilter);
 const [query,search]=useState(initialQuery);
 const [debouncedQuery,setDebouncedQuery]=useState(initialQuery);
 const [page,go]=useState(initialPage);
 const [listLoading,setListLoading]=useState(false);
 const [listError,setListError]=useState('');
 const [listRetry,retryList]=useState(0);
 const listSeq=useRef(0);
 const loadedListKey=useRef(listKind?`${listKind}|${initialPage}|${initialFilter}|${initialQuery}`:'');
 const mediaSearch={name:initialMediaFile};
 useEffect(()=>{
  if(!initialNotice)return;
  toast({title:initialNotice,description:'Your changes are saved in the workspace.',tone:'success'});
  const url=new URL(window.location.href);
  if(url.searchParams.has('saved')){
   url.searchParams.delete('saved');
   window.history.replaceState(window.history.state,'',url.pathname+url.search);
  }
 },[initialNotice]);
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
 useEffect(()=>{
  if(!listKind||query===debouncedQuery)return;
  const timer=setTimeout(()=>setDebouncedQuery(query),240);
  return()=>clearTimeout(timer);
 },[query,debouncedQuery,listKind]);
 useEffect(()=>{
  if(!listKind)return;
  const key=`${listKind}|${page}|${filter}|${debouncedQuery}`;
  if(key===loadedListKey.current)return;
  const seq=++listSeq.current;
  setListLoading(true);setListError('');
  const request=listKind==='post'
   ?listPostsPage({page:page+1,status:filter,query:debouncedQuery})
   :listProjectsPage({page:page+1,status:filter,query:debouncedQuery});
  request.then(result=>{
   if(seq!==listSeq.current)return;
   if(result.success){
    const actual=Math.max(0,result.data.page-1);
    loadedListKey.current=`${listKind}|${actual}|${filter}|${debouncedQuery}`;
    if(listKind==='post'){setPosts(result.data.items as WorkspacePost[]);setPostsTotal(result.data.total)}
    else{setProjects(result.data.items as Project[]);setProjectsTotal(result.data.total)}
    if(actual!==page)go(actual);
   }else setListError(result.message);
  }).catch(()=>{
   if(seq!==listSeq.current)return;
   setListError(`Could not load ${listKind}s. Check your connection and try again.`);
  }).finally(()=>{if(seq===listSeq.current)setListLoading(false)});
 },[listKind,page,filter,debouncedQuery,listRetry]);
 useEffect(()=>{
  if(!listKind)return;
  const url=new URL(window.location.href);
  if(page>0)url.searchParams.set('page',String(page+1));else url.searchParams.delete('page');
  if(filter!=='all')url.searchParams.set('status',filter);else url.searchParams.delete('status');
  if(debouncedQuery)url.searchParams.set('q',debouncedQuery);else url.searchParams.delete('q');
  url.searchParams.delete('saved');
  if(url.href!==window.location.href)window.history.replaceState(window.history.state,'',url.pathname+url.search);
 },[listKind,page,filter,debouncedQuery]);
 const kind=section==='project'?'project':'post';
 const items:ListItem[]=kind==='post'?posts:projects;
 const total=kind==='post'?postsTotal:projectsTotal;
 const overview=section==='overview';
 const data=items;
 const pendingSearch=listKind?query!==debouncedQuery:false;
 const title=navigation.find(([value])=>section===value)![1];
 const navCounts:Record<DashboardSection,number|undefined>={overview:undefined,inbox:unread||undefined,portfolio:undefined,post:counts.posts,project:counts.projects,media:counts.media};
 function askLeave(target:'editor'|'portfolio',action:()=>void){
  setConfirmation({
   kind:'discard',
   title:target==='editor'?'Leave the editor?':'Leave portfolio?',
   description:target==='editor'?'Your unsaved changes will be lost.':'Your changes are not published. Leave this editor?',
   confirmLabel:target==='editor'?'Leave editor':'Leave portfolio',
   action,
  });
 }
 function resetList(){
  search('');setDebouncedQuery('');setFilter('all');go(0);setListError('');
 }
 function navClick(event:React.MouseEvent,next:Section){
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const proceed=()=>{
   setMenu(false);
   if(section===next&&!editor){resetList();setError('');}
   navigate(dashboardPaths[next]);
  };
  if(editor){event.preventDefault();askLeave('editor',proceed);return;}
  if(section==='portfolio'&&next!=='portfolio'&&portfolioDirty){event.preventDefault();askLeave('portfolio',proceed);return;}
  setMenu(false);
  if(section===next&&!editor)resetList();
 }
 function openPortfolio(event:React.MouseEvent,id?:string){
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  if(section==='portfolio'&&!id){setPortfolioOpen(!portfolioOpen);return;}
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
   window.scrollTo({top:0,behavior:'instant'});
  };
  if(editor){askLeave('editor',proceed);return;}
  proceed();
 }
 function open(next:Section,status='all',file=''){
  const params=new URLSearchParams();
  if(next==='post'||next==='project'){if(status!=='all')params.set('status',status)}
  if(next==='media'){if(file)params.set('file',file)}
  const queryString=params.size?`?${params}`:'';
  const proceed=()=>{
   if(section===next&&!editor){resetList();}
   navigate(dashboardPaths[next]+queryString);
  };
  if(editor){askLeave('editor',proceed);return true;}
  if(section==='portfolio'&&next!=='portfolio'&&portfolioDirty){askLeave('portfolio',proceed);return true;}
  proceed();
  return true;
 }
 function listUrl(kind:Kind,pageIndex:number){
  const url=new URL(window.location.href);
  if(pageIndex>0)url.searchParams.set('page',String(pageIndex+1));else url.searchParams.delete('page');
  if(section===kind&&filter!=='all')url.searchParams.set('status',filter);else url.searchParams.delete('status');
  if(section===kind&&debouncedQuery)url.searchParams.set('q',debouncedQuery);else url.searchParams.delete('q');
  url.searchParams.delete('saved');
  return url.pathname+url.search;
 }
 function returnUrl(kind:Kind){
  let href=dashboardPaths[kind];
  try{href=sessionStorage.getItem(`zihad-dashboard-list:${kind}`)||href}catch{}
  return href;
 }
 function start(kind:Kind,entry?:ListItem,mode:'live'|'preview'='live'){
  const href=editorPath(kind,entry,mode);
  const proceed=()=>{
   setMenu(false);
   try{
    if(!editor&&section===kind)sessionStorage.setItem(`zihad-dashboard-list:${kind}`,listUrl(kind,page));
    else if(!editor)sessionStorage.removeItem(`zihad-dashboard-list:${kind}`);
   }catch{}
   enterEditor(href);
  };
  if(editor){askLeave('editor',proceed);return;}
  if(section==='portfolio'&&portfolioDirty){askLeave('portfolio',proceed);return;}
  proceed();
 }
 function signOutNow(){clearSession();void signOut({callbackUrl:'/dashboard'})}
 function requestSignOut(){
  if(!portfolioDirty){signOutNow();return;}
  setConfirmation({kind:'signout',title:'Sign out?',description:'You have unsaved portfolio changes. Signing out will discard them.',confirmLabel:'Sign out',action:signOutNow});
 }
 const studio={
  posts,projects,site,
  postsTotal:counts.posts,projectsTotal:counts.projects,mediaTotal:counts.media,draftsTotal:counts.drafts,
  draftPosts:initialDraftPosts,draftProjects:initialDraftProjects,
  start,jump,browse:open,
 };
 function saved(item:Entry){
  const next:Kind='body' in item?'post':'project';
  setEditorEntry(item);
  if(editor&&!editor.entry){
   const href=editorPath(next,item);
   if(window.location.pathname!==href)window.history.replaceState(window.history.state,'',href);
  }
  toast({title:item.published?'Published changes saved':'Draft saved',description:`“${item.title}” ${item.published?'is live on your blog.':'was saved as a draft.'}`,tone:'success'});
 }
 function clearFilters(){search('');setDebouncedQuery('');setFilter('all');go(0);setListError('');}
 async function confirmDelete(){
  if(!pending||busy)return;
  const target=pending;
  lock(true);setError('');
  try{
   const result=await deleteEntry(kind,{_id:target._id,version:target.version});
   if(!result.success){setError(result.message);return}
   setCounts(previous=>({
    ...previous,
    [kind==='post'?'posts':'projects']:Math.max(0,(kind==='post'?previous.posts:previous.projects)-1),
    drafts:Math.max(0,previous.drafts-(target.published?0:1)),
   }));
   remove(null);
   loadedListKey.current='';
   retryList(value=>value+1);
   toast({title:'Deleted successfully',description:`“${target.title}” was permanently deleted.`,tone:'success'});
  }catch{setError('Could not delete. Please try again.')}
  finally{lock(false)}
 }
 const side=<div className="flex flex-col h-full px-4 py-5"><div className="flex items-center gap-3 px-2"><span className="grid bg-primary text-primary-foreground size-9 place-items-center rounded-lg text-xl font-bold tracking-tighter">Z.</span><div><p className="font-semibold tracking-tight text-base">Portfolio Studio</p><p className="text-xs text-muted-foreground">Md Zihad</p></div></div>
 <p className="text-muted-foreground text-[11px] uppercase tracking-wider font-medium px-3 mt-10 mb-2">Workspace</p>
 <nav className="flex flex-col gap-1">{navigation.filter(([value])=>value!=='portfolio'||site).map(([value,label,Icon])=><div key={value}>
 {value==='post'&&<p className="studio-kicker mt-5">Content</p>}
 {value==='portfolio'?<PortfolioNav families={families} active={section==='portfolio'?activePortfolio:undefined}
  status={portfolioStatus} open={portfolioOpen} toggle={()=>setPortfolioOpen(!portfolioOpen)} expanded={openCategories}
  toggleGroup={toggleGroup} navigate={openPortfolio}/>:<Button asChild variant="ghost" aria-current={value===section?'page':undefined} className="h-10 w-full justify-start gap-3 text-muted-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground"><Link href={dashboardPaths[value]} onClick={event=>navClick(event,value)}><Icon/>{label}
 {!editor&&navCounts[value]!==undefined&&<span className="ml-auto text-xs tabular-nums">{navCounts[value]}</span>}</Link></Button>}
 </div>)}</nav>
 <Separator className="my-5"/><Button asChild variant="ghost" className="justify-start gap-3 text-muted-foreground"><a target="_blank" href="/" rel="noreferrer"><Globe2/>View portfolio<ArrowUpRight className="ml-auto"/></a></Button><Button asChild variant="ghost" className="justify-start gap-3 text-muted-foreground"><a href="/blog" target="_blank" rel="noreferrer"><FileText/>View blog<ArrowUpRight className="ml-auto"/></a></Button>
 <div className="mt-auto pt-8"><Separator/><div className="pt-5 flex items-center gap-2"><img alt="" className="rounded-full size-9 bg-slate-100 object-cover" src="/assets/avatar-hero.png"/><div className="flex-1"><p className="font-medium">Md Zihad</p><p className="text-xs text-muted-foreground">Owner</p></div><Button aria-label="Sign out" title="Sign out" variant="ghost" size="icon" onClick={requestSignOut}><LogOut/></Button></div></div></div>;
 return <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)] min-h-dvh"><aside className="studio-sidebar hidden lg:block border-r bg-card h-dvh sticky top-0 overflow-auto">{side}</aside>
 <div className="min-w-0"><header className="flex items-center gap-3 bg-card border-b px-4 sm:px-8 h-16 text-sm"><Sheet open={menu} onOpenChange={setMenu}><SheetTrigger asChild><Button className="lg:hidden" size="icon" variant="ghost" aria-label="Open navigation"><Menu/></Button></SheetTrigger><SheetContent side="left" aria-describedby={undefined} className="studio-sidebar max-w-72"><SheetTitle className="sr-only">Navigation</SheetTitle>{side}</SheetContent></Sheet><span className="hidden sm:inline text-muted-foreground">Dashboard</span><ChevronRight className="hidden sm:block size-3 text-muted-foreground"/>{editor?`${editorEntry?'Edit':'New'} ${editor.kind}`:section==='portfolio'&&site?.groups.find(g=>g.id===activePortfolio)?.label||title}
 <WorkspaceSearch {...studio}/></header>
 <main className="mx-auto max-w-6xl px-4 sm:px-8 py-7 sm:py-10 space-y-6">
 {section==='inbox'?<Suspense fallback={<PanelSkeleton panel="workspace"/>}><ContactInbox onUnread={setUnread}/></Suspense>:section==='portfolio'?initialSite&&'version' in initialSite&&<Suspense fallback={<PanelSkeleton panel="portfolio"/>}>
  <PortfolioEditor initialSite={initialSite} section={portfolioSection} onSectionChange={jump} onSaved={setSite} onDirty={setPortfolioDirty} onStatus={setPortfolioStatus}/>
 </Suspense>:editor?<Suspense fallback={<PanelSkeleton panel="editor"/>}>
  <EntryEditor key={editor.entry?._id??editor.kind} {...editor} profile={initialProfile} onSaved={saved} onClose={()=>navigate(returnUrl(editor.kind))}/>
 </Suspense>:overview?<StudioHome {...studio}/>:<>
 <div className="flex flex-wrap justify-between items-center gap-4"><div><h1 className="font-semibold text-3xl tracking-tight">{title}</h1><p className="text-muted-foreground mt-1">{section==='media'?'Upload and reuse your images and videos.':section==='post'?'Write and manage your blog.':'Manage the project directory on your portfolio.'}</p></div>{section!=='media'&&<Button onClick={()=>start(kind)}><Plus/>New {kind}</Button>}</div>
 {section==='media'?<Suspense fallback={<PanelSkeleton panel="media"/>}>
  <MediaLibrary files={initialFiles} searchTarget={mediaSearch} initialQuery={initialMediaFile} initialPage={initialPage} initialTotal={initialMediaTotal??initialFiles.length} manageUrl onCountDelta={delta=>setCounts(previous=>({...previous,media:Math.max(0,previous.media+delta)}))}/>
 </Suspense>:<>
 <Card className="gap-0 py-0 overflow-hidden">
 <div className="flex flex-wrap justify-between gap-4 p-4 items-center">
  <Tabs value={filter} onValueChange={value=>{setFilter(value);go(0);setListError('')}}><TabsList>{['All','Published','Drafts'].map(label=><TabsTrigger key={label} value={label.toLowerCase()}>{label}</TabsTrigger>)}</TabsList></Tabs>
  <div className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input type="search" className="pl-9 pr-9" aria-label={`Search ${kind}s`} aria-busy={pendingSearch||listLoading||undefined} placeholder={`Search ${kind}s`} value={query} onChange={e=>{search(e.target.value);go(0);setListError('')}}/>{pendingSearch?<span role="status" aria-label={`Searching ${kind}s`} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"><Spinner size={15}/></span>:null}</div>
 </div>
 {listLoading?<ListSkeleton label={`Loading ${kind}s`}/>:listError?<div role="alert" className="studio-list-error"><span>{listError}</span><Button type="button" size="sm" variant="outline" onClick={()=>retryList(value=>value+1)}>Try again</Button></div>:!data.length?<div className="text-center py-12 px-4 border-t"><p className="font-medium">{filter!=='all'||debouncedQuery.trim()?'No matching results':`No ${kind}s yet`}</p><Button variant="link" onClick={()=>filter!=='all'||debouncedQuery.trim()?clearFilters():start(kind)}>{filter!=='all'||debouncedQuery.trim()?'Clear filters':`Create your first ${kind}`}</Button></div>:<Table className="table-fixed"><TableHeader><TableRow><TableHead>Title</TableHead><TableHead className="hidden md:table-cell w-32">Status</TableHead><TableHead className="hidden sm:table-cell w-36">Updated</TableHead><TableHead className="w-32 sm:w-36 text-right">Actions</TableHead></TableRow></TableHeader>
 <TableBody>{data.map(item=>{
 const preview='video' in item?`/blog/${item._id}`:`/#project-${item._id}`;
 const Icon='video' in item?(postHasVideo(item)?Video:FileText):FolderGit2;
 return <TableRow key={item._id} className={kind==='post'?'cursor-pointer':undefined} onClick={kind==='post'?(event=>{if((event.target as Element|null)?.closest('button,a,input,select,textarea,label'))return;start(kind,item,'preview')}):undefined}><TableCell><button className="flex w-full items-center gap-3 text-left" onClick={()=>start(kind,item,kind==='post'?'preview':'live')}>
 {item.cover?<img src={item.cover} loading="lazy" decoding="async" className="rounded-md size-10 object-cover hidden sm:block" alt=""/>:<span className="hidden sm:grid bg-muted rounded-md size-10 place-items-center text-muted-foreground shrink-0"><Icon size={18}/></span>}
 <div className="min-w-0"><p className="font-medium truncate">{item.title}</p><p className="mt-0.5 truncate text-xs text-muted-foreground"><span className="md:hidden">{item.published?'Published':'Draft'} · </span>{'stack'in item?item.stack:postHasVideo(item)?'Video':'Article'}</p></div></button></TableCell>
 <TableCell className="hidden md:table-cell"><Badge variant="secondary" className={item.published?'bg-emerald-50 text-emerald-800':'bg-amber-50 text-amber-900'}>{item.published?'Published':'Draft'}</Badge></TableCell><TableCell className="hidden sm:table-cell text-muted-foreground">{dateLabel(item.updatedAt)}</TableCell>
 <TableCell><div className="flex justify-end">{item.published&&<Button asChild size="icon-sm" variant="ghost"><a target="_blank" rel="noreferrer" href={preview} title="View" aria-label={'View '+item.title}><ArrowUpRight/></a></Button>}<Button variant="ghost" size="icon-sm" title="Edit" aria-label={'Edit '+item.title} onClick={()=>start(kind,item,'live')}><Pencil/></Button><Button size="icon-sm" variant="ghost" className="hover:text-destructive" title="Delete" aria-label={'Delete '+item.title} onClick={()=>{setError('');remove(item)}}><Trash2/></Button></div></TableCell></TableRow>})}</TableBody></Table>}
 {total>0&&!listError&&<div className="studio-pager"><span>{page*WORKSPACE_PAGE_SIZE+1}–{page*WORKSPACE_PAGE_SIZE+data.length} of {total}{listLoading&&<span className="studio-loading-status ml-2 inline-flex"><Spinner size={12}/>Loading…</span>}</span><div className="studio-pager-buttons"><Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={listLoading||page===0} onClick={()=>{setListError('');go(Math.max(0,page-1))}}><ChevronLeft/></Button><Button variant="outline" size="icon-sm" aria-label="Next page" disabled={listLoading||(page+1)*WORKSPACE_PAGE_SIZE>=total} onClick={()=>{setListError('');go(page+1)}}><ChevronRight/></Button></div></div>}
 </Card>
 </>}
 </>}
 {pending&&<ConfirmDialog kind="delete" title={`Delete ${kind}?`} description={`“${pending.title}” will be permanently deleted. Media files stay in the library.`}
  confirmLabel="Delete permanently" busyLabel="Deleting…" error={error} busy={busy}
  onCancel={()=>{if(busy)return;remove(null);setError('')}} onConfirm={confirmDelete}/>}
 {confirmation&&<ConfirmDialog kind={confirmation.kind} title={confirmation.title} description={confirmation.description} confirmLabel={confirmation.confirmLabel}
  onCancel={()=>setConfirmation(null)} onConfirm={()=>{const next=confirmation;setConfirmation(null);next.action();}}/>}</main></div></div>
}
