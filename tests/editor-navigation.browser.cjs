// Run with node tests/editor-navigation.browser.cjs. No server or live actions.
const assert = require('node:assert/strict');
const { before, after, test } = require('node:test');
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const home = 'https://studio.test/dashboard';
let browser, script;

before(async () => {
  const result = await build({
    write:false, bundle:true, jsx:'automatic', define:{'process.env.NODE_ENV':'"production"'},
    stdin:{loader:'tsx', resolveDir:process.cwd(), contents:`
      import {createRoot} from 'react-dom/client';
      import {DashboardRoute} from './components/dashboard/Dashboard';
      const root = createRoot(document.getElementById('test'));
      const groups = ['intro','details'].map(id=>({id,label:id,rows:[{template:0,fields:[{label:id,kind:'text',value:''}]}]}));
      function render(){
        const [section,child] = location.pathname.split('/').slice(2);
        const kind = section==='posts'?'post':section==='projects'?'project':undefined;
        root.render(<DashboardRoute key={location.pathname} initialSection={kind??section}
          initialEditor={kind&&child?{kind}:undefined} initialPortfolioSection={child}
          initialPosts={[]} initialProjects={[]} initialFiles={[]} initialSite={{version:1,groups}}/>);
      }
      // Simulate Next's same-document navigation, not Dashboard's full-load fallback.
      window.router = {push(href){ history.pushState(null,'',href); render(); }};
      render();
    `},
    plugins:[{name:'offline', setup(b){
      b.onResolve({filter:/^(next\/(navigation|link)|next-auth\/react|@\/actions\/dashboard)$/},args=>({path:args.path,namespace:'fixture'}));
      b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:`
        export default 'a'; export const useRouter = ()=>window.router;
        function disabled(){throw Error('Writes disabled')}
        export {disabled as signOut,disabled as saveSite,disabled as saveEntry,disabled as deleteEntry,
          disabled as signFileUpload,disabled as completeFileUpload,disabled as deleteFile,disabled as renameFile};
        export async function listPostsPage(){return {success:true,data:{items:[],total:0,page:1,pageSize:8,hasMore:false}}}
        export async function listProjectsPage(){return {success:true,data:{items:[],total:0,page:1,pageSize:8,hasMore:false}}}
        export async function listMediaPage(){return {success:true,data:{items:[],total:0,page:1,pageSize:12,hasMore:false}}}
        export async function searchWorkspace(){return {success:true,data:{posts:[],projects:[],files:[]}}}
      `}));
    }}],
  });
  script = result.outputFiles[0].text;
  browser = await chromium.launch({channel:'chrome'});
});
after(()=>browser?.close());

for (const section of ['post','project','portfolio']) {
  test(`Back warns once before leaving a dirty ${section} editor`, async t => {
    const page = await browser.newPage();
    t.after(()=>page.close());
    page.setDefaultTimeout(5000);
    await page.route('**/*', route => {
      if (route.request().resourceType()==='document') return route.fulfill({contentType:'text/html',body:'<div id="test"></div><script src="/fixture.js"></script>'});
      if (route.request().url()==='https://studio.test/fixture.js') return route.fulfill({contentType:'text/javascript',body:script});
      return route.abort();
    });
    const dialogs = [];
    page.on('dialog', dialog=>{ dialogs.push(dialog.type()); return dialog.accept(); });
    await page.goto(home);
    const portfolio = section==='portfolio';
    if (portfolio) await page.getByRole('link',{name:'Portfolio',exact:true}).click();
    else await page.getByRole('button',{name:`New ${section}`,exact:true}).click();
    const field = page.getByLabel(portfolio?'intro':'Title',{exact:true});
    await field.fill('Unsaved');
    if (portfolio) {
      await page.getByRole('link',{name:'details',exact:true}).click();
      await page.getByLabel('details',{exact:true}).waitFor();
      await page.goBack();
      assert.equal(await field.inputValue(),'Unsaved');
      assert.deepEqual(dialogs,[],'Switching portfolio sections must not unload the form');
    }
    await page.goBack();
    assert.equal(page.url(),home);
    assert.deepEqual(dialogs,['beforeunload']);
  });
}
