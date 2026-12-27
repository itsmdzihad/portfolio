import {postService} from '@/modules/content/content.service';
import {FeedPost} from '@/components/blog/FeedPost';
import {publicSite} from '@/modules/site/site.service';
import {findGroup} from '@/modules/site/templates';
export const dynamic='force-dynamic';
export default async function Blog(){
 const [posts,site]=await Promise.all([postService.list(),publicSite()]);
 const settings=findGroup(site,'settings');
 return <><h1>{findGroup(site,'blog').rows[0].fields[0].value}</h1>{!settings.hidden&&!settings.rows[0]?.hidden&&<p className="intro">{settings.rows[0].fields[1].value}</p>}{posts.length?posts.map(post=><FeedPost key={post._id} post={post}/>):<p>No posts published yet. <a href="/#work">Explore my projects →</a></p>}</>
}
