// Run with node tests/dashboard-pagination.browser.cjs. Exercises real pagination/editor navigation with mocked server actions.
const assert=require('node:assert/strict');
const {build}=require('esbuild');
const {chromium}=require('playwright-core');

async function bundle(){
  const result=await build({write:false,bundle:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
    import {createRoot} from 'react-dom/client';
    import Dashboard from './components/dashboard/Dashboard';
    import {Toaster} from './components/ui/toaster';
    const root=createRoot(document.getElementById('test'));
    const posts=Array.from({length:20},(_,i)=>{
      const id='p'+(i+1);
      return {_id:id,title:'Post '+(i+1),body:'Body '+(i+1),published:true,cover:'',alt:'',video:'',
        youtubeVideo:id==='p10'?'https://youtu.be/dQw4w9WgXcQ':'',
        linkedinVideo:id==='p10'?'https://www.linkedin.com/feed/update/urn:li:activity:7532755492272607232/':'',
        updatedAt:'2026-01-'+String(20-i).padStart(2,'0')+'T00:00:00.000Z',publishedAt:'2026-01-01T00:00:00.000Z',version:0,createdAt:'2026-01-01T00:00:00.000Z'};
    });
    function filtered(items,status,query){
      const term=query.trim().toLowerCase();
      return items.filter(item=>(!term||item.title.toLowerCase().includes(term))&&(status==='all'||(status==='published')===item.published));
    }
    function pageOf(items,{page=1,status='all',query='',pageSize=8}={}){
      const list=filtered(items,status,query);
      const total=list.length,last=Math.max(1,Math.ceil(total/pageSize)),actual=Math.min(Math.max(1,Number(page)||1),last);
      return {items:list.slice((actual-1)*pageSize,actual*pageSize),total,page:actual,pageSize,hasMore:actual*pageSize<total};
    }
    const media=Array.from({length:15},(_,i)=>({_id:'m'+(i+1),name:'Asset '+String(i+1).padStart(2,'0')+'.webp',kind:'image',format:'webp',bytes:1000+i}));
    function mediaPage({page=1,query=''}={}){
      const term=String(query??'').trim().toLowerCase();
      const list=media.filter(item=>!term||item.name.toLowerCase().includes(term));
      const total=list.length,last=Math.max(1,Math.ceil(total/12)),actual=Math.min(Math.max(1,Number(page)||1),last);
      return {items:list.slice((actual-1)*12,actual*12),total,page:actual,pageSize:12,hasMore:actual*12<total};
    }
    function render(){
      const parts=location.pathname.split('/').slice(2);
      const rootSection=parts[0];
      const kind=rootSection==='posts'?'post':rootSection==='projects'?'project':undefined;
      const section=kind??(rootSection==='portfolio'?'portfolio':rootSection==='media'?'media':'overview');
      const child=rootSection==='posts'||rootSection==='projects'?parts[1]:undefined;
      const params=new URLSearchParams(location.search);
      const status=params.get('status')||'all',query=params.get('q')||'';
      const data=kind==='post'?pageOf(posts,{page:params.get('page')||1,status,query}):{items:[],total:0,page:1,pageSize:8,hasMore:false};
      const fileQuery=params.get('file')||'';
      const mediaData=section==='media'?mediaPage({page:params.get('page')||1,query:fileQuery}):{items:[],total:0,page:1,pageSize:12,hasMore:false};
      const editing=child&&child!=='new'?posts.find(p=>p._id===child):undefined;
      const initialMode=kind==='post'&&params.get('mode')==='preview'?'preview':'live';
      root.render(<><Dashboard key={location.pathname+location.search} initialSection={section}
        initialEditor={kind&&child?{kind,entry:editing,initialMode}:undefined}
        initialPosts={kind==='post'&&!child?data.items:[]} initialProjects={[]} initialFiles={section==='media'?mediaData.items:[]} initialSite={{version:1,groups:[]}}
        initialFilter={status} initialQuery={query} initialMediaFile={fileQuery} initialPage={section==='media'?mediaData.page-1:data.page-1} initialPostsTotal={data.total} initialMediaTotal={mediaData.total}
        initialCounts={{posts:posts.length,projects:0,media:media.length,drafts:0}}
        navigate={href=>{history.pushState(null,'',href);render();}}/><Toaster/></>);
    }
    render();
  `},plugins:[{name:'fixture',setup(b){
    b.onResolve({filter:/^(next\/link|next\/navigation|next-auth\/react|@\/actions\/dashboard)$/},args=>({path:args.path,namespace:'fixture'}));
    b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:`
      import {createElement} from 'react';
      export default function Link({href,children,...rest}){return createElement('a',{href,...rest},children)}
      export const useRouter=()=>({push(href){location.assign(href)},replace(href){location.replace(href)}});
      export const signOut=async()=>{};
      function disabled(){throw Error('Writes disabled')}
      export {disabled as saveSite,disabled as signFileUpload,disabled as completeFileUpload,disabled as renameFile,disabled as deleteFile};
      export async function saveEntry(kind,payload){
        await new Promise(resolve=>setTimeout(resolve,40));
        window.savedPayloads=[...(window.savedPayloads||[]),payload];
        return {success:true,data:{...payload,_id:payload._id||'pnew',version:payload._id?(payload.version??0)+1:0,createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-02T00:00:00.000Z'}};
      }
      let removed=null;
      function items(){return Array.from({length:20},(_,i)=>({_id:'p'+(i+1),title:'Post '+(i+1),published:true,updatedAt:'2026-01-01T00:00:00.000Z'})).filter(item=>item._id!==removed)}
      function pageOf(list,{page=1,status='all',query='',pageSize=8}={}){
        const term=String(query??'').trim().toLowerCase();
        const matches=list.filter(item=>(!term||item.title.toLowerCase().includes(term))&&(status==='all'||(status==='published')===item.published));
        const total=matches.length,last=Math.max(1,Math.ceil(total/pageSize)),actual=Math.min(Math.max(1,Number(page)||1),last);
        return {items:matches.slice((actual-1)*pageSize,actual*pageSize),total,page:actual,pageSize,hasMore:actual*pageSize<total};
      }
      export async function listPostsPage(input){
        await new Promise(resolve=>setTimeout(resolve,40));
        return {success:true,data:pageOf(items(),input??{})};
      }
      export async function listProjectsPage(){return {success:true,data:{items:[],total:0,page:1,pageSize:8,hasMore:false}}}
      const media=Array.from({length:15},(_,i)=>({_id:'m'+(i+1),name:'Asset '+String(i+1).padStart(2,'0')+'.webp',kind:'image',format:'webp',bytes:1000+i}));
      export async function listMediaPage(input={}){
        await new Promise(resolve=>setTimeout(resolve,40));
        const page=Number(input.page)||1,term=String(input.query??'').trim().toLowerCase();
        const matches=media.filter(item=>(!input.kind||item.kind===input.kind)&&(!term||item.name.toLowerCase().includes(term)));
        const total=matches.length,last=Math.max(1,Math.ceil(total/12)),actual=Math.min(Math.max(1,page),last);
        return {success:true,data:{items:matches.slice((actual-1)*12,actual*12),total,page:actual,pageSize:12,hasMore:actual*12<total}};
      }
      export async function searchWorkspace(){return {success:true,data:{posts:[],projects:[],files:[]}}}
      export async function deleteEntry(kind,{_id}){
        await new Promise(resolve=>setTimeout(resolve,80));
        window.deleted= _id;removed=_id;
        return {success:true};
      }
    `,resolveDir:process.cwd()}));
  }}]});
  return result.outputFiles[0].text;
}

(async()=>{
  const script=await bundle();
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:900}});
    page.setDefaultTimeout(7000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const req=route.request();
      if(req.resourceType()==='document')return route.fulfill({contentType:'text/html',body:'<!doctype html><div id="test"></div><script src="/fixture.js"></script>'});
      if(req.url()==='https://studio.test/fixture.js')return route.fulfill({contentType:'text/javascript',body:script});
      return route.abort();
    });
    const base='https://studio.test';
    const rows=()=>page.locator('tbody tr p.font-medium').allTextContents();
    await page.goto(base+'/dashboard/posts?page=3');
    await page.getByText('17–20 of 20').waitFor();
    assert.deepEqual(await rows(),['Post 17','Post 18','Post 19','Post 20']);
    console.log('direct page 3 OK');

    await page.goto(base+'/dashboard/posts?page=2');
    await page.getByText('9–16 of 20').waitFor();
    assert.deepEqual(await rows(),Array.from({length:8},(_,i)=>'Post '+(9+i)));
    await page.getByRole('button',{name:'Next page'}).click();
    await page.getByLabel('Loading posts').waitFor({state:'attached'});
    await page.getByText('17–20 of 20').waitFor();
    assert.equal(new URL(page.url()).search,'?page=3');
    assert.deepEqual(await rows(),['Post 17','Post 18','Post 19','Post 20']);
    await page.getByRole('button',{name:'Previous page'}).click();
    await page.getByText('9–16 of 20').waitFor();
    assert.equal(new URL(page.url()).search,'?page=2');
    console.log('pagination loader and URL sync OK');

    await page.goto(base+'/dashboard/posts?page=2');
    await page.getByText('9–16 of 20').waitFor();
    await page.getByText('Post 10',{exact:true}).click();
    await page.getByRole('heading',{name:'Edit post'}).waitFor();
    assert.ok(page.url().endsWith('/dashboard/posts/p10?mode=preview'));
    assert.equal(await page.getByRole('tab',{name:'Preview'}).getAttribute('aria-selected'),'true');
    await page.locator('.writer-post-preview .blog-card').waitFor();
    const railCards=page.locator('.writer-post-preview .post-video-card');
    await railCards.nth(1).waitFor();
    assert.equal(await railCards.count(),2);
    assert.match(await railCards.nth(0).locator('iframe').getAttribute('src'),/youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
    assert.match(await railCards.nth(1).locator('iframe').getAttribute('src'),/linkedin\.com\/embed\/feed\/update\/urn:li:activity:7532755492272607232/);
    assert.equal(await page.locator('.writer-post-preview .blog-card iframe, .writer-post-preview .blog-card video').count(),0);
    await page.getByRole('button',{name:'Back to list'}).click();
    await page.getByText('9–16 of 20').waitFor();
    assert.equal(new URL(page.url()).search,'?page=2');
    assert.deepEqual((await rows())[0],'Post 9');
    console.log('post title opens preview with video rail and back restores page 2 OK');

    await page.goto(base+'/dashboard/posts?page=2');
    await page.getByText('9–16 of 20').waitFor();
    await page.locator('tbody tr').filter({hasText:'Post 11'}).locator('td').nth(1).click();
    await page.getByRole('heading',{name:'Edit post'}).waitFor();
    assert.ok(page.url().endsWith('/dashboard/posts/p11?mode=preview'));
    assert.equal(await page.getByRole('tab',{name:'Preview'}).getAttribute('aria-selected'),'true');
    await page.getByRole('button',{name:'Back to list'}).click();
    await page.getByText('9–16 of 20').waitFor();
    assert.equal(new URL(page.url()).search,'?page=2');
    console.log('post row click opens preview and back restores page 2 OK');

    await page.goto(base+'/dashboard/posts?page=2');
    await page.getByText('9–16 of 20').waitFor();
    await page.getByLabel('Edit Post 10').click();
    await page.getByRole('heading',{name:'Edit post'}).waitFor();
    assert.ok(page.url().endsWith('/dashboard/posts/p10'));
    assert.equal(new URL(page.url()).search,'');
    assert.equal(await page.getByRole('tab',{name:'Live'}).getAttribute('aria-selected'),'true');
    await page.getByRole('button',{name:'Back to list'}).click();
    await page.getByText('9–16 of 20').waitFor();
    assert.equal(new URL(page.url()).search,'?page=2');
    assert.deepEqual((await rows())[0],'Post 9');
    console.log('editor back restores page 2 OK');

    await page.goto(base+'/dashboard/posts?page=2');
    await page.getByText('9–16 of 20').waitFor();
    await page.getByLabel('Edit Post 10').click();
    await page.getByRole('heading',{name:'Edit post'}).waitFor();
    await page.getByLabel('Title').fill('Post 10 updated');
    await page.getByRole('button',{name:'Save changes'}).click();
    await page.getByRole('status').filter({hasText:'Published changes saved'}).waitFor();
    assert.ok(page.url().endsWith('/dashboard/posts/p10'));
    await page.getByRole('heading',{name:'Edit post'}).waitFor();
    let saved=await page.evaluate(()=>window.savedPayloads);
    assert.equal(saved.length,1);
    assert.equal(saved[0]._id,'p10');assert.equal(saved[0].title,'Post 10 updated');assert.equal(saved[0].published,true);
    await page.getByRole('button',{name:'Save changes'}).click();
    await page.waitForFunction(()=>window.savedPayloads.length===2);
    saved=await page.evaluate(()=>window.savedPayloads);
    assert.equal(saved[1].version,1);
    await page.getByRole('button',{name:'Back to list'}).click();
    await page.getByText('9–16 of 20').waitFor();
    assert.equal(new URL(page.url()).search,'?page=2');
    console.log('save stays in editor and back restores page 2 OK');

    await page.goto(base+'/dashboard/posts?page=3');
    await page.getByText('17–20 of 20').waitFor();
    await page.getByRole('button',{name:'New post'}).click();
    await page.getByRole('heading',{name:'New post'}).waitFor();
    await page.getByLabel('Title').fill('Fresh post');
    await page.getByRole('button',{name:'Publish'}).click();
    await page.getByRole('status').filter({hasText:'Published changes saved'}).waitFor();
    assert.ok(page.url().endsWith('/dashboard/posts/pnew'));
    await page.getByRole('heading',{name:'Edit post'}).waitFor();
    saved=await page.evaluate(()=>window.savedPayloads);
    const created=saved[saved.length-1];
    assert.equal(created.title,'Fresh post');assert.equal(created.published,true);assert.equal(created._id,undefined);
    await page.getByRole('button',{name:'Save changes'}).click();
    await page.waitForFunction(()=>{const p=window.savedPayloads||[];return p.length&&p[p.length-1]._id==='pnew'});
    await page.getByRole('button',{name:'Back to list'}).click();
    await page.getByText('17–20 of 20').waitFor();
    assert.equal(new URL(page.url()).search,'?page=3');
    console.log('new post save stays in editor and back restores page 3 OK');

    await page.goto(base+'/dashboard/posts?page=3');
    await page.getByText('17–20 of 20').waitFor();
    await page.getByLabel('Edit Post 18').click();
    await page.getByRole('heading',{name:'Edit post'}).waitFor();
    await page.goBack();
    await page.getByText('17–20 of 20').waitFor();
    assert.equal(new URL(page.url()).search,'?page=3');
    console.log('browser back restores page 3 OK');

    await page.getByRole('button',{name:'New post'}).click();
    await page.getByRole('heading',{name:'New post'}).waitFor();
    await page.getByRole('button',{name:'Back to list'}).click();
    await page.getByText('17–20 of 20').waitFor();
    assert.equal(new URL(page.url()).search,'?page=3');
    console.log('new post back restores page 3 OK');

    await page.goto(base+'/dashboard/posts?page=2');
    await page.getByText('9–16 of 20').waitFor();
    await page.getByLabel('Delete Post 10').click();
    await page.getByRole('alertdialog',{name:'Delete post?'}).waitFor();
    await page.getByRole('button',{name:'Delete permanently'}).click();
    const deleting=page.getByRole('button',{name:/Deleting/});
    await deleting.waitFor();
    assert.equal(await deleting.getAttribute('aria-busy'),'true');
    assert.equal(await deleting.isDisabled(),true);
    await page.getByRole('alertdialog',{name:'Delete post?'}).waitFor({state:'hidden'});
    const toast=page.getByRole('status').filter({hasText:'Deleted successfully'});
    await toast.waitFor();
    assert.ok(await toast.isVisible());
    assert.equal(await page.evaluate(()=>window.deleted),'p10');
    await page.getByText('9–16 of 19').waitFor();
    assert.equal(await page.locator('p.text-emerald-800').count(),0);
    console.log('delete loader and success toast OK');

    await page.goto(base+'/dashboard/media?page=2');
    await page.getByText('13–15 of 15').waitFor();
    assert.deepEqual(await page.locator('p.truncate.font-medium').allTextContents(),['Asset 13.webp','Asset 14.webp','Asset 15.webp']);
    await page.getByRole('button',{name:'Previous page'}).click();
    await page.getByRole('status',{name:'Loading media'}).first().waitFor({state:'attached'});
    await page.getByText('1–12 of 15').waitFor();
    assert.equal(new URL(page.url()).search,'');
    await page.getByLabel('Search files').fill('Asset 14');
    await page.getByText('1–1 of 1').waitFor();
    assert.deepEqual(await page.locator('p.truncate.font-medium').allTextContents(),['Asset 14.webp']);
    assert.equal(new URL(page.url()).searchParams.get('file'),'Asset 14');
    console.log('media pagination, search and URL sync OK');

    assert.deepEqual(errors,[]);
    await page.close();
  }finally{await browser.close()}
  console.log('ALL DASHBOARD PAGINATION CHECKS PASSED');
})().catch(error=>{console.error(error);process.exitCode=1});
