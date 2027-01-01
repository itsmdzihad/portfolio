import {notFound} from 'next/navigation';
import {admin,ready} from '@/lib/auth';
import {siteService} from '@/modules/site/site.service';
import {author} from '@/modules/site/templates';
import {DashboardRoute,type DashboardSection} from '@/components/dashboard/Dashboard';
import {Login} from '@/components/dashboard/Login';
import {postService,projectService} from '@/modules/content/content.service';
import {workspacePostsPage} from '@/modules/content/post-queries';
import type {Entry,Kind,Project} from '@/modules/content/content.validation';
import type {WorkspacePost} from '@/modules/content/post-queries';
import type {Asset} from '@/modules/media/media.model';
import {mediaService} from '@/modules/media/media.service';
import {inbox} from '@/modules/inbox/inbox.service';
import {normalizePageNumber,normalizeQuery,normalizeStatus} from '@/lib/pagination';
export const dynamic='force-dynamic';
type Query={error?:string,status?:string,file?:string,q?:string,saved?:string,page?:string,mode?:string};
type Content={
 initialPosts:WorkspacePost[]; initialProjects:Project[]; initialFiles:Asset[];
 initialDraftPosts?:WorkspacePost[]; initialDraftProjects?:Project[];
 initialPage:number; initialFilter:'all'|'published'|'drafts'; initialQuery:string; initialMediaFile:string;
 initialPostsTotal?:number; initialProjectsTotal?:number; initialMediaTotal?:number;
 entry?:Entry;
};
export default async function DashboardPage({params,searchParams}:{params:Promise<{slug?:string[]}>,searchParams:Promise<Query>}){
 const query=await searchParams,slug=(await params).slug??[];
 if(!await admin())return <Login ready={ready} error={Boolean(query.error)}/>;
 let section:DashboardSection='overview',portfolioSection:string|undefined,editor:{kind:Kind,entryId?:string}|undefined;
 const [root,child,third,...rest]=slug;
 if(root==='portfolio'){
  section='portfolio';
  if(child)portfolioSection=child;
  if(third||rest.length)notFound();
 }else if(root==='posts'||root==='projects'){
  const kind:Kind=root==='posts'?'post':'project';
  section=kind;
  if(third||rest.length)notFound();
  if(child==='new')editor={kind};
  else if(child)editor={kind,entryId:child};
 }else if(root==='inbox'){
  section='inbox';if(child||third||rest.length)notFound();
 }else if(root==='media'){
  section='media';if(child||third||rest.length)notFound();
 }else if(root){
  notFound();
 }
 const status=normalizeStatus(query.status);
 const pageNumber=normalizePageNumber(query.page);
 const listQuery=normalizeQuery(query.q);
 const mediaQuery=normalizeQuery(query.file??query.q);
 const loadContent=async():Promise<Content>=>{
  const base={initialPosts:[],initialProjects:[],initialFiles:[],initialPage:0,initialFilter:status,initialQuery:listQuery,initialMediaFile:mediaQuery};
  if(editor){
   let entry:Entry|undefined;
   if(editor.entryId){
    const item=editor.kind==='post'?await postService.get(editor.entryId):await projectService.get(editor.entryId);
    if(!item)notFound();
    entry=item;
   }
   return {...base,initialFilter:'all',initialQuery:'',initialMediaFile:'',entry};
  }
  if(section==='post'){
   const page=await workspacePostsPage({page:pageNumber,status,query:listQuery});
   return {...base,initialPosts:page.items,initialPage:page.page-1,initialPostsTotal:page.total};
  }
  if(section==='project'){
   const page=await projectService.page({page:pageNumber,status,query:listQuery});
   return {...base,initialProjects:page.items,initialPage:page.page-1,initialProjectsTotal:page.total};
  }
  if(section==='media'){
   const page=await mediaService.page({page:pageNumber,query:mediaQuery});
   return {...base,initialFiles:page.items,initialPage:page.page-1,initialMediaTotal:page.total};
  }
  if(section==='overview'){
   const [posts,projects,draftPosts,draftProjects]=await Promise.all([
    workspacePostsPage({page:1,pageSize:8,status:'all',sort:'updated'}),
    projectService.page({page:1,pageSize:8,status:'all'}),
    workspacePostsPage({page:1,pageSize:8,status:'drafts',sort:'updated'}),
    projectService.page({page:1,pageSize:8,status:'drafts'}),
   ]);
   return {...base,initialFilter:'all',initialPosts:posts.items,initialProjects:projects.items,initialDraftPosts:draftPosts.items,initialDraftProjects:draftProjects.items,initialPostsTotal:posts.total,initialProjectsTotal:projects.total};
  }
  return base;
 };
 const [[postCounts,projectCounts,mediaCount,site,unread],content]=await Promise.all([
  Promise.all([postService.counts(),projectService.counts(),mediaService.count(),siteService.read(),inbox.unread()]),
  loadContent(),
 ]);
 if(portfolioSection&&!site.groups.some(group=>group.id===portfolioSection))notFound();
 const initialSite=section==='portfolio'?site:{groups:site.groups.map(({id,label,hidden,rows})=>({
  id,label,hidden,rows:section==='overview'&&id==='hero'?rows:undefined,
 }))};
 const initialNotice=query.saved==='published'?'Published changes saved.':query.saved==='draft'?'Draft saved.':'';
 const initialMode=editor?.kind==='post'&&query.mode==='preview'?'preview' as const:undefined;
 const profile=author(site);
 const counts={posts:postCounts.total,projects:projectCounts.total,media:mediaCount,drafts:postCounts.drafts+projectCounts.drafts};
 return <DashboardRoute key={JSON.stringify([slug,content.initialFilter,content.initialQuery,content.initialMediaFile,initialNotice,content.initialPage,initialMode])}
  initialPosts={content.initialPosts} initialProjects={content.initialProjects} initialFiles={content.initialFiles} initialSite={initialSite} initialProfile={profile}
  initialSection={section} initialPortfolioSection={portfolioSection} initialEditor={editor&&{kind:editor.kind,entry:content.entry,initialMode}}
  initialFilter={content.initialFilter} initialQuery={content.initialQuery} initialMediaFile={content.initialMediaFile} initialNotice={initialNotice}
  initialPage={content.initialPage} initialPostsTotal={content.initialPostsTotal} initialProjectsTotal={content.initialProjectsTotal} initialMediaTotal={content.initialMediaTotal}
  initialUnread={unread} initialCounts={counts} initialDraftPosts={content.initialDraftPosts} initialDraftProjects={content.initialDraftProjects}/>;
}
