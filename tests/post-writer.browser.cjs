// Exercise the actual form in Chrome, with all server actions disconnected.
// Run npm run test:writer against a local production preview to include its CSS.
const assert = require('node:assert/strict');
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const path = require('node:path');
const base = process.env.STUDIO_ORIGIN || 'http://localhost:3017';
const body = Array.from({length:230},(_,i)=>`Paragraph ${i+1} — লেখার পরীক্ষা and more text.`).join('\n\n');
async function bundle() {
  const result = await build({write:false,bundle:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
    import {createRoot} from 'react-dom/client';
    import {EntryEditor} from './components/dashboard/EntryEditor';
    const root=createRoot(document.getElementById('test'));
    const profile={name:'Md Kawsar Ahmed Zihad',role:'Full Stack Engineer & Web Instructor',image:'/assets/avatar-hero.png'};
    window.openPost=(body,options={})=>root.render(<EntryEditor key={++window.count} kind="post" initialMode={options.initialMode} profile={profile}
      entry={body?{title:'Test article',body,alt:'',cover:'',video:'',youtubeVideo:'',linkedinVideo:'',published:false,publishedAt:''}:undefined}
      files={[{kind:'image',_id:'877e6cef-2c21-41c3-ac61-552f10f34531',format:'png',name:'Example',bytes:1024}]}
      onFiles={()=>{}} onClose={()=>{}} onSaved={()=>{}}/>);
    window.count=0;window.openPost(${JSON.stringify(body)});
  `},plugins:[{name:'disable-writes',setup(b){
    b.onResolve({filter:/^@\/actions\/dashboard$/},()=>({path:'disabled',namespace:'test'}));
    b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:`
      function disabled(){throw Error('Writes disabled')}
      export async function saveEntry(kind,value){window.submitted=value;return {success:false,message:'Writes disabled'}}
      export {disabled as saveFile,disabled as signFileUpload,disabled as completeFileUpload,disabled as renameFile,disabled as deleteFile};
      export async function listMediaPage(){return {success:true,data:{items:[],total:0,page:1,pageSize:12,hasMore:false}}}
      export async function searchWorkspace(){return {success:true,data:{posts:[],projects:[],files:[]}}}` }));
  }}]});
  return result.outputFiles[0].text;
}
async function check(browser,script,width){
  const p=await browser.newPage({viewport:{width,height:900}});
  p.setDefaultTimeout(5000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,150))});
  await p.goto(base+'/dashboard');
  const styles=await p.evaluate(()=>Array.from(document.styleSheets,s=>s.href).filter(Boolean));
  await p.route('**/api/media/**',r=>r.fulfill({path:'public/assets/avatar-hero.png',contentType:'image/png'}));
  await p.setContent(`<html data-theme="dark"><head>${styles.map(href=>`<link rel="stylesheet" href="${href}">`).join('')}</head><body><main id="test" class="mx-auto max-w-6xl px-4 sm:px-8 py-7 sm:py-10"></main></body></html>`);
  await p.evaluate(()=>window.process={env:{}});
  if(process.env.WRITER_SOURCE)for(const file of ['app/story.css','app/dashboard/writer.css'])await p.addStyleTag({path:file});
  await p.addScriptTag({content:script});
  const button=(name)=>p.getByRole('button',{name,exact:true});
  const mode=(name)=>p.getByRole('tab',{name,exact:true});
  const live=p.locator('[contenteditable=true][aria-label="Post body"]');
  const raw=p.getByRole('textbox',{name:'Raw Markdown',exact:true});
  const shot=async name=>{
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow at ${width} in ${name}`);
    if(process.env.WRITER_SCREENSHOTS)await p.screenshot({path:path.join(process.env.WRITER_SCREENSHOTS,`writer-${width}-${name}.png`)});
  };
  await p.getByLabel('Post body',{exact:true}).waitFor();
  await p.evaluate(()=>document.fonts.ready);
  assert.equal(await live.count(),1,'Live should be editable by default');
  assert.equal(await mode('Live').getAttribute('aria-selected'),'true');
  await shot('long');
  await live.evaluate(el=>{
    el.focus({preventScroll:true});const node=el.querySelectorAll('p')[6];
    node.scrollIntoView({block:'center'});const selection=window.getSelection();
    selection.setBaseAndExtent(node.firstChild,0,node.firstChild,11);
    document.dispatchEvent(new Event('selectionchange'));
  });
  await p.waitForTimeout(80);
  const scroll=()=>live.evaluate(el=>[window.scrollY,el.parentElement.scrollTop,el.scrollTop]);
  const position=await scroll();
  for(const [label,tag] of [['Bold','strong'],['Heading 2','h2']]){
    await button(label).click();await live.locator(tag).filter({hasText:'Paragraph 7'}).first().waitFor();
    await p.waitForTimeout(100);
    assert.deepEqual(await scroll(),position,`selection jumped after ${label}`);
    assert.equal(await p.evaluate(()=>window.getSelection().toString()),'Paragraph 7');
  }
  console.log(width,'long post: scroll + selection stable',position);
  await live.evaluate(el=>{
    el.focus({preventScroll:true});const node=el.querySelectorAll('p')[80];
    node.scrollIntoView({block:'center'});const selection=window.getSelection();
    selection.setBaseAndExtent(node.firstChild,0,node.firstChild,13);
    document.dispatchEvent(new Event('selectionchange'));
  });
  await p.waitForTimeout(120);
  const deepLive=()=>p.evaluate(()=>[Math.round(scrollY),Math.round(document.querySelector('.writer-scroll').scrollTop),getSelection().toString()]);
  const liveCenter=await deepLive();
  for(const label of ['Bold','Heading 2']){
    await button(label).click();await p.waitForTimeout(120);
    assert.deepEqual(await deepLive(),liveCenter,`deep live jumped after ${label}`);
  }
  console.log(width,'deep live: scroll + selection stable',liveCenter);
  await mode('Markdown').click();assert.match(await raw.inputValue(),/## \*\*Paragraph 7\*\*/);
  await raw.evaluate(el=>{el.focus({preventScroll:true});el.setSelectionRange(0,11);el.scrollTop=0});
  const sourcePosition=await raw.evaluate(el=>[scrollY,el.scrollTop]);
  for(const tool of ['Bold','Heading 2']){
    await button(tool).click();await p.waitForTimeout(120);
    assert.deepEqual(await raw.evaluate(el=>[scrollY,el.scrollTop]),sourcePosition,`Markdown jumped after ${tool}`);
    assert.equal(await raw.evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd)),'Paragraph 1');
  }
  assert((await raw.inputValue()).startsWith('## **Paragraph 1**'));
  console.log(width,'source toolbar: scroll + selection stable',sourcePosition);
  await raw.evaluate(el=>{el.focus({preventScroll:true});const i=el.value.indexOf('Paragraph 100');el.setSelectionRange(i,i+13);el.scrollTop=el.scrollHeight/2});
  const deepRaw=()=>raw.evaluate(el=>[Math.round(scrollY),Math.round(el.scrollTop),el.value.slice(el.selectionStart,el.selectionEnd)]);
  const sourceCenter=await deepRaw();
  for(const tool of ['Bold','Heading 2']){
    await button(tool).click();await p.waitForTimeout(120);
    assert.deepEqual(await deepRaw(),sourceCenter,`deep Markdown jumped after ${tool}`);
  }
  console.log(width,'deep source: scroll + selection stable',sourceCenter);
  await raw.fill('## Worked example\n\n**প্রথম ধাপ** and `code`');
  const side=p.getByRole('region',{name:'Markdown preview'});
  await side.locator('strong').filter({hasText:'প্রথম ধাপ'}).waitFor();
  await shot('source');
  await mode('Live').click();await live.locator('h2').filter({hasText:'Worked example'}).waitFor();
  await live.click();await p.keyboard.press('Control+a');
  await live.evaluate(el=>{
    const data=new DataTransfer();data.setData('text/plain','## Hello বাংলা\n\nThis is **bold** and *italic*.\n\n- One\n- Two\n\n> Keep writing.');
    el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
  });
  await live.locator('h2').filter({hasText:'Hello বাংলা'}).waitFor();
  assert.equal(await live.locator('li').count(),2);assert.equal(await live.locator('strong').innerText(),'bold');
  assert.equal(await live.locator('blockquote').innerText(),'Keep writing.');
  assert(!((await live.innerText()).includes('**')));
  await shot('live');
  await mode('Preview').click();await p.locator('.writer-post-preview .blog-card .story strong').filter({hasText:'bold'}).waitFor();
  await p.locator('.writer-post-preview .blog-card h1').filter({hasText:'Test article'}).waitFor();
  assert.ok(await p.locator('.writer-post-preview .blog-card').innerText().then(text=>text.includes('Md Kawsar Ahmed Zihad')));
  await mode('Live').click();await live.click();await p.keyboard.press('Control+End');
  await button('Image').click();await button('Use image').click();await live.getByRole('img',{name:'Example'}).waitFor();
  await button('Save draft').click();await p.waitForFunction(()=>Boolean(window.submitted));
  const submitted=await p.evaluate(()=>window.submitted);
  assert.equal(submitted.published,false);assert.match(submitted.body,/\*\*bold\*\*/);assert.match(submitted.body,/!\[Example\]\(\/api\/media\//);
  await p.evaluate(()=>{document.documentElement.dataset.theme='light';window.openPost('')});
  await p.getByPlaceholder('Give your post a title').waitFor();await live.waitFor();await shot('empty');
  await p.getByLabel('Title',{exact:true}).fill('My post');
  await live.click();await p.keyboard.type('## A heading');await p.keyboard.press('Enter');
  await p.keyboard.type('A sentence about ');await p.keyboard.press('Control+b');await p.keyboard.type('Tiptap');await p.keyboard.press('Control+b');
  await live.locator('h2').filter({hasText:'A heading'}).waitFor();await live.locator('strong').filter({hasText:'Tiptap'}).waitFor();
  await button('Undo').click();await button('Redo').click();await live.locator('strong').filter({hasText:'Tiptap'}).waitFor();
  await button('Link').click();await p.getByLabel('Link URL').fill('https://example.org');await button('Apply link').click();
  await live.locator('a[href="https://example.org"]').waitFor();
  await button('Cover & video').click();
  await p.getByLabel('YouTube video',{exact:true}).fill('https://youtu.be/dQw4w9WgXcQ');
  await p.getByLabel('LinkedIn video',{exact:true}).fill('<iframe src="https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7532755398269943808?compact=1" height="399" width="504" frameborder="0" allowfullscreen="" title="Embedded post"></iframe>');
  assert.equal(await p.getByLabel('LinkedIn video',{exact:true}).inputValue(),'https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7532755398269943808?compact=1');
  await button('Cover & video').click();
  await mode('Preview').click();
  const rail=p.locator('.writer-post-preview .post-video-rail');
  await rail.waitFor();
  const cards=rail.locator('.post-video-card');
  assert.equal(await cards.count(),2);
  assert.match(await cards.nth(0).locator('iframe').getAttribute('src'),/youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  assert.match(await cards.nth(1).locator('iframe').getAttribute('src'),/linkedin\.com\/embed\/feed\/update\/urn:li:ugcPost:7532755398269943808\?compact=1/);
  assert.equal(await p.locator('.writer-post-preview .blog-card iframe, .writer-post-preview .blog-card video').count(),0);
  assert.ok(await rail.evaluate(el=>el.closest('.blog-card')===null),'video rail must sit outside the article card');
  const cardBox=await p.locator('.writer-post-preview .blog-card').boundingBox();
  const railBox=await rail.boundingBox();
  if(width>=1120)assert.ok(railBox.x>=cardBox.x+cardBox.width,`video rail should sit beside the card at ${width}`);
  else assert.ok(railBox.y>=cardBox.y+cardBox.height,`video rail should stack below the card at ${width}`);
  await shot('preview-videos');
  await mode('Markdown').click();assert.match(await raw.inputValue(),/\*\*Tiptap\*\*/);
  await p.evaluate(()=>window.submitted=null);await button('Publish').click();await p.waitForFunction(()=>Boolean(window.submitted));
  assert.deepEqual(await p.evaluate(()=>[window.submitted.title,window.submitted.published,window.submitted.youtubeVideo,window.submitted.linkedinVideo]),['My post',true,'https://youtu.be/dQw4w9WgXcQ','https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7532755398269943808?compact=1']);
  assert.equal(await p.evaluate(()=>window.submitted.video),'');
  await p.evaluate(()=>window.openPost('Preview mode body.',{initialMode:'preview'}));
  assert.equal(await mode('Preview').getAttribute('aria-selected'),'true');
  await p.locator('.writer-post-preview .blog-card h1').filter({hasText:'Test article'}).waitFor();
  assert.deepEqual(errors,[]);console.log(width,'Markdown paste, split view, preview, media, draft payload and light theme OK');
  await p.close();
}
(async()=>{const script=await bundle();const browser=await chromium.launch({channel:'chrome'});try{for(const width of [1440,390])await check(browser,script,width)}finally{await browser.close()}})().catch(error=>{console.error(error);process.exitCode=1});
