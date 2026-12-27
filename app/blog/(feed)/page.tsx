import {feedPage,feedPageNumber} from '@/modules/content/post-queries';
import {notFound} from 'next/navigation';
import {Suspense} from 'react';
import Link from 'next/link';
import {FeedPost} from '@/components/blog/FeedPost';
import {FeedHistory} from '@/components/blog/FeedHistory';
import {BlogSkeleton} from '@/components/Loading';
import {publicSite} from '@/modules/site/site.service';
import {findGroup} from '@/modules/site/templates';
export const dynamic='force-dynamic';
export default async function Blog({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
 const page=feedPageNumber((await searchParams).page);
 if(page===null)notFound();
 return <><FeedHistory/><Suspense fallback={<BlogSkeleton/>}><Feed page={page}/></Suspense></>;
}
async function Feed({page}:{page:number}){
 const [{posts,hasMore},site]=await Promise.all([feedPage(page),publicSite()]);
 const settings=findGroup(site,'settings');
 return <>
  <h1>{findGroup(site,'blog').rows[0].fields[0].value}</h1>
  {!settings.hidden&&!settings.rows[0]?.hidden&&<p className="intro">{settings.rows[0].fields[1].value}</p>}
  {posts.map((post,i)=><FeedPost key={post._id} post={post} priority={i===0}/>)}
  {!posts.length&&(page===1?<p>No posts published yet. <a href="/#work">Explore my projects →</a></p>:<p>No older posts. <a href="/blog">Back to latest posts</a></p>)}
  {!!posts.length&&(page>1||hasMore)&&<nav className="feed-pages" aria-label="Blog pages">
   {page>1&&<Link prefetch={false} rel="prev" href={page===2?'/blog':`/blog?page=${page-1}`}>← Newer posts</Link>}
   {hasMore&&<Link prefetch={false} rel="next" href={`/blog?page=${page+1}`}>Older posts →</Link>}
  </nav>}
 </>;
}
