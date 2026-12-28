export const WORKSPACE_PAGE_SIZE=8;
export const MEDIA_PAGE_SIZE=12;
export const MAX_PAGE=100000;
export type ListStatus='all'|'published'|'drafts';
export type PageResult<T>={items:T[];total:number;page:number;pageSize:number;hasMore:boolean};

export function normalizeStatus(value:unknown):ListStatus{
 return value==='published'||value==='drafts'?value:'all';
}

export function normalizePageNumber(value:unknown){
 const page=typeof value==='number'?value:typeof value==='string'&&/^[1-9]\d*$/.test(value)?Number(value):1;
 return Number.isSafeInteger(page)&&page>=1&&page<=MAX_PAGE?page:1;
}

export function normalizePageSize(value:unknown,fallback:number,max=50){
 const size=typeof value==='number'?value:fallback;
 return Number.isSafeInteger(size)&&size>=1?Math.min(size,max):fallback;
}

export function normalizeQuery(value:unknown,max=140){
 return typeof value==='string'?value.trim().slice(0,max):'';
}

export function clampPage(page:number,total:number,pageSize:number){
 const last=Math.max(1,Math.ceil(total/pageSize));
 return Math.min(Math.max(1,page),last);
}
