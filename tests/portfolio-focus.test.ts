import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {PortfolioEditor,editGroup} from '@/components/dashboard/PortfolioEditor';
import {defaults,findGroup,renderSection} from '@/modules/site/templates';
import {validateSite} from '@/modules/site/site.validation';

function view(id:string){
 const site=defaults();site.groups.sort((a,b)=>Number(b.id===id)-Number(a.id===id));
 return renderToStaticMarkup(createElement(PortfolioEditor,{initialSite:site,files:[],onDirty:()=>{}}));
}
test('portfolio focuses one credential with a live preview and one set of item tools',()=>{
 const html=view('credentials');
 assert.ok(html.includes('Live preview'));
 assert.equal(html.match(/aria-label="Duplicate item/g)?.length,1);
 assert.ok(html.includes('Select item'));
 assert.ok(!html.includes('aria-label="Portfolio sections"'));
});
test('short fields use inputs, image paths stay in disclosure controls',()=>{
 const html=view('hero');
 assert.ok(html.includes('Image URL'));
 assert.match(html,/<input[^>]*value="Md Kawsar Ahmed Zihad"/);
 assert.ok(html.includes('Biography'));
});
test('certificate thumbnails and the full-size viewer use the same safe local path',()=>{
 const site=defaults(),cards=findGroup(site,'credentials');
 cards.rows=[cards.rows[1]];
 const path=cards.rows[0].fields[1].value;
 site.groups=[cards,...site.groups.filter(g=>g!==cards)];
 const editor=renderToStaticMarkup(createElement(PortfolioEditor,{initialSite:site,files:[],onDirty:()=>{}}));
 const page=renderToStaticMarkup(renderSection('certificates',site));
 const expected=path.replaceAll('&','%26');
 assert.ok(editor.includes(`src="${expected}"`));
 assert.ok(page.includes(`src="${expected}"`)&&page.includes(`data-img="${expected}"`));
 assert.equal(cards.rows[0].fields[1].value,path);
});
test('a formatted paragraph edits as a single field without breaking saved templates',()=>{
 const html=view('cases');
 assert.equal(html.match(/>Description<\/label>/g)?.length,1);
 assert.ok(html.includes('and **Ignish**, a data-grounded AI assistant.'));
 const site=defaults(),original=findGroup(site,'cases');
 const value='নতুন **লেখা** <script> আর **তথ্য**।';
 const edited=editGroup(original,{type:'field',index:0,field:2,value});
 site.groups[site.groups.indexOf(original)]=edited;
 const saved=validateSite(JSON.parse(JSON.stringify(site)));
 const page=renderToStaticMarkup(renderSection('work',saved));
 assert.ok(page.includes('নতুন <strong>লেখা</strong> &lt;script&gt; আর <strong>তথ্য</strong>।'));
 assert.ok(!page.includes('a data-grounded AI assistant.'));
 assert.deepEqual(edited.rows[0].fields.slice(5),original.rows[0].fields.slice(5));
 assert.equal(original.rows[0].fields[3].value,'Ignish');
});
