import {notFound} from 'next/navigation';
import {admin,ready} from '@/lib/auth';
import {siteService} from '@/modules/site/site.service';
import {DashboardRoute,type DashboardSection} from '@/components/dashboard/Dashboard';
import {Login} from '@/components/dashboard/Login';
import {projectService} from '@/modules/content/content.service';
import {workspacePosts} from '@/modules/content/post-queries';
import type {Entry,Kind,Post} from '@/modules/content/content.validation';
import {mediaService} from '@/modules/media/media.service';
export const dynamic='force-dynamic';
type Query={error?:string,status?:string,file?:string,saved?:string};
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
 }else if(root==='media'){
   section='media';if(child||third||rest.length)notFound();
 }else if(root){
   notFound();
 }
 const [posts,projects,files,site]=await Promise.all([
  workspacePosts(editor?.kind==='post'?editor.entryId:undefined),projectService.list(true),mediaService.list(),siteService.read(),
 ]);
 if(portfolioSection&&!site.groups.some(group=>group.id===portfolioSection))notFound();
 let entry:Entry|undefined;
 if(editor?.entryId){
   const id=editor.entryId;
   entry=editor.kind==='post'?posts.find((p):p is Post=>p._id===id&&typeof p.body==='string'):projects.find(p=>p._id===id);
   if(!entry)notFound();
 }
 const initialSite=section==='portfolio'?site:{groups:site.groups.map(({id,label,hidden,rows})=>({
  id,label,hidden,rows:section==='overview'&&id==='hero'?rows:undefined,
 }))};
 const initialFilter=query.status==='published'||query.status==='drafts'?query.status:'all';
 const initialMediaFile=typeof query.file==='string'?query.file.slice(0,140):'';
 const initialNotice=query.saved==='published'?'Published changes saved.':query.saved==='draft'?'Draft saved.':'';
 return <DashboardRoute key={JSON.stringify([slug,initialFilter,initialMediaFile,initialNotice])}
  initialPosts={posts} initialProjects={projects} initialFiles={files} initialSite={initialSite}
  initialSection={section} initialPortfolioSection={portfolioSection} initialEditor={editor&&{kind:editor.kind,entry}}
  initialFilter={initialFilter} initialMediaFile={initialMediaFile} initialNotice={initialNotice}/>;
}
