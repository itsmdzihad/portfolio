import {useEffect,useRef,type ReactNode} from 'react';
import {BriefcaseBusiness,Check,ChevronRight,EyeOff,GraduationCap,Plus} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {imageSource} from '@/modules/site/templates';
import type {Group,Row} from '@/modules/site/types';

const singular:Record<string,string>={jobs:'job',education:'education',awards:'highlight',credentials:'certificate',cases:'case study',bento:'project',links:'link'};
export const childSections:Record<string,string[]>={
  experience:['jobs','education'],work:['cases','bento'],highlights:['awards'],certificates:['credentials'],footer:['links'],
};

export function rowName(row:Row){
  const text=row.fields.find(f=>f.kind==='text'&&f.value.trim());
  return text?.value.trim()||'Untitled';
}

type Props={group:Group;active?:number;select:(index:number)=>void;create:()=>void;children?:ReactNode};
export function PortfolioEntries({group,active,select,create,children}:Props){
  const list=useRef<HTMLDivElement>(null);
  const kind=singular[group.id]??(group.label.startsWith('Gallery · ')?'image':'item');
  const Icon=group.id==='jobs'?BriefcaseBusiness:group.id==='education'?GraduationCap:null;
  useEffect(()=>{
    const box=list.current,entry=box?.querySelector<HTMLElement>('[aria-pressed=true]');
    if(!box||!entry)return;
    const top=entry.offsetTop,bottom=top+entry.offsetHeight;
    if(top<box.scrollTop)box.scrollTop=top;
    else if(bottom>box.scrollTop+box.clientHeight)box.scrollTop=bottom-box.clientHeight;
  },[active,group.id]);
  return <div className="entry-collection">
    <div className="entry-collection-bar">
      <h3>{group.label} <span>{group.rows.length}</span></h3>
      {children}
      <Button size="sm" variant="outline" disabled={!group.templates.length||group.rows.length>=60} onClick={create}>
        <Plus/>{`Add ${kind}`}
      </Button>
    </div>
    <div ref={list} className="entry-list" role="group" aria-label={`${group.label} entries`}>
      {!group.rows.length&&<p>No entries yet.</p>}
      {group.rows.map((row,i)=>{
        const name=rowName(row);
        const subtitle=Icon?row.fields[1]?.value:row.fields.find(f=>f.label==='Description'||f.label==='Link URL')?.value;
        const image=row.fields.find(f=>f.kind==='image')?.value;
        const selected=active===i;
        return <button type="button" key={i} aria-pressed={active===undefined?undefined:selected} onClick={()=>select(i)}>
          {image&&/^(?:https:\/\/|\/(?![\/\\]))/i.test(image)?
            <img src={imageSource(image)} alt="" loading="lazy" referrerPolicy="no-referrer"/>:
            <span className="entry-icon">{Icon?<Icon size={16}/>:i+1}</span>}
          <span className="entry-caption"><strong>{name==='Untitled'?`New ${kind}`:name}</strong>
            {subtitle&&<small>{subtitle}</small>}
          </span>
          {row.hidden&&<><EyeOff size={15}/><span className="sr-only">(hidden)</span></>}
          {selected?<Check size={16}/>:<ChevronRight size={15}/>}
        </button>;
      })}
    </div>
  </div>;
}
