import type {ReactNode} from 'react';

export function Placeholder({label,children,className=''}:{label:string,children:ReactNode,className?:string}){
 return <div role="status" aria-label={`Loading ${label}`} className={`placeholder-layout ${className}`}>
  <div aria-hidden="true">{children}</div>
 </div>;
}

export function Lines({count=3}:{count?:number}){
 return <div className="placeholder-lines">{Array.from({length:count},(_,i)=><span key={i}/>)}</div>;
}

export function BlogSkeleton({detail=false}:{detail?:boolean}){
 return <Placeholder label={detail?'article':'blog'} className="placeholder-blog">
  {!detail&&<><span className="placeholder-heading"/><Lines count={1}/></>}
  <div className="blog-card">
   <div className="placeholder-author"><span/><Lines count={2}/></div>
   <span className="placeholder-title"/>
   <span className="placeholder-cover"/>
   <Lines count={4}/>
  </div>
 </Placeholder>;
}

export function PanelSkeleton({panel}:{panel:'media'|'editor'|'portfolio'|'workspace'}){
 return <Placeholder label={panel} className={`placeholder-panel placeholder-${panel}`}>
  <span className="placeholder-title"/>
  {panel==='media'||panel==='workspace'?<div className="placeholder-grid">
   {Array.from({length:panel==='media'?6:3},(_,i)=><span key={i}/>)}
  </div>:<span className="placeholder-toolbar"/>}
  {panel!=='media'&&<div className="placeholder-form"><Lines count={5}/><Lines count={3}/></div>}
 </Placeholder>;
}
