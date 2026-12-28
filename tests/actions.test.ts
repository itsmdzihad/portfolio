import assert from 'node:assert/strict'; import test from 'node:test';
import {saveEntry,deleteEntry,saveFile,signFileUpload,completeFileUpload,deleteFile,renameFile,listPostsPage,listProjectsPage,listMediaPage,searchWorkspace} from '@/actions/dashboard';
test('owner actions fail closed without a sign-in',async()=>{
 for(const operation of [saveEntry('post',{}),deleteEntry('project',{_id:'x',version:1}),saveFile(new FormData()),signFileUpload({name:'a.png',kind:'image',size:10,type:'image/png'}),completeFileUpload({id:'00000000-0000-0000-0000-000000000000',name:'a.png',kind:'image'}),deleteFile('x'),renameFile('x','other'),listPostsPage({page:1}),listProjectsPage({page:1}),listMediaPage({page:1}),searchWorkspace('x')]){
 const result=await operation;assert.equal(result.success,false);
 }
});
