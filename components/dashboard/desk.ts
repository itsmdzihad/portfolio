export function visibleEntries<T extends {title:string,published:boolean}>(items:T[],query:string,filter:string){
 return items.filter(item=>item.title.toLowerCase().includes(query.toLowerCase().trim())&&(filter==='all'||(filter==='published')===item.published));
}
export function formatText(body:string,start:number,end:number,before:string,after:string){
 return body.slice(0,start)+before+body.slice(start,end)+after+body.slice(end);
}
export const dateLabel=(date:string)=>new Date(date).toLocaleDateString('en-GB',{year:'numeric',month:'short',day:'numeric',timeZone:'Asia/Dhaka'});
