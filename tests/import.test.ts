import test from 'node:test';import assert from 'node:assert/strict';import projects from '@/scripts/projects.json';import {contentValidation,idSchema} from '@/modules/content/content.validation';import {legacyPost} from '@/scripts/legacy';
test('imports the original portfolio directory and preserves article URLs and dates',()=>{
 assert.equal(projects.length,9);for(const item of projects){idSchema.parse(item._id);contentValidation.project.parse(item)}
 const old={id:projects[0]._id,title:'Title',body:'Hello',published:1,video:'',updated:Date.now()};const doc=legacyPost(old);assert.equal(doc._id,old.id);assert.equal(doc.published,true);assert.equal(doc.updatedAt.getTime(),old.updated);
});
