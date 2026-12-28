import assert from 'node:assert/strict';import test from 'node:test';
import {createElement} from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import Dashboard from '@/components/dashboard/Dashboard';
import {Story} from '@/components/blog/Story';
test('the owner has a new post action, a project directory, a media library and a meaningful empty state',()=>{
 const output=renderToStaticMarkup(createElement(Dashboard,{initialPosts:[],initialProjects:[],initialFiles:[]}));
 for(const text of ['New post','Projects','Media library','No posts'])assert(output.includes(text),text);
});
test('preview formats Markdown and renders uploaded video with playback controls',()=>{
 const output=renderToStaticMarkup(createElement(Story,{body:'**বাংলা**',video:'/api/media/test',cover:'',alt:'',showVideo:true}));
 assert.match(output,/<strong>বাংলা/);assert.match(output,/<video[^>]*controls/);
});
