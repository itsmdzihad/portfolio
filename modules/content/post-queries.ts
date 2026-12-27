import type {PipelineStage} from 'mongoose';
import connectDB from '@/lib/mongodb';
import {PostModel} from './content.model';
import type {Post} from './content.validation';

export type FeedItem=Pick<Post,'_id'|'title'|'cover'|'alt'|'video'|'body'|'updatedAt'|'publishedAt'>;
export type WorkspacePost=Omit<Post,'body'> & {body?:string};
export const feedSize=6;
export const maxFeedPage=999;
export function feedPageNumber(raw:unknown){
 if(typeof raw!=='string'||!/^[1-9]\d*$/.test(raw))return 1;
 const page=Number(raw);
 return Number.isSafeInteger(page)&&page<=maxFeedPage?page:null;
}

// Imported timestamps may include an offset. Compare instants, not the stored strings.
const chronology:PipelineStage[]=[
 {$set:{sortDate:{$convert:{input:'$publishedAt',to:'date',onError:'$updatedAt',onNull:'$updatedAt'}}}},
 {$sort:{sortDate:-1,_id:1}},
];
const published:PipelineStage[]=[{$match:{published:true}},...chronology];
const summary={title:1,video:{$ifNull:['$video','']}};
const card={...summary,cover:{$ifNull:['$cover','']},alt:{$ifNull:['$alt','']},updatedAt:{$toString:'$updatedAt'},publishedAt:{$ifNull:['$publishedAt','']}};

export async function latestPosts(){
 await connectDB();
 return PostModel.aggregate<Pick<Post,'_id'|'title'|'video'>>([...published,{$limit:3},{$project:summary}]);
}

export async function feedPage(page:number){
 if(!Number.isInteger(page)||page<1||page>maxFeedPage)throw new RangeError('Invalid blog page.');
 await connectDB();
 // One extra post detects another page; one extra character marks truncated previews.
 const posts=await PostModel.aggregate<FeedItem>([
  ...published,{$skip:(page-1)*feedSize},{$limit:feedSize+1},
  {$project:{...card,body:{$substrCP:[{$ifNull:['$body','']},0,851]}}},
 ]);
 return {posts:posts.slice(0,feedSize),hasMore:posts.length>feedSize};
}

// Owner-only workspace: preserve metadata for global search, not the whole manuscript library.
export async function workspacePosts(editId?:string){
 await connectDB();
 return PostModel.aggregate<WorkspacePost>([
  ...chronology,{$project:{...card,version:1,published:1,createdAt:{$toString:'$createdAt'},
   body:{$cond:[{$eq:['$_id',{$literal:editId??null}]},{$ifNull:['$body','']},'$$REMOVE']},
  }},
 ]);
}
