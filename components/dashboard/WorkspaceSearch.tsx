"use client";
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,FileText,FolderGit2,Images,PanelTop,Plus,Search} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {Spinner} from '@/components/ui/spinner';
import {searchWorkspace} from '@/actions/dashboard';
import type {Kind,Project} from '@/modules/content/content.validation';
import type {WorkspacePost} from '@/modules/content/post-queries';
import type {Asset} from '@/modules/media/media.model';
import type {SiteIndex} from '@/modules/site/types';

type SearchResults={posts:Array<{_id:string;title:string}>;projects:Array<{_id:string;title:string}>;files:Array<{_id:string;name:string}>};
export type StudioProps={
  posts:WorkspacePost[]; projects:Project[]; files?:Asset[]; site?:SiteIndex;
  postsTotal?:number; projectsTotal?:number; mediaTotal?:number; draftsTotal?:number;
  draftPosts?:WorkspacePost[]; draftProjects?:Project[];
  start:(kind:Kind,entry?:WorkspacePost|Project,mode?:'live'|'preview')=>void;
  jump:(group:string)=>void;
  browse:(key:'post'|'project'|'media',status?:string,file?:string)=>void;
};

export function WorkspaceSearch({site,start,jump,browse}:StudioProps){
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [active,setActive]=useState(0);
  const [results,setResults]=useState<SearchResults|null>(null);
  const [searching,setSearching]=useState(false);
  const [searchError,setSearchError]=useState('');
  const resultsRef=useRef<HTMLDivElement>(null);
  function toggle(next:boolean){setOpen(next);setQuery('');setActive(0);setResults(null);setSearching(false);setSearchError('')}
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
  useEffect(()=>{
    if(!open)return;
    const term=query.trim();
    if(!term){setResults(null);setSearching(false);setSearchError('');return}
    let cancelled=false;
    setSearching(true);setSearchError('');setResults(null);
    const timer=setTimeout(()=>{
      searchWorkspace(term).then(result=>{
        if(cancelled)return;
        if(result.success)setResults(result.data);
        else{setSearchError(result.message);setResults({posts:[],projects:[],files:[]})}
      }).catch(()=>{
        if(cancelled)return;
        setSearchError('Could not search. Check your connection and try again.');
        setResults({posts:[],projects:[],files:[]});
      }).finally(()=>{if(!cancelled)setSearching(false)});
    },180);
    return()=>{cancelled=true;clearTimeout(timer)};
  },[open,query]);
  const term=query.trim().toLowerCase();
  const quickOptions=[
    {title:'New post',type:'Create',icon:Plus,run:()=>start('post')},
    {title:'New project',type:'Create',icon:Plus,run:()=>start('project')},
    {title:'Draft posts',type:'View',icon:FileText,run:()=>browse('post','drafts')},
    {title:'Media library',type:'View',icon:Images,run:()=>browse('media')},
  ];
  const portfolioOptions=(site?.groups??[]).map(g=>({title:g.label,type:'Portfolio',icon:PanelTop,run:()=>jump(g.id)}));
  const resultOptions=results?[
    ...results.posts.map(item=>({title:item.title,type:'Post',icon:FileText,run:()=>start('post',{_id:item._id,title:item.title} as WorkspacePost)})),
    ...results.projects.map(item=>({title:item.title,type:'Project',icon:FolderGit2,run:()=>start('project',{_id:item._id,title:item.title} as Project)})),
    ...results.files.map(file=>({title:file.name,type:'Media',icon:Images,run:()=>browse('media','all',file.name)})),
  ]:[];
  const options=open?[...quickOptions,...portfolioOptions,...resultOptions].filter(item=>`${item.title} ${item.type}`.toLowerCase().includes(term)):[];
  const current=Math.min(active,Math.max(0,options.length-1));
  function choose(i:number){if(options[i]){toggle(false);options[i].run()}}
  return <Dialog open={open} onOpenChange={toggle}>
    <DialogTrigger className="studio-search" aria-label="Search workspace" aria-keyshortcuts="Control+k Meta+k">
      <Search size={16}/><span>Quick search</span><kbd>Ctrl K</kbd>
    </DialogTrigger>
    <DialogContent aria-describedby={undefined} className="gap-0 overflow-hidden p-0 sm:max-w-xl">
      <DialogTitle className="sr-only">Search workspace</DialogTitle>
      <div className="flex gap-3 border-b items-center pl-5 pr-12"><Search className="text-muted-foreground size-5"/>
        <input autoFocus role="combobox" aria-label="Search content and actions" aria-expanded aria-controls="studio-results" aria-activedescendant={options[current]?`result-${current}`:undefined}
          placeholder="Find a post, project, section or file…" className="min-w-0 flex-1 py-4 outline-none text-base" value={query}
          onChange={e=>{setQuery(e.target.value);setActive(0);resultsRef.current?.scrollTo(0,0)}}
          onKeyDown={e=>{
            if(e.nativeEvent.isComposing||!options.length)return;
            if(e.key==='Enter'){e.preventDefault();choose(current)}
            if(e.key==='ArrowDown'||e.key==='ArrowUp'){
              e.preventDefault();const next=(current+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
              setActive(next);resultsRef.current?.children[next]?.scrollIntoView({block:'nearest'});
            }
          }}/>
        {searching&&<span role="status" aria-label="Searching workspace" className="mr-1 text-muted-foreground"><Spinner size={16}/></span>}
      </div>
      <div role="listbox" id="studio-results" aria-label="Results" aria-busy={searching||undefined} ref={resultsRef} className="max-h-[50dvh] overflow-auto p-2">
        {options.map(({title,type,icon:Icon},i)=><button type="button" role="option" aria-selected={current===i} key={`${type}-${title}-${i}`} id={`result-${i}`} tabIndex={-1}
          className="w-full flex items-center gap-3 px-3 py-3 text-sm rounded-md aria-selected:bg-muted hover:bg-muted" onClick={()=>choose(i)}>
          <Icon size={16}/><span className="truncate flex-1 text-left">{title}</span><span className="text-xs text-muted-foreground">{type}</span><ArrowUpRight size={14}/>
        </button>)}
        {searching&&!options.length&&<div className="flex items-center gap-2 p-5 text-sm text-muted-foreground"><Spinner size={15}/>Searching…</div>}
        {!searching&&searchError&&<p role="alert" className="p-5 text-sm text-destructive">{searchError}</p>}
        {!searching&&!searchError&&query.trim()&&!resultOptions.length&&!options.length&&<p className="text-muted-foreground p-5 text-sm">Nothing found. Try a different name.</p>}
      </div>
      <div className="border-t px-5 py-3 text-xs text-muted-foreground hidden sm:block">↑ ↓ Navigate　 Enter Open　 Esc Close</div>
    </DialogContent>
  </Dialog>;
}
