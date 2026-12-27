import {contentValidation,idSchema,references} from '@/modules/content/content.validation';
export function legacyPost(row:Record<string,unknown>){
 const data=contentValidation.post.parse({...row,published:row.published===1});
 const time=new Date(Number(row.updated));
 return {...data,_id:idSchema.parse(row.id),mediaIds:references(data),createdAt:time,updatedAt:time,version:0};
}
