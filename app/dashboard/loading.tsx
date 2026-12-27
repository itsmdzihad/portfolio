import {Lines,PanelSkeleton} from '@/components/Loading';

export default function Loading(){
 return <div className="placeholder-dashboard">
  <div aria-hidden="true" className="placeholder-sidebar"><Lines count={2}/><Lines count={6}/></div>
  <div><div aria-hidden="true" className="placeholder-header"/><PanelSkeleton panel="workspace"/></div>
 </div>;
}
