import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import connectDB,{disconnect} from '@/lib/mongodb';
import {PostModel} from '@/modules/content/content.model';
import {contentValidation,references} from '@/modules/content/content.validation';
import {buildLinkedInPost,linkedinMediaId,linkedinPostId,type LinkedInPost} from '@/modules/content/linkedin';
import {Media} from '@/modules/media/media.model';
import {mediaService} from '@/modules/media/media.service';

const folder=path.dirname(fileURLToPath(import.meta.url));
const mediaFolder=path.join(folder,'linkedin-media');
const mimeByExtension:Record<string,string>={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp'};

async function main(){
 await connectDB();
 const posts=JSON.parse(await readFile(path.join(folder,'linkedin-posts.json'),'utf8')) as LinkedInPost[];
 const sources=[...new Set(posts.flatMap(post=>post.media.map(media=>media.src)))];
 let uploaded=0;
 for(const src of sources){
  const id=linkedinMediaId(src);
  if(await Media.exists({_id:id}))continue;
  const filename=path.basename(src);
  const bytes=await readFile(path.join(mediaFolder,filename));
  let fileBytes:Uint8Array=new Uint8Array(bytes),name=filename,type=mimeByExtension[path.extname(filename).toLowerCase()];
  if(path.extname(filename).toLowerCase()==='.gif'){
   // The media library stores WebP images; use the first frame of the celebration GIF.
   fileBytes=new Uint8Array(await sharp(bytes).webp({quality:87}).toBuffer());
   name=filename.replace(/\.gif$/i,'.webp');
   type='image/webp';
  }
  if(!type)throw Error(`Unsupported image: ${filename}`);
  await mediaService.upload(new File([new Uint8Array(fileBytes)],name,{type}),id);
  uploaded++;
  console.log('Uploaded',filename,'→',id);
 }

 let inserted=0;
 for(const item of posts){
  const id=linkedinPostId(item.urn);
  if(await PostModel.exists({_id:id})){
   console.log('Post already exists, keeping saved version:',item.title);
   continue;
  }
  const data=contentValidation.post.parse(buildLinkedInPost(item,src=>`/api/media/${linkedinMediaId(src)}`));
  const mediaIds=references(data);
  if(await Media.countDocuments({_id:{$in:mediaIds},kind:'image',deleting:false})!==mediaIds.length)throw Error(`Missing media for ${item.urn}`);
  const time=new Date(item.publishedAt);
  await new PostModel({...data,_id:id,mediaIds,version:0,createdAt:time,updatedAt:time}).save({timestamps:false});
  inserted++;
  console.log('Added blog post:',item.publishedLabel,'—',item.title);
 }
 const ids=posts.map(post=>linkedinPostId(post.urn));
 const total=await PostModel.countDocuments({_id:{$in:ids}});
 if(total!==posts.length)throw Error(`Expected ${posts.length} LinkedIn posts, found ${total}`);
 console.log(`Imported ${inserted} new LinkedIn posts (${posts.length} total), uploaded ${uploaded} new media files.`);
}
main().catch(error=>{console.error('LinkedIn import stopped:',error instanceof Error?error.message:error);process.exitCode=1}).finally(disconnect);
