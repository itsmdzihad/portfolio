import type {ReactNode} from 'react';
import {PostArticle,type ArticlePost,type AuthorProfile} from './PostArticle';
import {PostVideo} from './PostVideo';
import {postVideoSources} from './video';

export function PostDetail({post,profile,priority=false,children}:{post:ArticlePost;profile?:AuthorProfile|null;priority?:boolean;children?:ReactNode}){
 const videos=postVideoSources(post);
 const hasVideo=videos.length>0;
 return <div className={hasVideo?'blog-detail blog-detail--video':'blog-detail'}>
  <PostArticle post={post} profile={profile} priority={priority}/>
  {hasVideo&&<PostVideo sources={videos} title={post.title}/>}
  {children}
 </div>;
}
