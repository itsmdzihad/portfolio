import {DatabaseSync} from 'node:sqlite';
import {existsSync} from 'node:fs';
import connectDB,{disconnect} from '@/lib/mongodb';
import {cloud} from '@/lib/cloudinary';
import {PostModel,ProjectModel} from '@/modules/content/content.model';
import {contentValidation,idSchema} from '@/modules/content/content.validation';
import {Media} from '@/modules/media/media.model';
import {mediaService} from '@/modules/media/media.service';
import {legacyPost} from './legacy';
import projects from './projects.json';
async function main(){
 await connectDB();
 if(existsSync('portfolio.sqlite')){
 const db=new DatabaseSync('portfolio.sqlite',{readOnly:true});
 try{
 for(const row of db.prepare('SELECT id,data FROM images').all()){
 const id=idSchema.parse(row.id);
 if(!await Media.exists({_id:id})){
 const image=new File([new Uint8Array(row.data as Uint8Array)],'Portfolio image.webp',{type:'image/webp'});
 await mediaService.upload(image,id);
 }
 const item=await Media.findById(id).orFail();
 const info=await cloud().api.resource(item.publicId,{type:'authenticated',resource_type:'image'});
 if(info.public_id!==item.publicId||info.bytes!==item.bytes)throw Error('Image verification failed');
 console.log('Cloudinary image verified',id);
 }
 for(const row of db.prepare('SELECT * FROM posts').all()){
 const post=legacyPost(row);
 if(await Media.countDocuments({_id:{$in:post.mediaIds}})!==post.mediaIds.length)throw Error('Missing asset');
 if(!await PostModel.exists({_id:post._id}))await new PostModel(post).save({timestamps:false});
 const stored=await PostModel.findById(post._id).orFail();
 console.log('Post found, body matches:',stored.body===post.body);
 }
 }finally{db.close()}
 }
 for(const [i,item] of projects.entries()){
 const data=contentValidation.project.parse(item);
 const time=new Date(Date.now()-1000*i);
 if(!await ProjectModel.exists({_id:item._id}))await new ProjectModel({...data,_id:item._id,createdAt:time,updatedAt:time}).save({timestamps:false});
 }
 console.log('Projects verified:',await ProjectModel.countDocuments({_id:{$in:projects.map(p=>p._id)}}));
}
main().catch(e=>{console.error('Migration stopped:',e.name,e.http_code||e.code||'Check configuration');process.exitCode=1}).finally(disconnect);
