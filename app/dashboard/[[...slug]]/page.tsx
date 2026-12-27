import {notFound} from 'next/navigation';
import {admin,ready} from '@/lib/auth';
import {siteService} from '@/modules/site/site.service';
import Dashboard,{type DashboardSection} from '@/components/dashboard/Dashboard';
import {Login} from '@/components/dashboard/Login';
import {postService,projectService} from '@/modules/content/content.service';
import type {Kind} from '@/modules/content/content.validation';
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
 const [posts,projects,files,site]=await Promise.all([postService.list(true),projectService.list(true),mediaService.list(),siteService.read()]);
 if(portfolioSection&&!site.groups.some(group=>group.id===portfolioSection))notFound();
 if(editor?.entryId){
   const source=editor.kind==='post'?posts:projects;
   if(!source.some(item=>item._id===editor.entryId))notFound();
 }
 const initialFilter=query.status==='published'||query.status==='drafts'?query.status:'all';
 const initialMediaFile=query.file?.slice(0,140)??'';
 const initialNotice=query.saved==='published'?'Published changes saved.':query.saved==='draft'?'Draft saved.':'';
 return <Dashboard initialPosts={posts} initialProjects={projects} initialFiles={files} initialSite={site} initialSection={section} initialPortfolioSection={portfolioSection} initialEditor={editor} initialFilter={initialFilter} initialMediaFile={initialMediaFile} initialNotice={initialNotice}/>;
}
