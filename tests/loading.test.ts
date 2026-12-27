import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {defaults,findGroup,renderSection} from '@/modules/site/templates';
import {FeedPost} from '@/components/blog/FeedPost';
import {Story} from '@/components/blog/Story';
import Dashboard from '@/components/dashboard/Dashboard';

test('owner navigation stays separate from editable portfolio fields',async()=>{
 const site=defaults();
 assert.equal(findGroup(site,'navbar').rows[0].fields.length,20);
 const {BlogNav}=await import('@/components/blog/BlogNav');
 for(const owner of [false,true]){
  for(const html of [render(renderSection('navbar',site,[],owner)),render(createElement(BlogNav,{owner}))]){
   assert.match(html,/href="\/blog"/);
   assert.equal((html.match(/href="\/dashboard"/g)??[]).length,owner?1:0);
   assert.equal(html.includes('Dashboard'),owner);
  }
 }
});

test('portfolio and blog load visible images first and defer offscreen assets',()=>{
 const site=defaults();
 const hero=render(renderSection('hero',site));
 assert.match(hero,/<img [^>]*fetchPriority="high"/i);
 const images=render(renderSection('work',site)).match(/<img [^>]*>/g)??[];
 assert.ok(images.length>0);
 for(const image of images)assert.match(image,/loading="lazy"/);
 const media={body:'',alt:'cover',cover:'/cover.jpg',video:'/api/media/video'};
 const later=render(createElement(Story,media));
 assert.match(later,/<img [^>]*loading="lazy"/);
 assert.match(later,/<video [^>]*preload="none"/);
 assert.match(render(createElement(Story,{...media,priority:true})),/<img [^>]*fetchPriority="high"/i);
});

for(const size of [849,850,851]){
 test(`feed preview at ${size} Unicode code points`,async()=>{
  const body='😀'.repeat(size);
  const post={_id:'post',title:'Preview',body,cover:'',alt:'',video:'',publishedAt:'',updatedAt:'2025-01-01T00:00:00Z'};
  const html=render(await FeedPost({post}));
  const expected=size===851?'😀'.repeat(820)+'…':body;
  assert.ok(html.includes(`<p>${expected}</p>`));
 });
}

test('portfolio deep links reveal the current sidebar group without opening unrelated groups',()=>{
 const html=render(createElement(Dashboard,{initialPosts:[],initialProjects:[],initialFiles:[],initialSite:defaults(),initialSection:'portfolio',initialPortfolioSection:'cases'}));
 assert.equal(html.match(/<details class="studio-subnav-group" open/g)?.length,1);
 assert.match(html,/<details class="studio-subnav-group" open=""><summary[^>]*>Showcase</);
 assert.match(html,/href="\/dashboard\/portfolio\/cases" aria-current="page"/);
});

test('dashboard shows the relevant placeholder while the selected tool is loading',()=>{
 for(const initialSection of ['media','portfolio','post'] as const){
  const html=render(createElement(Dashboard,{initialPosts:[],initialProjects:[],initialFiles:[],initialSite:defaults(),initialSection,initialEditor:initialSection==='post'?{kind:'post'}:undefined}));
  assert.ok(html.includes(`aria-label="Loading ${initialSection==='post'?'editor':initialSection}"`),initialSection);
 }
});

test('feed covers open their post and YouTube or LinkedIn videos embed on detail pages',async()=>{
 const post={_id:'post',title:'Video post',body:'Body',cover:'/api/media/cover',alt:'Cover',video:'https://www.linkedin.com/feed/update/urn:li:activity:7532755492272607232/',publishedAt:'',updatedAt:'2025-01-01T00:00:00Z'};
 const feed=render(await FeedPost({post}));
 assert.match(feed,/<a class="story-cover-link" href="\/blog\/post">/);
 assert.ok(feed.includes('Watch video on LinkedIn'));
 assert.ok(!feed.includes('<iframe'));
 const linkedin=render(createElement(Story,{body:'',cover:'',alt:'',video:post.video}));
 assert.ok(linkedin.includes('src="https://www.linkedin.com/embed/feed/update/urn:li:activity:7532755492272607232"'));
 assert.ok(linkedin.includes('Open on LinkedIn'));
 const direct=render(createElement(Story,{body:'',cover:'',alt:'',video:'https://www.linkedin.com/embed/feed/update/urn:li:activity:7532755492272607232?compact=true'}));
 assert.ok(direct.includes('src="https://www.linkedin.com/embed/feed/update/urn:li:activity:7532755492272607232?compact=true"'));
 const postLink=render(createElement(Story,{body:'',cover:'',alt:'',video:'https://www.linkedin.com/posts/zihad_dcam-activity-7532755492272607232-abc'}));
 assert.ok(postLink.includes('src="https://www.linkedin.com/embed/feed/update/urn:li:activity:7532755492272607232"'));
 const youtube=render(createElement(Story,{body:'',cover:'',alt:'',video:'https://youtu.be/dQw4w9WgXcQ'}));
 assert.ok(youtube.includes('src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"'));
});

test('blog routes keep real 404 status instead of streaming a parent loading shell',()=>{
 assert.equal(existsSync('app/loading.tsx'),false);
 assert.equal(existsSync('app/blog/[id]/loading.tsx'),false);
 assert.equal(existsSync('app/blog/(feed)/loading.tsx'),false);
});

test('route loading states announce progress without exposing links or private content',async()=>{
 for(const {default:Loading} of [await import('@/app/(home)/loading'),await import('@/app/dashboard/loading')]){
  const html=render(createElement(Loading));
  assert.match(html,/role="status" aria-label="Loading /);
  assert.doesNotMatch(html,/href=|<img |<video /);
 }
});
