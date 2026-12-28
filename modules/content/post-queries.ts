import type {PipelineStage} from 'mongoose';
import connectDB from '@/lib/mongodb';
import {escapeRegex} from '@/lib/search';
import {clampPage,normalizePageNumber,normalizePageSize,normalizeQuery,normalizeStatus,WORKSPACE_PAGE_SIZE,type PageResult} from '@/lib/pagination';
import {PostModel} from './content.model';
import type {Post} from './content.validation';

export type FeedItem=Pick<Post,'_id'|'title'|'cover'|'alt'|'video'|'youtubeVideo'|'linkedinVideo'|'body'|'updatedAt'|'publishedAt'>;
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
const videos={video:{$ifNull:['$video','']},youtubeVideo:{$ifNull:['$youtubeVideo','']},linkedinVideo:{$ifNull:['$linkedinVideo','']}};
const summary={title:1,...videos};
const card={...summary,cover:{$ifNull:['$cover','']},alt:{$ifNull:['$alt','']},updatedAt:{$toString:'$updatedAt'},publishedAt:{$ifNull:['$publishedAt','']}};

export async function latestPosts(){
 await connectDB();
 return PostModel.aggregate<Pick<Post,'_id'|'title'|'video'|'youtubeVideo'|'linkedinVideo'>>([...published,{$limit:3},{$project:summary}]);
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

// Owner-only workspace list: only one page of summaries leaves the database.
export async function workspacePostsPage(options:{page?:unknown;pageSize?:unknown;status?:unknown;query?:unknown;sort?:unknown}={}):Promise<PageResult<WorkspacePost>>{
 await connectDB();
 const requested=normalizePageNumber(options.page);
 const pageSize=normalizePageSize(options.pageSize,WORKSPACE_PAGE_SIZE);
 const status=normalizeStatus(options.status);
 const query=normalizeQuery(options.query);
 const match:Record<string,unknown>={};
 if(status==='published')match.published=true;
 else if(status==='drafts')match.published=false;
 if(query)match.title={$regex:escapeRegex(query),$options:'i'};
 const order=(options.sort==='updated'?[{$sort:{updatedAt:-1,_id:1}} as PipelineStage]:chronology);
 const run=async(page:number)=>{
  const [result]=await PostModel.aggregate<{items:WorkspacePost[];total:Array<{count:number}>}>([
   {$match:match},
   {$facet:{
    items:[...order,{$skip:(page-1)*pageSize},{$limit:pageSize},{$project:{...card,version:1,published:1,createdAt:{$toString:'$createdAt'}}}] as unknown as PipelineStage.FacetPipelineStage[],
    total:[{$count:'count'}],
   }},
  ]);
  return {items:result?.items??[],total:result?.total[0]?.count??0};
 };
 let page=requested;
 let data=await run(page);
 if(!data.total)return {items:[],total:0,page:1,pageSize,hasMore:false};
 const actual=clampPage(page,data.total,pageSize);
 if(actual!==page){page=actual;data=await run(page)}
 return {items:data.items,total:data.total,page,pageSize,hasMore:page*pageSize<data.total};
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
