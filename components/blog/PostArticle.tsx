import type {PostInput} from '@/modules/content/content.validation';
import {formatPostDate,postDateValue} from '@/modules/content/post-date';
import {Story} from './Story';
import {postHasVideo} from './video';

export type AuthorProfile={name:string;role:string;image:string};
export type ArticlePost=Pick<PostInput,'title'|'body'|'cover'|'alt'|'video'|'youtubeVideo'|'linkedinVideo'>&{_id?:string;publishedAt?:string;updatedAt?:string};

export function PostArticle({post,profile,priority=false}:{post:ArticlePost;profile?:AuthorProfile|null;priority?:boolean}){
 const hasVideo=postHasVideo(post);
 const dateValue=postDateValue({updatedAt:post.updatedAt??'',publishedAt:post.publishedAt??''});
 const date=dateValue?formatPostDate(dateValue):'';
 return <article className="blog-card" data-post-id={post._id} data-detail="true">
  <header>{profile&&<img width="46" height="46" src={profile.image} alt=""/>}<div><strong>{profile?.name}</strong><small>{profile&&`${profile.role} · `}<time dateTime={dateValue||undefined}>{date}</time></small></div><span>{hasVideo?'Video':'Article'}</span></header>
  <h1>{post.title}</h1>
  <Story {...post} priority={priority}/>
 </article>;
}
