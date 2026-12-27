export type Field = {label:string,kind:'text'|'url'|'image'|'email',value:string,inline?:{length:number;suffix:string}};
export type Row = {template:number,fields:Field[],hidden?:boolean};
export type Group = {id:string,label:string,hidden:boolean,repeatable:boolean,rows:Row[],templates:Row[]};
export type Site = {version:number,groups:Group[]};
export type SiteIndex = {groups:(Pick<Group,'id'|'label'|'hidden'> & {rows?:Row[]})[]};
