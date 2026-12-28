import {escapeRegex} from '@/lib/search';
import {normalizeQuery} from '@/lib/pagination';
import connectDB from '@/lib/mongodb';
import {PostModel,ProjectModel} from './content.model';
import {Media} from '@/modules/media/media.model';

export type WorkspaceSearchResult={
 posts:Array<{_id:string;title:string}>;
 projects:Array<{_id:string;title:string}>;
 files:Array<{_id:string;name:string}>;
};

export async function findWorkspace(term:unknown):Promise<WorkspaceSearchResult>{
 const query=normalizeQuery(term);
 if(!query)return {posts:[],projects:[],files:[]};
 await connectDB();
 const pattern={$regex:escapeRegex(query),$options:'i'};
 const [posts,projects,files]=await Promise.all([
  PostModel.find({title:pattern}).select('_id title').sort({updatedAt:-1,_id:1}).limit(5).lean<Array<{_id:string;title:string}>>(),
  ProjectModel.find({title:pattern}).select('_id title').sort({updatedAt:-1,_id:1}).limit(5).lean<Array<{_id:string;title:string}>>(),
  Media.find({deleting:false,name:pattern}).select('_id name').sort({createdAt:-1,_id:1}).limit(5).lean<Array<{_id:string;name:string}>>(),
 ]);
 return {
  posts:posts.map(({_id,title})=>({_id,title})),
  projects:projects.map(({_id,title})=>({_id,title})),
  files:files.map(({_id,name})=>({_id,name})),
 };
}
