import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import mongoose from 'mongoose';
import {postService,projectService} from '@/modules/content/content.service';
import {mediaService,prepareUpload} from '@/modules/media/media.service';
import {Media} from '@/modules/media/media.model';
import connectDB,{disconnect} from '@/lib/mongodb';
process.env.DB_URL='mongodb://127.0.0.1:27017';process.env.DB_NAME=`portfolio_test_${randomUUID().replaceAll('-','')}`;
test('only published content makes an asset visible and both drafts and projects protect it from deletion',async t=>{
t.after(async()=>{if(mongoose.connection.name===process.env.DB_NAME) await mongoose.connection.dropDatabase();await disconnect()});
const id=randomUUID(),cover=`/api/media/${id}`;
await assert.rejects(postService.create({title:'Missing image',cover,published:true}));
await Media.create({_id:id,publicId:`zihad-portfolio/${id}`,name:'cover.webp',kind:'image',format:'webp',bytes:512});
const draft=await postService.create({title:'Inline',body:`![photo](${cover})`,published:false});
assert.equal(await mediaService.isPublic(id),false);await assert.rejects(mediaService.remove(id),/in use/i);
const entry=await projectService.create({title:'Work',description:'Demo',category:'fullstack',cover,published:true});assert.equal(await mediaService.isPublic(id),true);
await postService.remove(draft._id,draft.version);await assert.rejects(mediaService.remove(id),/in use/i);
const hidden=await projectService.update({...entry,title:'New title',published:false});assert.equal(await mediaService.isPublic(id),false);assert.equal((await projectService.list()).length,0);
await projectService.remove(hidden._id,hidden.version);assert.equal((await projectService.list(true)).length,0);
});
test('rejects invalid links and unsupported uploads',async()=>{
await assert.rejects(postService.create({title:'Bad',video:'not a url',published:true}));
await assert.rejects(prepareUpload(new File(['sample'],'broken.png',{type:'image/png'})));
await assert.rejects(prepareUpload(new File(['text'],'test.txt',{type:'text/plain'})));
});
test('retrying a completed upload reuses the saved file without touching Cloudinary',async t=>{
 await connectDB();
 t.after(async()=>{if(mongoose.connection.name===process.env.DB_NAME)await mongoose.connection.dropDatabase();await disconnect()});
 const id=randomUUID();
 const asset={_id:id,name:'renamed.webp',kind:'image' as const,format:'webp',bytes:512};
 await Media.create({...asset,publicId:`zihad-portfolio/${id}`});
 assert.deepEqual(await mediaService.completeUpload({id,name:'original.webp',kind:'image'}),asset);
 assert.deepEqual(await mediaService.list(),[asset]);
});
test('direct upload signing checks file metadata before contacting Cloudinary',async()=>{
await assert.rejects(mediaService.signUpload({name:'huge.png',kind:'image',size:9*1024**2,type:'image/png'}),/up to 8 MB/);
await assert.rejects(mediaService.signUpload({name:'notes.txt',kind:'video',size:12,type:'text/plain'}),/Choose a JPEG/);
});

test('media library paginates, filters and searches on the server',async t=>{
 await connectDB();
 t.after(async()=>{if(mongoose.connection.name===process.env.DB_NAME)await mongoose.connection.dropDatabase();await disconnect()});
 for(let i=0;i<15;i++){
  const id=randomUUID();
  await Media.create({_id:id,publicId:`zihad-portfolio/${id}`,name:`asset-${String(i).padStart(2,'0')}.webp`,kind:i%3===0?'video':'image',format:i%3===0?'mp4':'webp',bytes:100+i});
 }
 const first=await mediaService.page({page:1});
 const second=await mediaService.page({page:2});
 assert.equal(first.total,15);assert.equal(first.items.length,12);assert.equal(first.hasMore,true);
 assert.equal(second.items.length,3);assert.equal(second.hasMore,false);
 assert.equal(new Set([...first.items,...second.items].map(item=>item._id)).size,15);
 const images=await mediaService.page({page:1,query:'asset-1',kind:'image'});
 assert.ok(images.total>=1);assert.ok(images.items.every(item=>item.kind==='image'&&item.name.includes('asset-1')));
 const none=await mediaService.page({query:'no-such-file'});
 assert.equal(none.total,0);assert.deepEqual(none.items,[]);
 assert.equal(await mediaService.count(),15);
});
