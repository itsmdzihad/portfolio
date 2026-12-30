"use client";
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Eye, Moon, Sun} from 'lucide-react';
import {Button} from '@/components/ui/button';
import type {Group,Site} from '@/modules/site/types';
import {imageSource,renderSection} from '@/modules/site/templates';

type Section=Parameters<typeof renderSection>[0];
const sections:Record<string,Section>={
  navbar:'navbar',hero:'hero',experience:'experience',jobs:'experience',education:'experience',
  highlights:'highlights',awards:'highlights',work:'work',cases:'work',bento:'work',
  directory:'directory',blog:'blog',certificates:'certificates',credentials:'certificates',
  contact:'contact',footer:'footer',links:'footer'
};
// Only the static shell is parsed as HTML. React renders all editable data as text/props.
const shell=`<!doctype html><html lang="en" data-theme="dark"><head>
<meta charset="utf-8"><meta name="referrer" content="no-referrer">
<link rel="stylesheet" href="/dashboard/preview.css"><style>
*{animation:none!important;transition:none!important;overflow-wrap:anywhere}
html,body{min-height:100%;margin:0;padding:0;scrollbar-width:thin}body{font-family:system-ui,sans-serif}
.reveal,.hero-line,.hero-bio,.hero-portrait{opacity:1!important;visibility:visible!important;transform:none!important}
#frame{padding:16px;pointer-events:none}.container{width:100%;padding:0}
#frame section{padding:0!important;margin:0;min-height:0}.hero-inner{min-height:0;gap:18px;padding:10px 0}
.hero-portrait img{max-height:235px;object-fit:contain}.hero-title{font-size:clamp(22px,6vw,36px)}
.hero-line{white-space:normal}.back-to-top,.modal,.toast,.exp-col:empty,.bento-grid:empty{display:none!important}
.floating-nav-wrap,.floating-nav{position:static;transform:none;width:100%;max-width:none}
.floating-nav{display:flex;flex-wrap:wrap;height:auto;padding:12px;gap:6px}.floating-nav a{display:inline-flex!important}
#themeToggle,#mobileNavBtn{display:none}.exp-layout,.highlights-grid,.highlights-subgrid,.cert-grid,.bento-grid{display:block}
#frame[data-part=jobs] .section-bar,#frame[data-part=education] .section-bar,#frame[data-part=credentials] .section-bar,
#frame[data-part=awards] .highlight-feature,#frame[data-part=highlights] .highlights-subgrid{display:none}
#frame[data-part=experience] .exp-card,#frame[data-part=experience] .exp-col+.exp-col{margin-top:12px}
#frame .exp-list li:empty{display:none}#frame .exp-card-head{flex-wrap:wrap;gap:8px}
#frame[data-part=directory] .repo-grid+p{display:none}.work-stack{gap:16px}.case-card,.bento-card{min-width:0}
#frame img{max-width:100%}.gallery{width:100%;max-height:60vh;object-fit:contain}figure{margin:0}figcaption,p{line-height:1.5}figcaption{margin-top:10px;font-size:13px}
</style></head><body><div id="frame" inert></div></body></html>`;

function content(site:Site,current:Group,index:number){
  const section=sections[current.id];
  const row=current.rows[index];
  if(!row)return <p>No items in this section.</p>;
  if(!section){
    const image=row.fields.find(f=>f.kind==='image');
    return image ? <figure><img className="gallery" src={imageSource(image.value)} alt=""/><figcaption>{row.fields.find(f=>f.kind==='text')?.value}</figcaption></figure> :
      row.fields.map((field,i)=><p key={i}><small>{field.label}</small><br/>{field.value}</p>);
  }
  const groups=site.groups.map(group=>{
    if(group.id===current.id)return {...group,hidden:false,rows:[{...row,hidden:false}]};
    if(group.id===section)return {...group,hidden:false,rows:group.rows.map(r=>({...r,hidden:false}))};
    if(current.repeatable&&group.repeatable&&sections[group.id]===section)return {...group,rows:[]};
    return group;
  });
  return renderSection(section,{...site,groups});
}

export function SectionPreview({site,group,index}:{site:Site;group:Group;index:number}){
  const frameRef=useRef<HTMLIFrameElement>(null);
  const [frame,setFrame]=useState<HTMLElement|null>(null);
  const [dark,setDark]=useState(true);
  useEffect(()=>{
    const iframe=frameRef.current;if(!iframe)return;
    const attach=()=>setFrame(iframe.contentDocument?.getElementById('frame')??null);
    attach();iframe.addEventListener('load',attach);
    return()=>iframe.removeEventListener('load',attach);
  },[]);
  useEffect(()=>{setDark(document.documentElement.dataset.theme!=='light')},[]);
  useEffect(()=>{if(frame)frame.ownerDocument.documentElement.dataset.theme=dark?'dark':'light'},[frame,dark]);
  useEffect(()=>{if(frame){frame.dataset.part=group.id;frame.ownerDocument.defaultView?.scrollTo(0,0)}},[frame,group.id,index]);
  return <aside className="focus-preview">
    <div className="focus-preview-bar"><Eye size={16}/> Live preview
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Toggle preview theme" aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}</Button>
    </div>
    <iframe ref={frameRef} title="Section preview" sandbox="allow-same-origin" srcDoc={shell} onLoad={e=>setFrame(e.currentTarget.contentDocument?.getElementById('frame')??null)}/>
    {frame&&createPortal(content(site,group,index),frame)}
    <p>{group.hidden||group.rows[index]?.hidden?'Hidden on your site. Only you can see this preview.':'Section preview · Changes go live when you save.'}</p>
  </aside>;
}
