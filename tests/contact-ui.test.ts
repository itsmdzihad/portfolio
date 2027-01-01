import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import Dashboard from '@/components/dashboard/Dashboard';
import {defaults,renderSection} from '@/modules/site/templates';

test('the public form submits privately, keeps copy controls and never launches a mail app',()=>{
 const html=renderToStaticMarkup(renderSection('contact',defaults()));
 assert.ok(html.includes('action="/api/contact"')&&html.includes('method="post"'));
 assert.ok(html.includes('role="status"')&&html.includes('data-copy="email"'));
 assert.equal(readFileSync('public/portfolio.js','utf8').includes('Opening email client'),false);
});

test('Inbox is reachable from the dashboard sidebar with its unread count',()=>{
 const html=renderToStaticMarkup(createElement(Dashboard,{initialPosts:[],initialProjects:[],initialFiles:[],initialUnread:3}));
 assert.ok(html.includes('href="/dashboard/inbox"'));
 assert.ok(html.includes('Inbox<span')&&html.includes('>3</span>'));
});
