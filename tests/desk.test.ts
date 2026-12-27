import {test} from 'node:test';import assert from 'node:assert/strict';import {visibleEntries,formatText} from '@/components/dashboard/desk';
test('search draft and published items independently',()=>{
const data=[{title:'কোড',published:true},{title:'React Basics',published:false}];
assert.deepEqual(visibleEntries(data,'কো','published'),[data[0]]);assert.equal(visibleEntries(data,'react','published').length,0);assert.equal(visibleEntries(data,' REACT ','drafts').length,1);
});
test('editor preserves the text around the selection',()=>{assert.equal(formatText('one two',4,7,'**','**'),'one **two**')});
