import type {Post} from '@/modules/content/content.validation';
import {postDateLabel,postDateValue} from '@/modules/content/post-date';
import {Story} from './Story';
import {publicSite} from '@/modules/site/site.service';
import {author} from '@/modules/site/templates';
export async function FeedPost({post,detail=false}:{post:Post,detail?:boolean}){
 const profile=author(await publicSite());
 const href='/blog/'+post._id;
 const date=postDateLabel(post);
 return <article className="blog-card" data-post-id={post._id}><header>{profile&&<img width="46" height="46" src={profile.image} alt=""/>}<div><strong>{profile?.name}</strong><small>{profile&&`${profile.role} · `}<time dateTime={postDateValue(post)}>{date}</time></small></div><span>{post.video?'Video':'Article'}</span></header>
 {detail?<h1>{post.title}</h1>:<h2><a href={href}>{post.title}</a></h2>}
 <Story {...post} body={!detail&&post.body.length>850?post.body.slice(0,820).replace(/!\[[^\]]*(?:\]\([^)]*)?$/,'').replace(/\[[^\]]*$/,'')+'…':post.body}/>
 {!detail&&<footer><a href={href}>Open {post.video?'post':'article'} →</a></footer>}
 </article>
}
