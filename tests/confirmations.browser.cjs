// npm run test:confirmations — real dashboard, local build CSS, no live writes.
const assert = require('node:assert/strict');
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const path = require('node:path');
const base = process.env.STUDIO_ORIGIN || 'http://localhost:3017';

async function bundle() {
  const result = await build({write:false,bundle:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},
    stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client';
      import Dashboard from './components/dashboard/Dashboard';
      import {defaults} from './modules/site/templates';
      const root=createRoot(document.getElementById('test'));
      let count=0;
      window.actions=[];
      window.openStudio=(section,editing=false,part='credentials')=>root.render(<Dashboard key={++count}
        initialSection={section} initialSite={defaults()} initialPortfolioSection={part}
        initialEditor={editing?{kind:section}:undefined} navigate={href=>window.actions.push(href)}
        initialPosts={[{_id:'one',title:'My post',video:'',youtubeVideo:'',linkedinVideo:'',updatedAt:'2026-02-01'}]} initialProjects={[]}
        initialFiles={[{kind:'image',_id:'two',format:'png',name:'Photo',bytes:1024}]} />);
    `},plugins:[{name:'offline',setup(b){
      b.onResolve({filter:/^(@\/actions\/dashboard|next-auth\/react)$/},()=>({path:'offline',namespace:'test'}));
      b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:`
        function disabled(){throw Error('Writes disabled')}
        export {disabled as saveSite,disabled as saveEntry,disabled as signFileUpload,disabled as completeFileUpload,disabled as renameFile};
        export async function listPostsPage(){return {success:true,data:{items:[],total:0,page:1,pageSize:8,hasMore:false}}}
        export async function listProjectsPage(){return {success:true,data:{items:[],total:0,page:1,pageSize:8,hasMore:false}}}
        export async function listMediaPage(){return {success:true,data:{items:[],total:0,page:1,pageSize:12,hasMore:false}}}
        export async function searchWorkspace(){return {success:true,data:{posts:[],projects:[],files:[]}}}
        export async function signOut(){window.actions.push('signout');throw Error('Offline')}
        export async function deleteFile(id){window.actions.push(id);return {success:false,message:'File in use'}}
        export async function deleteEntry(kind,{_id}){window.actions.push(_id);return {success:true}}
      `}));
    }}]});
  return result.outputFiles[0].text;
}

async function check(browser,script,width) {
  const page=await browser.newPage({viewport:{width,height:860}});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('dialog',async dialog=>{errors.push(`Native ${dialog.type()}`);await dialog.dismiss()});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/dashboard');
  const styles=await page.evaluate(()=>Array.from(document.styleSheets,s=>s.href).filter(Boolean));
  await page.route('**/api/**',r=>r.abort());
  await page.setContent(`<html data-theme="dark"><head>${styles.map(href=>`<link rel="stylesheet" href="${href}">`).join('')}</head><body><div id="test"></div></body></html>`);
  await page.evaluate(()=>window.process={env:{}});
  if(process.env.STUDIO_SOURCE)for(const name of ['workspace','portfolio-editor'])await page.addStyleTag({path:`app/dashboard/${name}.css`});
  await page.addScriptTag({content:script});
  const button=name=>page.getByRole('button',{name,exact:true});
  const modal=page.getByRole('alertdialog');
  const actions=()=>page.evaluate(()=>window.actions);
  const screenshot=async name=>{
    if(!process.env.STUDIO_SHOTS)return;
    await page.evaluate(()=>Promise.allSettled(document.getAnimations().map(animation=>animation.finished)));
    await page.screenshot({path:path.join(process.env.STUDIO_SHOTS,`${name}-${width}.png`)});
  };
  async function checkAlert(title){
    assert.deepEqual(errors,[]);
    await page.getByRole('alertdialog',{name:title}).waitFor();
    assert.equal(await modal.count(),1);
    assert(await modal.evaluate(el=>el.contains(document.activeElement)&&document.activeElement?.dataset.variant==='outline'));
    assert(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth));
  }
  await page.evaluate(()=>window.openStudio('portfolio'));
  const items=page.getByRole('group',{name:'Certificate cards entries'}).getByRole('button');
  await items.first().waitFor({state:'attached'});
  const count=await items.count();
  async function remove(){
    await page.getByLabel('Item actions').click();
    await button('Remove item 1').click();
    await checkAlert('Remove item?');
  }
  await remove();
  await screenshot('remove');
  await page.keyboard.press('Control+k');
  assert.equal(await page.getByRole('combobox').count(),0);
  await page.keyboard.press('Escape');
  await modal.waitFor({state:'hidden'});
  assert.equal(await items.count(),count);
  await remove();
  await button('Remove item').click();
  assert.equal(await items.count(),count-1);
  await button('Discard').click();
  await checkAlert('Discard portfolio changes?');
  await button('Keep editing').click();
  assert.equal(await items.count(),count-1);
  await button('Discard').click();
  await button('Discard changes').click();
  assert.equal(await items.count(),count);
  assert.deepEqual(await actions(),[]);
  assert.deepEqual(errors,[]);
  console.log(width,'portfolio removal and discard: cancel, Escape and confirm OK');
  await page.evaluate(()=>window.openStudio('portfolio',false,'experience'));
  await button('Add job').waitFor();
  await page.evaluate(()=>window.scrollTo(0,0));
  await screenshot('experience');
  const section=page.getByLabel('Select section');
  const organization=page.getByLabel('Organization',{exact:true});
  await button('Add job').click();
  await organization.waitFor();
  assert.equal(await organization.inputValue(),'');
  assert.equal(await organization.evaluate(el=>el===document.activeElement),true);
  assert.equal(await section.inputValue(),'jobs');
  await organization.fill('Studio draft');
  await page.getByLabel('Title',{exact:true}).fill('Engineer');
  await screenshot('employment');
  if(width<820)await button('Preview').click();
  await page.frameLocator('iframe').getByText('Studio draft').waitFor();
  if(width<820)await button('Edit').click();
  await section.selectOption('education');
  await button('Add education').click();
  await organization.fill('Studio academy');
  await section.selectOption('jobs');
  assert.equal(await organization.inputValue(),'Studio draft');
  await page.evaluate(()=>window.openStudio('portfolio',false,'education'));
  await page.getByRole('button',{name:/Studio academy/}).waitFor();
  assert.equal(await organization.inputValue(),'Studio academy');
  await section.selectOption('jobs');
  assert.equal(await organization.inputValue(),'Studio draft');
  if(width<1024)await button('Open navigation').click();
  const nav=page.getByRole('navigation');
  await nav.getByText('Showcase',{exact:true}).click();
  await nav.getByRole('link',{name:'Case studies'}).waitFor();
  await screenshot('sidebar');
  const sidebar=page.locator('aside:visible, [data-slot="sheet-content"]:visible').filter({has:nav});
  const metrics=await sidebar.evaluate(el=>{
    const style=getComputedStyle(el);
    return {scrollbar:style.scrollbarWidth,overflow:style.overflowY,extra:el.scrollHeight-el.clientHeight,
      gutter:el.offsetWidth-el.clientWidth-parseFloat(style.borderRightWidth)-parseFloat(style.borderLeftWidth)};
  });
  console.log(width,'expanded navigation',metrics);
  assert.ok(metrics.extra>0);
  assert.equal(metrics.overflow,'auto');
  assert.equal(metrics.gutter,0);
  assert.equal(metrics.scrollbar,'none');
  await nav.hover({position:{x:12,y:14}});
  await page.mouse.wheel(0,120);
  await page.waitForFunction(el=>el.scrollTop>0,await sidebar.elementHandle());
  await nav.getByRole('link',{name:'Education',exact:true}).click();
  await button('Add education').waitFor();
  assert.equal(await organization.inputValue(),'Studio academy');
  await page.goBack();
  await page.getByRole('button',{name:/Studio draft/}).waitFor();
  assert.equal(await organization.inputValue(),'Studio draft');
  await button('Discard').click();await button('Discard changes').click();
  await page.evaluate(()=>window.openStudio('portfolio',false,'jobs'));
  await button('Add job').waitFor();
  assert.equal(await page.getByRole('button',{name:/Studio draft/}).count(),0);
  assert.deepEqual(errors,[]);
  console.log(width,'job and education: create, preview, switch, restore, Back, discard OK');
  await page.evaluate(()=>window.openStudio('project',true));
  await page.getByRole('heading',{name:'New project'}).waitFor();
  const title=page.getByLabel('Title',{exact:true});
  await title.fill('Unsaved project');
  await button('Back to list').click();
  await checkAlert('Discard unsaved changes?');
  await button('Keep editing').click();
  await modal.waitFor({state:'hidden'});
  assert.equal(await title.inputValue(),'Unsaved project');
  await button('Back to list').click();
  await button('Discard changes').click();
  await modal.waitFor({state:'hidden'});
  assert.deepEqual(await actions(),['/dashboard/projects']);
  assert.deepEqual(errors,[]);
  console.log(width,'entry editor discard: custom dialog cancel and confirm OK');
  await page.evaluate(()=>{window.actions=[];document.documentElement.dataset.theme='light';window.openStudio('media')});
  await button('Delete file').click();
  await checkAlert('Delete file?');
  await button('Cancel').click();
  assert.deepEqual(await actions(),[]);
  await button('Delete file').click();
  await button('Delete permanently').click();
  await modal.getByRole('alert').filter({hasText:'File in use'}).waitFor();
  await screenshot('media-error');
  await button('Cancel').click();
  await button('Delete file').click();
  assert.equal(await modal.getByRole('alert').count(),0);
  await page.keyboard.press('Escape');
  assert.deepEqual(await actions(),['two']);
  assert.deepEqual(errors,[]);
  console.log(width,'file deletion: cancels safely and preserves failed action in dialog');
  await page.close();
}

(async()=>{
  const script=await bundle();
  const browser=await chromium.launch({channel:'chrome',ignoreDefaultArgs:['--hide-scrollbars']});
  try{for(const width of [1440,390])await check(browser,script,width)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
