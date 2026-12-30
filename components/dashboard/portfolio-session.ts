import type {Site} from '@/modules/site/types';

const key='studio:portfolio:session';
export type Positions=Record<string,number>;

// A tab owns its unpublished edits. Don't share them with another editor tab.
export function readSession(site:Site){
 const raw=sessionStorage.getItem(key);
 if(!raw)return;
 const data=JSON.parse(raw);
 if(data.version!==site.version)return;
 const positions:Positions={};
 for(const {id} of site.groups){
  const index=data.positions?.[id];
  if(Number.isInteger(index)&&index>=0)positions[id]=index;
 }
 return {positions,draft:data.draft as unknown};
}
export function storeSession(site:Site,positions:Positions,dirty:boolean){
 const draft=dirty?{version:site.version,groups:site.groups.map(({id,hidden,rows})=>({
  id,hidden,rows:rows.map(({template,hidden,fields})=>({template,hidden,fields:fields.map(({value})=>({value}))})),
 }))}:undefined;
 sessionStorage.setItem(key,JSON.stringify({version:site.version,positions,draft}));
}
export function clearSession(){
 try{sessionStorage.removeItem(key)}catch{}
}
