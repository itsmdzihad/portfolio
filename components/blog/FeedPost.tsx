import type {FeedItem} from '@/modules/content/post-queries';
import {postDateLabel,postDateValue} from '@/modules/content/post-date';
import {Story} from './Story';
import {postHasVideo} from './video';
import {publicSite} from '@/modules/site/site.service';
import {author} from '@/modules/site/templates';
export async function FeedPost({post,detail=false,priority=false}:{post:FeedItem,detail?:boolean,priority?:boolean}){
 const profile=author(await publicSite());
 const href='/blog/'+post._id;
 const date=postDateLabel(post);
 const codePoints=detail?null:Array.from(post.body);
 const hasVideo=postHasVideo(post);
 return <article className="blog-card" data-post-id={post._id} data-detail={detail?'true':undefined}><header>{profile&&<img width="46" height="46" src={profile.image} alt=""/>}<div><strong>{profile?.name}</strong><small>{profile&&`${profile.role} · `}<time dateTime={postDateValue(post)}>{date}</time></small></div><span>{hasVideo?'Video':'Article'}</span></header>
 {detail?<h1>{post.title}</h1>:<h2><a href={href}>{post.title}</a></h2>}
 <Story {...post} priority={priority||detail} coverHref={detail?undefined:href} body={codePoints&&codePoints.length>850?codePoints.slice(0,820).join('').replace(/!\[[^\]]*(?:\]\([^)]*)?$/,'').replace(/\[[^\]]*$/,'')+'…':post.body}/>
 {!detail&&<footer><a href={href}>Open {hasVideo?'post':'article'} →</a></footer>}
 </article>
}
