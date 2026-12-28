import {useState} from 'react';
import {ArrowUpRight,ChevronRight,FileText,FolderGit2,Images,Plus,PenLine,PanelTop} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Card} from '@/components/ui/card';
import {dateLabel} from './desk';
import type {StudioProps} from './WorkspaceSearch';

export function StudioHome({posts,projects,site,draftPosts=[],draftProjects=[],postsTotal,projectsTotal,mediaTotal,draftsTotal,start,browse,jump}:StudioProps){
  const [drafts,setDrafts]=useState(false);
  const all=[...posts,...projects].sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
  const pending=[...draftPosts,...draftProjects].sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
  const draftCount=draftsTotal??pending.length;
  const items=(drafts?pending:all).slice(0,6);
  const profile=site?.groups.find(g=>g.id==='hero')?.rows?.[0]?.fields;
  const shortcuts=[['jobs','Experience'],['cases','Featured work'],['credentials','Certificates'],['contact','Contact & socials']];
  const stats=[
    ['Posts',postsTotal??posts.length,FileText,()=>browse('post')],
    ['Projects',projectsTotal??projects.length,FolderGit2,()=>browse('project')],
    ['Drafts',draftCount,PenLine,()=>setDrafts(true)],
    ['Media files',mediaTotal??0,Images,()=>browse('media')],
  ] as const;
  return <>
    <div className="flex flex-wrap gap-4 justify-between items-center">
      <div><h1 className="text-3xl tracking-tight font-semibold">Overview</h1>
        <p className="text-muted-foreground mt-1">{draftCount?`${draftCount} ${draftCount===1?'draft is':'drafts are'} waiting for review.`:'No drafts waiting for review.'}</p>
      </div>
      <div className="flex gap-2"><Button variant="outline" onClick={()=>start('project')}><Plus/>New project</Button><Button onClick={()=>start('post')}><PenLine/>New post</Button></div>
    </div>
    <div className="studio-totals">{stats.map(([title,count,Icon,action])=><button key={title} onClick={action}>
      <Icon size={17}/>{title}<strong>{count}</strong>
    </button>)}</div>
    <div className="studio-home">
      <Card className="gap-0 p-0 min-w-0 overflow-hidden self-start">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
          <h2 className="font-semibold text-base tracking-tight">Recent edits</h2>
          <div className="studio-switch">{['All','Drafts'].map((label,i)=><button key={label} aria-pressed={drafts===!!i} onClick={()=>setDrafts(!!i)}>{label}</button>)}</div>
        </div>
        {items.map(item=>{
          const post='video' in item, Icon=post?FileText:FolderGit2;
          return <button className="studio-entry" key={item._id} onClick={()=>start(post?'post':'project',item)}>
            {item.cover?<img src={item.cover} loading="lazy" decoding="async" alt=""/>:<span className="studio-icon"><Icon size={18}/></span>}
            <span className="min-w-0"><strong className="block truncate font-medium">{item.title}</strong><small className="text-muted-foreground">{post?'Post':'Project'} · {dateLabel(item.updatedAt)}</small></span>
            <span className={item.published?'studio-live':'studio-draft'}>{item.published?'Published':'Draft'}</span><ChevronRight size={15}/>
          </button>;
        })}
        {!items.length&&<div className="py-9 px-5"><p className="font-medium">{drafts?'No drafts to review':'No posts or projects yet'}</p><p className="mt-1 text-muted-foreground text-sm">{drafts?'Unpublished posts and projects appear here.':'Save a draft or publish something to see it here.'}</p></div>}
        <div className="flex flex-wrap gap-2 border-t py-2 px-3">
          <Button variant="ghost" size="sm" onClick={()=>browse('post',drafts?'drafts':'all')}>View posts<ChevronRight/></Button>
          <Button variant="ghost" size="sm" onClick={()=>browse('project',drafts?'drafts':'all')}>View projects<ChevronRight/></Button>
        </div>
      </Card>
      {site&&<Card className="gap-0 p-0 min-w-0 overflow-hidden">
        <div className="studio-profile">
          {profile?.[4]?.value?<img src={profile[4].value} loading="lazy" decoding="async" alt=""/>:<PanelTop/>}
          <div className="min-w-0"><h2 className="font-semibold tracking-tight break-words">{profile?.[0]?.value||'Portfolio'}</h2><p className="text-xs text-muted-foreground truncate">{profile?.[1]?.value}</p></div>
          <Button variant="outline" size="sm" onClick={()=>jump('hero')}>Edit profile</Button>
          <Button variant="ghost" size="sm" asChild><a href="/" target="_blank" rel="noreferrer">View site<ArrowUpRight/></a></Button>
        </div>
        <div className="p-3 border-t"><h3 className="studio-kicker">Quick edits</h3>
          {shortcuts.filter(([id])=>site.groups.some(g=>g.id===id)).map(([id,label])=><Button className="justify-between w-full" key={id} variant="ghost" onClick={()=>jump(id)}>{label}<ChevronRight className="text-muted-foreground"/></Button>)}
        </div>
      </Card>}
    </div>
  </>;
}
