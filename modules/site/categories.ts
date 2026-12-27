import type {Group} from './types';

export const categories:Record<string,string[]>={
  Identity:['hero','navbar','contact'],
  Career:['experience','jobs','education','highlights','awards'],
  Showcase:['work','cases','bento','directory','certificates','credentials'],
  Galleries:['terraignis','proctor','transport','aquarium'],
  'Site settings':['blog','footer','links','settings'],
};
export function grouped<T extends Pick<Group,'id'>>(groups: T[]) {
  const organized=new Map<string,T[]>();
  for(const [name,ids] of Object.entries(categories)){
    const items=ids.flatMap(id=>groups.filter(g=>g.id===id));
    if(items.length)organized.set(name,items);
  }
  const extra=groups.filter(g=>!Object.values(categories).some(ids=>ids.includes(g.id)));
  if(extra.length)organized.set('Other',extra);
  return [...organized];
}
