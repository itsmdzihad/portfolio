"use client";
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,FileText,FolderGit2,Images,PanelTop,Plus,Search} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import type {Kind,Project} from '@/modules/content/content.validation';
import type {WorkspacePost} from '@/modules/content/post-queries';
import type {Asset} from '@/modules/media/media.model';
import type {SiteIndex} from '@/modules/site/types';

export type StudioProps={
  posts:WorkspacePost[]; projects:Project[]; files:Asset[]; site?:SiteIndex;
  start:(kind:Kind,entry?:WorkspacePost|Project)=>void;
  jump:(group:string)=>void;
  browse:(key:'post'|'project'|'media',status?:string,file?:string)=>void;
};

export function WorkspaceSearch({posts,projects,files,site,start,jump,browse}:StudioProps){
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [active,setActive]=useState(0);
  const results=useRef<HTMLDivElement>(null);
  function toggle(next:boolean){setOpen(next);setQuery('');setActive(0)}
  useEffect(()=>{
    function shortcut(event:KeyboardEvent){
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){
        if(document.querySelector('[role=alertdialog]')){event.preventDefault();return;}
        if(!document.querySelector('[role=dialog]')){event.preventDefault();toggle(true)}
      }
    }
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  },[]);
  const term=query.trim().toLowerCase();
  const options=open?[
    {title:'New post',type:'Create',icon:Plus,run:()=>start('post')},
    {title:'New project',type:'Create',icon:Plus,run:()=>start('project')},
    {title:'Draft posts',type:'View',icon:FileText,run:()=>browse('post','drafts')},
    {title:'Media library',type:'View',icon:Images,run:()=>browse('media')},
    ...posts.map(item=>({title:item.title,type:'Post',icon:FileText,run:()=>start('post',item)})),
    ...projects.map(item=>({title:item.title,type:'Project',icon:FolderGit2,run:()=>start('project',item)})),
    ...files.map(file=>({title:file.name,type:'Media',icon:Images,run:()=>browse('media','all',file.name)})),
    ...(site?.groups??[]).map(g=>({title:g.label,type:'Portfolio',icon:PanelTop,run:()=>jump(g.id)})),
  ].filter(item=>`${item.title} ${item.type}`.toLowerCase().includes(term)) : [];
  function choose(i:number){if(options[i]){toggle(false);options[i].run()}}
  return <Dialog open={open} onOpenChange={toggle}>
    <DialogTrigger className="studio-search" aria-label="Search workspace" aria-keyshortcuts="Control+k Meta+k">
      <Search size={16}/><span>Quick search</span><kbd>Ctrl K</kbd>
    </DialogTrigger>
    <DialogContent aria-describedby={undefined} className="gap-0 overflow-hidden p-0 sm:max-w-xl">
      <DialogTitle className="sr-only">Search workspace</DialogTitle>
      <div className="flex gap-3 border-b items-center pl-5 pr-12"><Search className="text-muted-foreground size-5"/>
        <input autoFocus role="combobox" aria-label="Search content and actions" aria-expanded aria-controls="studio-results" aria-activedescendant={options[active]?`result-${active}`:undefined}
          placeholder="Find a post, project, section or file…" className="min-w-0 flex-1 py-4 outline-none text-base" value={query}
          onChange={e=>{setQuery(e.target.value);setActive(0);results.current?.scrollTo(0,0)}}
          onKeyDown={e=>{
            if(e.nativeEvent.isComposing||!options.length)return;
            if(e.key==='Enter'){e.preventDefault();choose(active)}
            if(e.key==='ArrowDown'||e.key==='ArrowUp'){
              e.preventDefault();const next=(active+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
              setActive(next);results.current?.children[next]?.scrollIntoView({block:'nearest'});
            }
          }}/>
      </div>
      <div role="listbox" id="studio-results" aria-label="Results" ref={results} className="max-h-[50dvh] overflow-auto p-2">
        {options.map(({title,type,icon:Icon},i)=><button type="button" role="option" aria-selected={active===i} key={i} id={`result-${i}`} tabIndex={-1}
          className="w-full flex items-center gap-3 px-3 py-3 text-sm rounded-md aria-selected:bg-muted hover:bg-muted" onClick={()=>choose(i)}>
          <Icon size={16}/><span className="truncate flex-1 text-left">{title}</span><span className="text-xs text-muted-foreground">{type}</span><ArrowUpRight size={14}/>
        </button>)}
      </div>
      {!options.length&&<p className="text-muted-foreground p-5 text-sm">Nothing found. Try a different name.</p>}
      <div className="border-t px-5 py-3 text-xs text-muted-foreground hidden sm:block">↑ ↓ Navigate　 Enter Open　 Esc Close</div>
    </DialogContent>
  </Dialog>;
}
