import z from 'zod';
export const idSchema=z.uuid();
export const revision=z.object({_id:idSchema,version:z.number().int().nonnegative()});
export const httpsUrl=z.url({protocol:/^https$/}).max(2048);
const mediaPath=z.string().regex(/^\/api\/media\/[\da-f-]{36}$/i);
const base=z.object({title:z.string().trim().min(1,'Enter a title').max(180),published:z.boolean(),cover:z.union([z.literal(''),mediaPath]).default(''),alt:z.string().trim().max(240).default('')});
const post=base.extend({body:z.string().max(100000).default(''),video:z.union([z.literal(''),mediaPath,httpsUrl]).default(''),youtubeVideo:z.union([z.literal(''),httpsUrl]).default(''),linkedinVideo:z.union([z.literal(''),httpsUrl]).default(''),publishedAt:z.union([z.iso.datetime({offset:true}),z.literal('')]).default('')}).refine(p=>!!(p.body.trim()||p.video||p.youtubeVideo||p.linkedinVideo||p.cover),'Add text, an image or a video');
const project=base.extend({description:z.string().trim().min(1,'Enter a description').max(1400),category:z.enum(['devops','fullstack','ai']),stack:z.string().trim().max(100).default(''),links:z.array(z.object({label:z.string().trim().min(1).max(50),url:httpsUrl})).max(8).default([])});
export const contentValidation={post,project};
export type PostInput=z.output<typeof post>;
export type ProjectInput=z.output<typeof project>;
export type Revision=z.output<typeof revision>;
export type RecordInfo=Revision & {updatedAt:string,createdAt:string};
export type Post=PostInput & RecordInfo;
export type Project=ProjectInput & RecordInfo;
export type Entry=Post|Project;
export type Kind='post'|'project';
export const mediaUrl=(id:string)=>`/api/media/${id}`;
export function references(input:PostInput|ProjectInput){
 const text=[input.cover,...('body' in input?[input.video,input.youtubeVideo,input.linkedinVideo,input.body]:[])].join(' ');
 return Array.from(new Set(Array.from(text.matchAll(/\/api\/media\/([a-f0-9-]{36})/ig),m=>idSchema.parse(m[1]))));
}
