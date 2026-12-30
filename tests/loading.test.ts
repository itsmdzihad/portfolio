import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {defaults,findGroup,renderSection} from '@/modules/site/templates';
import {FeedPost} from '@/components/blog/FeedPost';
import {Story} from '@/components/blog/Story';
import {PostVideo} from '@/components/blog/PostVideo';
import {PostDetail} from '@/components/blog/PostDetail';
import {cleanVideoInput,hasPostVideo,isLinkedInUrl,linkedinEmbedUrl,normalizeVideoFields,postHasVideo,postVideoSources,postVideoSrc,youtubeId} from '@/components/blog/video';
import Dashboard from '@/components/dashboard/Dashboard';

test('owner navigation stays separate from editable portfolio fields',async()=>{
 const site=defaults();
 assert.equal(findGroup(site,'navbar').rows[0].fields.length,20);
 const {BlogNav}=await import('@/components/blog/BlogNav');
 for(const owner of [false,true]){
  for(const html of [render(renderSection('navbar',site,[],owner)),render(createElement(BlogNav,{owner}))]){
   assert.match(html,/href="\/blog"/);
   if(html.includes('aria-label="Blog navigation"')){
    assert.ok(html.includes('← Back to all posts'));
    assert.ok(html.includes('aria-label="Back to portfolio"'));
    assert.match(html,/class="nav-back-portfolio" href="\/"/);
   }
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
 const later=render(createElement(Story,{...media,showVideo:true}));
 assert.match(later,/<img [^>]*loading="lazy"/);
 assert.match(later,/<video [^>]*preload="none"/);
 assert.match(render(createElement(Story,{...media,priority:true})),/<img [^>]*fetchPriority="high"/i);
});

for(const size of [849,850,851]){
 test(`feed preview at ${size} Unicode code points`,async()=>{
  const body='😀'.repeat(size);
  const post={_id:'post',title:'Preview',body,cover:'',alt:'',video:'',youtubeVideo:'',linkedinVideo:'',publishedAt:'',updatedAt:'2025-01-01T00:00:00Z'};
  const html=render(await FeedPost({post}));
  const expected=size===851?'😀'.repeat(820)+'…':body;
  assert.ok(html.includes(`<p>${expected}</p>`));
 });
}

test('portfolio deep links reveal the current sidebar group without opening unrelated groups',()=>{
 const html=render(createElement(Dashboard,{initialPosts:[],initialProjects:[],initialFiles:[],initialSite:defaults(),initialSection:'portfolio',initialPortfolioSection:'cases'}));
 assert.equal(html.match(/<details class="studio-subnav-group" open/g)?.length,1);
 assert.equal(html.split('<details class="studio-subnav-group" open="">')[1]?.split('</summary>')[0].includes('>Showcase<'),true);
 assert.ok(html.includes('aria-label="Toggle portfolio sections" aria-expanded="true"'));
 assert.ok(html.includes('class="studio-subnav-branch"'));
 assert.match(html,/href="\/dashboard\/portfolio\/cases" aria-current="page"/);
});

test('dashboard shows the relevant placeholder while the selected tool is loading',()=>{
 for(const initialSection of ['media','portfolio','post'] as const){
  const html=render(createElement(Dashboard,{initialPosts:[],initialProjects:[],initialFiles:[],initialSite:defaults(),initialSection,initialEditor:initialSection==='post'?{kind:'post'}:undefined}));
  assert.ok(html.includes(`aria-label="Loading ${initialSection==='post'?'editor':initialSection}"`),initialSection);
 }
});

test('post videos render in a side rail, never inside feed or article cards',async()=>{
 const linkedinUrl='https://www.linkedin.com/feed/update/urn:li:activity:7532755492272607232/';
 const post={_id:'post',title:'Video post',body:'Body',cover:'/api/media/cover',alt:'Cover',video:linkedinUrl,youtubeVideo:'',linkedinVideo:'',publishedAt:'',updatedAt:'2025-01-01T00:00:00Z'};
 const feed=render(await FeedPost({post}));
 assert.match(feed,/<a class="story-cover-link" href="\/blog\/post">/);
 assert.ok(!feed.includes('<iframe'));
 assert.ok(!feed.includes('story-video-link'));
 const detail=render(await FeedPost({post,detail:true}));
 assert.match(detail,/data-detail="true"/);
 assert.equal(detail.includes('story-cover-link'),false);
 assert.ok(!detail.includes('<iframe'));
 assert.ok(!detail.includes('story-video-link'));
 const linkedin=render(createElement(PostVideo,{sources:[linkedinUrl],title:post.title}));
 assert.match(linkedin,/class="post-video-rail"/);
 assert.ok(linkedin.includes('src="https://www.linkedin.com/embed/feed/update/urn:li:activity:7532755492272607232"'));
 assert.ok(linkedin.includes('Open on LinkedIn'));
 const direct=render(createElement(PostVideo,{sources:['https://www.linkedin.com/embed/feed/update/urn:li:activity:7532755492272607232?compact=true'],title:post.title}));
 assert.ok(direct.includes('?compact=true'));
 const postLink=render(createElement(PostVideo,{sources:['https://www.linkedin.com/posts/zihad_dcam-activity-7532755492272607232-abc'],title:post.title}));
 assert.ok(postLink.includes('src="https://www.linkedin.com/embed/feed/update/urn:li:activity:7532755492272607232"'));
 const ugcShare=render(createElement(PostVideo,{sources:['https://www.linkedin.com/posts/itsmdzihad_why-i-built-dcam-a-better-way-to-share-your-ugcPost-7532755398269943808-LgZn/?utm_source=share'],title:post.title}));
 assert.ok(ugcShare.includes('src="https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7532755398269943808"'));
 const ugcIframe=render(createElement(PostVideo,{sources:['<iframe src="https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7532755398269943808?compact=1" height="399" width="504" frameborder="0" allowfullscreen=""></iframe>'],title:post.title}));
 assert.ok(ugcIframe.includes('src="https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7532755398269943808?compact=1"'));
 for(const [url,id] of [['https://youtu.be/dQw4w9WgXcQ','dQw4w9WgXcQ'],['https://www.youtube.com/watch?v=dQw4w9WgXcQ','dQw4w9WgXcQ'],['https://www.youtube.com/shorts/dQw4w9WgXcQ','dQw4w9WgXcQ'],['https://www.youtube.com/live/dQw4w9WgXcQ','dQw4w9WgXcQ']]){
  const html=render(createElement(PostVideo,{sources:[url],title:post.title}));
  assert.match(html,/class="post-video-rail"/);
  assert.ok(html.includes(`src="https://www.youtube-nocookie.com/embed/${id}"`),url);
  assert.match(html,/<iframe [^>]*title="YouTube video — Video post"/);
 }
 const file=render(createElement(PostVideo,{sources:['/api/media/video'],title:post.title}));
 assert.match(file,/<video [^>]*controls[^>]*preload="metadata"/);
 assert.equal(postVideoSrc('', 'Watch the video: [youtu.be/OaCcV0nsEO0](https://youtu.be/OaCcV0nsEO0).'),'https://youtu.be/OaCcV0nsEO0');
 assert.equal(postVideoSrc(linkedinUrl, 'Body with https://youtu.be/dQw4w9WgXcQ'),linkedinUrl);
 assert.equal(postVideoSrc('', 'No video here'),'');
 assert.equal(hasPostVideo(linkedinUrl),true);
 assert.equal(hasPostVideo('https://youtu.be/dQw4w9WgXcQ'),true);
 assert.equal(hasPostVideo('/api/media/video'),true);
 assert.equal(hasPostVideo('https://example.com/page'),false);
 const youtubeUrl='https://youtu.be/dQw4w9WgXcQ';
 const both=render(createElement(PostVideo,{sources:postVideoSources({youtubeVideo:youtubeUrl,linkedinVideo:linkedinUrl}),title:post.title}));
 assert.match(both,/post-video-rail post-video-rail--multi/);
 assert.equal((both.match(/post-video-card/g)??[]).length,2);
 assert.ok(both.indexOf('youtube-nocookie.com')<both.indexOf('linkedin.com/embed'));
 assert.deepEqual(postVideoSources({youtubeVideo:youtubeUrl,linkedinVideo:linkedinUrl}),[youtubeUrl,linkedinUrl]);
 assert.deepEqual(postVideoSources({video:linkedinUrl,youtubeVideo:youtubeUrl}),[youtubeUrl,linkedinUrl]);
 assert.deepEqual(postVideoSources({linkedinVideo:linkedinUrl}),[linkedinUrl]);
 assert.deepEqual(postVideoSources({video:'',youtubeVideo:'',linkedinVideo:'',body:'[Watch](https://youtu.be/OaCcV0nsEO0)'}),['https://youtu.be/OaCcV0nsEO0']);
 assert.equal(postHasVideo({video:'',youtubeVideo:youtubeUrl,linkedinVideo:linkedinUrl}),true);
 assert.equal(postHasVideo({video:'',youtubeVideo:'',linkedinVideo:''}),false);
 assert.deepEqual(normalizeVideoFields({video:linkedinUrl,youtubeVideo:youtubeUrl,linkedinVideo:''}),{video:'',youtubeVideo:youtubeUrl,linkedinVideo:linkedinUrl});
 assert.deepEqual(normalizeVideoFields({video:youtubeUrl,youtubeVideo:'',linkedinVideo:linkedinUrl}),{video:'',youtubeVideo:youtubeUrl,linkedinVideo:linkedinUrl});
 const embed='https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7532755398269943808?compact=1';
 const iframe=`<iframe src="${embed}" height="399" width="504" frameborder="0" allowfullscreen="" title="Embedded post"></iframe>`;
 assert.equal(cleanVideoInput(iframe),embed);
 assert.equal(linkedinEmbedUrl(iframe),embed);
 assert.equal(cleanVideoInput(`&lt;iframe src=&quot;${embed}&amp;foo=1&quot;&gt;&lt;/iframe&gt;`),`${embed}&foo=1`);
 assert.equal(linkedinEmbedUrl('https://www.linkedin.com/posts/itsmdzihad_why-i-built-dcam-a-better-way-to-share-your-ugcPost-7532755398269943808-LgZn/?utm_source=share&utm_medium=member_desktop'),'https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7532755398269943808');
 assert.equal(linkedinEmbedUrl('https://www.linkedin.com/posts/zihad_dcam-activity-7532755492272607232-abc'),'https://www.linkedin.com/embed/feed/update/urn:li:activity:7532755492272607232');
 assert.equal(linkedinEmbedUrl('https://lnkd.in/p/gRP_Uuu3'),null);
 assert.equal(isLinkedInUrl('https://lnkd.in/p/gRP_Uuu3'),true);
 assert.equal(hasPostVideo('https://lnkd.in/p/gRP_Uuu3'),true);
 assert.deepEqual(postVideoSources({linkedinVideo:iframe}),[embed]);
 assert.equal(youtubeId('https://youtu.be/t2_Q2BRzeEE?si=uZYrh6-0oL6hTpaO'),'t2_Q2BRzeEE');
 assert.equal(youtubeId('https://www.youtube.com/watch?v=t2_Q2BRzeEE&list=PLGjplNEQ1it8-0CmoljS5yeV-GlKSUEt0'),'t2_Q2BRzeEE');
 assert.equal(youtubeId('<iframe src="https://www.youtube.com/embed/t2_Q2BRzeEE"></iframe>'),'t2_Q2BRzeEE');
});

test('post detail renders the article card beside a YouTube and LinkedIn video rail',()=>{
 const post={_id:'post-detail',title:'Video post',body:'**Body**',cover:'/api/media/cover',alt:'Cover',video:'',youtubeVideo:'https://youtu.be/dQw4w9WgXcQ',linkedinVideo:'https://www.linkedin.com/feed/update/urn:li:activity:7532755492272607232/',publishedAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-02T00:00:00.000Z'};
 const html=render(createElement(PostDetail,{post,profile:{name:'Md Kawsar Ahmed Zihad',role:'Full Stack Engineer & Web Instructor',image:'/assets/avatar-hero.png'}}));
 assert.match(html,/class="blog-detail blog-detail--video"/);
 assert.ok(html.includes('Md Kawsar Ahmed Zihad'));
 const article=html.slice(html.indexOf('<article'),html.indexOf('</article>')+10);
 assert.ok(!article.includes('<iframe'));
 assert.ok(!article.includes('post-video-card'));
 const rail=html.slice(html.indexOf('<aside'));
 assert.match(rail,/youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
 assert.match(rail,/linkedin\.com\/embed\/feed\/update\/urn:li:activity:7532755492272607232/);
 assert.ok(rail.includes('YouTube video — Video post'));
 assert.ok(rail.includes('LinkedIn video — Video post'));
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
