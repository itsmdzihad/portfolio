import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import Dashboard from '@/components/dashboard/Dashboard';
import {defaults} from '@/modules/site/templates';
import {PortfolioEditor} from '@/components/dashboard/PortfolioEditor';
test('the portfolio picker groups related sections and flags the selected one',()=>{
 const html=renderToStaticMarkup(createElement(PortfolioEditor,{initialSite:defaults(),files:[],onDirty:()=>{}}));
 for(const name of ['Identity','Career','Showcase','Galleries','Site settings'])assert.ok(html.includes(`optgroup label="${name}"`),name);
 assert.ok(html.includes('aria-current="true"'));
});

test('overview has workspace search and direct editing shortcuts',()=>{
 const html=renderToStaticMarkup(createElement(Dashboard,{initialPosts:[],initialProjects:[],initialFiles:[],initialSite:defaults()}));
 for(const label of ['Search workspace','New project','New post','Recent edits','Edit profile','Certificates','Media library'])assert.ok(html.includes(label),label);
});

test('dashboard sidebar pages use URLs and portfolio sections are grouped by category',()=>{
 const html=renderToStaticMarkup(createElement(Dashboard,{initialPosts:[],initialProjects:[],initialFiles:[],initialSite:defaults()}));
 for(const href of ['/dashboard','/dashboard/portfolio','/dashboard/posts','/dashboard/projects','/dashboard/media','/dashboard/portfolio/hero','/dashboard/portfolio/cases','/dashboard/portfolio/footer'])assert.ok(html.includes(`href="${href}"`),href);
 for(const name of ['Identity','Career','Showcase','Galleries','Site settings'])assert.ok(html.includes(`>${name}<`),name);
 const categories=html.match(/<details class="studio-subnav-group"[^>]*>/g)??[];
 assert.equal(categories.length,5);
 assert.ok(categories.every(tag=>!tag.includes(' open')),'categories start collapsed');
 const posts=renderToStaticMarkup(createElement(Dashboard,{initialPosts:[],initialProjects:[],initialFiles:[],initialSite:defaults(),initialSection:'post'}));
 assert.ok(posts.includes('Write and manage your blog.'));
});
