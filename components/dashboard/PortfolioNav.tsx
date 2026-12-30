import {useId,type MouseEvent} from 'react';
import {Award,BadgeCheck,BookOpen,BriefcaseBusiness,ChevronDown,ContactRound,EyeOff,FileText,FolderGit2,Globe2,GraduationCap,Image,Images,Layers,LayoutGrid,Link2,Medal,PanelBottom,PanelTop,Settings2,SlidersHorizontal,SquareMenu,Trophy,UserRound} from 'lucide-react';
import type {SiteIndex} from '@/modules/site/types';

const icons:Record<string,typeof Globe2>={
 Identity:UserRound,Career:BriefcaseBusiness,Showcase:LayoutGrid,Galleries:Images,'Site settings':Settings2,
 hero:ContactRound,navbar:SquareMenu,contact:Link2,experience:PanelTop,jobs:BriefcaseBusiness,education:GraduationCap,
 highlights:Trophy,awards:Medal,work:Layers,cases:BookOpen,bento:LayoutGrid,directory:FolderGit2,certificates:Award,
 credentials:BadgeCheck,blog:FileText,footer:PanelBottom,links:Link2,settings:SlidersHorizontal,
};
export type SectionStatus={changed:boolean;hidden:boolean;count?:number};

type Props={
 families:[string,SiteIndex['groups']][];
 active?:string;
 status:Record<string,SectionStatus>;
 open:boolean;
 toggle:()=>void;
 expanded:Set<string>;
 toggleGroup:(name:string)=>void;
 navigate:(event:MouseEvent,id?:string)=>void;
};

export function PortfolioNav({families,active,status,open,toggle,expanded,toggleGroup,navigate}:Props){
 const id=useId();
 return <>
  <div className="studio-portfolio-link" data-active={!!active}>
   <a href="/dashboard/portfolio" onClick={event=>navigate(event)}><Globe2 size={17}/>Portfolio
    {Object.values(status).some(g=>g.changed)&&<span className="studio-nav-dot" title="Unpublished changes"/>}
   </a>
   <button type="button" aria-label="Toggle portfolio sections" aria-expanded={open} aria-controls={id} onClick={toggle}><ChevronDown size={16}/></button>
  </div>
  <div className="studio-subnav" id={id} data-open={open} inert={!open}>
   <div>{families.map(([name,items])=>{
    const Icon=icons[name]??Layers;
    return <details className="studio-subnav-group" key={name} open={expanded.has(name)}>
     <summary className="studio-subnav-category" onClick={event=>{event.preventDefault();toggleGroup(name)}}>
      <Icon size={17}/><span>{name}</span><ChevronDown size={16}/>
     </summary>
     <div className="studio-subnav-branch">{items.map(group=>{
      const Symbol=icons[group.id]??Image;
      const meta=status[group.id];
      const hidden=meta?.hidden??group.hidden;
      const label=group.label.replace(/^Gallery · /,'');
      return <a key={group.id} href={`/dashboard/portfolio/${group.id}`} aria-current={active===group.id?'page':undefined}
       className="studio-subnav-link" onClick={event=>navigate(event,group.id)} title={group.label} aria-label={label!==group.label?group.label:undefined}>
       <Symbol size={15}/><span>{label}</span>
       {hidden&&<EyeOff size={14} aria-label="Hidden"/>}
       {meta?.changed?<i className="studio-nav-dot" aria-hidden="true" title="Unpublished changes"/>:meta?.count!==undefined&&<small aria-hidden="true">{meta.count}</small>}
      </a>;
     })}</div>
    </details>;
   })}</div>
  </div>
 </>;
}
