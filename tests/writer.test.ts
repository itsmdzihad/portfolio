import assert from 'node:assert/strict';
import test from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Story} from '@/components/blog/Story';
import {references} from '@/modules/content/content.validation';
import {parseBody,serializeBody,looksLikeMarkdown,sourceFormat} from '@/components/dashboard/writer';

const media='877e6cef-2c21-41c3-ac61-552f10f34531';
const src=`/api/media/${media}`;
const post={cover:'',video:'',youtubeVideo:'',linkedinVideo:'',title:'Example',alt:'',published:false,publishedAt:''};
test('live edits survive Markdown storage and public rendering',()=>{
  const text=`## বাংলা\n\nHello **world** and _more_.\n\n![File](${src})\n\nAn ![inline](${src}) picture.\n\n> Quote\n\n- A\n- B\n\n\`\`\`js\nconst n = 1\n\`\`\`\n\n~~old~~\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n- [x] Done`;
  const body=serializeBody(parseBody(text));
  const html=renderToStaticMarkup(createElement(Story,{...post,body}));
  for(const fragment of ['<h2>বাংলা</h2>','<strong>world','<em>more','<blockquote>','<li>A','language-js','<del>old','<table>','type="checkbox"'])assert.ok(html.includes(fragment),fragment);
  assert.equal(html.match(/<img /g)?.length,2);
  assert.deepEqual(references({...post,body}),[media]);
  assert.equal(serializeBody(parseBody('')),'');
});
test('detects Markdown pastes without converting ordinary code or names',()=>{
  for(const value of ['## Intro','**Bold**','*Italic*','- First','[docs](https://example.org)','> quote','```ts\ncode\n```','1. One','`word`','~~old~~'])assert.ok(looksLikeMarkdown(value),value);
  for(const value of ['বাংলা লেখা','user_name_here','3 * 4 * 5'])assert.equal(looksLikeMarkdown(value),false,value);
});
test('raw toolbar keeps the selected range and applies headings at the start of the line',()=>{
  assert.deepEqual(sourceFormat('One two',4,7,'Bold'),{body:'One **two**',from:6,to:9});
  assert.deepEqual(sourceFormat('One **two**',6,9,'Bold'),{body:'One two',from:4,to:7});
  assert.deepEqual(sourceFormat('abc\nOne two',8,11,'Heading 2'),{body:'abc\n## One two',from:11,to:14});
  assert.deepEqual(sourceFormat('abc\n## One two',11,14,'Heading 2'),{body:'abc\nOne two',from:8,to:11});
  assert.deepEqual(sourceFormat('abc\n# One two',9,12,'Heading 2'),{body:'abc\n## One two',from:10,to:13});
  assert.deepEqual(sourceFormat('abc\n### One two',11,14,'Heading 2'),{body:'abc\n## One two',from:10,to:13});
  assert.deepEqual(sourceFormat('One **two**',4,11,'Bold'),{body:'One two',from:4,to:7});
});
