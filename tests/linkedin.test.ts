import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import postsJson from '@/scripts/linkedin-posts.json';
import {Story} from '@/components/blog/Story';
import {buildLinkedInPost,escapeLinkedInText,linkedinMediaId,linkedinPostId,type LinkedInPost} from '@/modules/content/linkedin';
import {formatPostDate,postDateLabel} from '@/modules/content/post-date';
import {contentValidation,idSchema,references} from '@/modules/content/content.validation';
import {fromDateTimeLocal,toDateTimeLocal} from '@/components/dashboard/datetime';

const posts=postsJson as unknown as LinkedInPost[];
const mediaUrl=(src:string)=>`/api/media/${linkedinMediaId(src)}`;
const rendered=(body:string)=>renderToStaticMarkup(createElement(Story,{body,cover:'',alt:'',video:''}));

test('LinkedIn source data contains all 24 posts, original timestamps and local media',async()=>{
 assert.equal(posts.length,24);
 assert.equal(new Set(posts.map(post=>post.urn)).size,24);
 assert.equal(new Set(posts.map(post=>post.title)).size,24);
 assert.equal(new Set(posts.map(post=>linkedinPostId(post.urn))).size,24);
 for(const post of posts){
  assert.ok(post.title.length>0&&post.title.length<=180);
  assert.ok(post.permalink.startsWith('https://www.linkedin.com/'));
  assert.equal(formatPostDate(post.publishedAt),post.publishedLabel);
  idSchema.parse(linkedinPostId(post.urn));
 }
 const times=posts.map(post=>Date.parse(post.publishedAt));
 assert.deepEqual(times,[...times].sort((a,b)=>b-a));
 assert.equal(posts[0].publishedLabel,'Dec 14, 2026 · 1:30 PM');
 assert.equal(posts.at(-1)?.publishedLabel,'May 28, 2023 · 10:34 AM');
 const sources=[...new Set(posts.flatMap(post=>post.media.map(media=>media.src)))];
 assert.equal(sources.length,29);
 for(const src of sources){
  idSchema.parse(linkedinMediaId(src));
  const bytes=await readFile(path.join('scripts','linkedin-media',path.basename(src)));
  assert.ok(bytes.length>0,src);
 }
});

test('LinkedIn posts become valid blog posts with cover, inline media, attribution and source links',()=>{
 let covers=0,inlineImages=0;
 for(const item of posts){
  const input=contentValidation.post.parse(buildLinkedInPost(item,mediaUrl));
  const ids=references(input);
  assert.equal(input.published,true);
  assert.equal(input.title,item.title);
  assert.equal(input.publishedAt,item.publishedAt);
  assert.equal(input.video,item.video?item.permalink:'');
  assert.ok(input.body.includes(item.permalink));
  if(item.repostFrom)assert.ok(input.body.includes(`*${item.repostFrom}*`));
  if(item.media.length){
   covers++;
   assert.equal(input.cover,mediaUrl(item.media[0].src));
   assert.equal(input.alt,item.media[0].alt);
   assert.equal(input.body.match(/!\[[^\]]*\]\(\/api\/media\//g)?.length??0,item.media.length-1);
   inlineImages+=item.media.length-1;
  }else{
   assert.equal(input.cover,'');
   assert.equal(input.video,'');
  }
  assert.equal(ids.length,item.media.length);
  for(const id of ids)idSchema.parse(id);
  for(const link of item.externalLinks.filter(url=>!item.text.includes(url)))assert.ok(input.body.includes(link));
 }
 assert.equal(covers,16);
 assert.equal(inlineImages,13);
 assert.equal(posts.filter(post=>post.video).length,7);
 assert.equal(posts.filter(post=>post.repostFrom).length,6);
});

test('LinkedIn plain text stays literal Markdown while links and line breaks still work',()=>{
 const body=escapeLinkedInText('# Heading\n\n- not a list\n\n**not bold** and _not italic_\nhttps://example.com/a_b\nGit hooks: https://example.com/x');
 const html=rendered(body);
 assert.match(html,/<br\/>/);
 assert.ok(html.includes('# Heading'));
 assert.ok(html.includes('- not a list'));
 assert.ok(html.includes('**not bold** and _not italic_'));
 assert.ok(html.includes('href="https://example.com/a_b"'));
 assert.ok(html.includes('href="https://example.com/x"'));
 assert.ok(!html.includes('<h1'));
 assert.ok(!html.includes('<strong'));
 assert.ok(!html.includes('<em'));
 assert.ok(!html.includes('<ul'));
 const first=contentValidation.post.parse(buildLinkedInPost(posts[0],mediaUrl));
 const firstHtml=rendered(first.body);
 assert.ok(firstHtml.includes('#CiscoPacketTracer #Networking'));
 assert.ok(!firstHtml.includes('<h1'));
 assert.ok(firstHtml.includes('href="'+posts[0].permalink+'"'));
 const repost=contentValidation.post.parse(buildLinkedInPost(posts[17],mediaUrl));
 assert.ok(rendered(repost.body).includes('<em>Reposted from HM Nayem</em>'));
});

test('blog dates use the original publish timestamp and editor date input round-trips',()=>{
 assert.equal(postDateLabel({publishedAt:'2026-12-14T07:30:28.956Z',updatedAt:'2020-01-01T00:00:00.000Z'}),'Dec 14, 2026 · 1:30 PM');
 assert.equal(postDateLabel({updatedAt:'2026-12-27T12:14:37.931Z'}),'Dec 27, 2026 · 6:14 PM');
 const iso='2026-12-14T07:30:00.000Z';
 assert.equal(fromDateTimeLocal(toDateTimeLocal(iso)),iso);
 assert.equal(toDateTimeLocal(''),'');
 assert.equal(fromDateTimeLocal(''),'');
});
