import mongoose,{Schema, type Model} from 'mongoose';
import { randomUUID } from 'node:crypto';
import type { PostInput,ProjectInput } from './content.validation';
export type Stored<T>=T & {_id:string,version:number,createdAt:Date,updatedAt:Date,mediaIds:string[]};
const base={_id:{type:String,default:()=>randomUUID()},title:{type:String,required:true},version:{type:Number,default:0},published:{type:Boolean,default:false},cover:{type:String,default:''},alt:{type:String,default:''},mediaIds:[String]};
const options={timestamps:true,versionKey:false} as const;
const post=new Schema<Stored<PostInput>>({...base,body:String,video:String,youtubeVideo:{type:String,default:''},linkedinVideo:{type:String,default:''},publishedAt:{type:String,default:''}},options);
const project=new Schema<Stored<ProjectInput>>({...base,description:String,category:String,stack:String,links:[{_id:false,label:String,url:String}]},options);
for(const schema of [post,project]){schema.index({published:1,updatedAt:-1});schema.index({mediaIds:1})}
post.index({published:1,publishedAt:-1});
export const PostModel:Model<Stored<PostInput>>=mongoose.models.Post||mongoose.model('Post',post);
export const ProjectModel:Model<Stored<ProjectInput>>=mongoose.models.Project||mongoose.model('Project',project);
