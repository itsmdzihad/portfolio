import test from 'node:test';import assert from 'node:assert/strict';import mongoose from 'mongoose';import {randomUUID} from 'node:crypto';
import {postService,projectService} from '../modules/content/content.service';
import {disconnect} from '../lib/mongodb';
process.env.DB_URL='mongodb://127.0.0.1:27017';
process.env.DB_NAME=`portfolio_test_${randomUUID().replaceAll('-','')}`;
test('a draft stays out of the feed and the permalink until published, stale writes fail',async t=>{
 t.after(async()=>{if(mongoose.connection.name===process.env.DB_NAME) await mongoose.connection.dropDatabase();await disconnect()});
 const draft=await postService.create({title:'কেমন আছো',body:'**Markdown**',published:false});
 assert.equal(await postService.getPublished(draft._id),null);assert.equal((await postService.list()).length,0);assert.equal((await postService.list(true)).length,1);
 const live=await postService.update({...draft,published:true});
 assert.equal((await postService.getPublished(live._id))?.body,draft.body);assert.equal((await postService.list()).length,1);
 await assert.rejects(postService.update({...draft,title:'stale'}));
 const hidden=await postService.update({...live,published:false});assert.equal((await postService.list()).length,0);
 await postService.remove(hidden._id,hidden.version);assert.equal((await postService.list(true)).length,0);
});
test('posts keep original publish dates and sort by them',async t=>{
 t.after(async()=>{if(mongoose.connection.name===process.env.DB_NAME) await mongoose.connection.dropDatabase();await disconnect()});
 const older=await postService.create({title:'Older original',body:'Old',published:true,publishedAt:'2023-05-28T04:34:33.134Z'});
 const newer=await postService.create({title:'Newer original',body:'New',published:true,publishedAt:'2026-12-14T07:30:28.956Z'});
 assert.equal(older.publishedAt,'2023-05-28T04:34:33.134Z');
 assert.deepEqual((await postService.list()).map(post=>post.title),['Newer original','Older original']);
 const edited=await postService.update({...older,title:'Older edited'});
 assert.equal(edited.publishedAt,'2023-05-28T04:34:33.134Z');
 assert.equal((await postService.getPublished(edited._id))?.title,'Older edited');
 const fresh=await postService.create({title:'Updated today',body:'Fresh',published:true});
 assert.equal(fresh.publishedAt,'');
 assert.deepEqual((await postService.list()).map(post=>post.title),['Updated today','Newer original','Older edited']);
});
