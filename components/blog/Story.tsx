import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type {PostInput} from '@/modules/content/content.validation';
import {isDirectVideo,isLinkedInUrl,postVideoSources,youtubeId} from './video';

function Video({src,body}:{src:string;body:string}){
 if(src.startsWith('/api/media/')||isDirectVideo(src))return <video controls preload="none" playsInline src={src}/>;
 const youtube=youtubeId(src);
 if(youtube)return <iframe src={`https://www.youtube-nocookie.com/embed/${youtube}`} allowFullScreen loading="lazy" title="YouTube video"/>;
 if(isLinkedInUrl(src)){
  if(body.includes(src))return null;
  return <a className="story-video-link" href={src} target="_blank" rel="noopener noreferrer">Watch video on LinkedIn ↗</a>;
 }
 return <a className="story-video-link" href={src} target="_blank" rel="noopener noreferrer">Watch video ↗</a>;
}
type StoryProps=Pick<PostInput,'cover'|'alt'|'body'|'video'>&{youtubeVideo?:string;linkedinVideo?:string;priority?:boolean;coverHref?:string;showVideo?:boolean};
export function Story({cover,alt,body,video,youtubeVideo='',linkedinVideo='',priority=false,coverHref,showVideo=false}:StoryProps){
 const coverImage=cover&&<img className="story-cover" alt={alt} src={cover} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async"/>;
 const videos=showVideo?postVideoSources({video,youtubeVideo,linkedinVideo,body}):[];
 return <div className="story">
{cover&&(coverHref?<a className="story-cover-link" href={coverHref}>{coverImage}</a>:coverImage)}{videos.map(src=><Video key={src} src={src} body={body}/>)}
<Markdown skipHtml remarkPlugins={[remarkGfm]} components={{a:({href,children})=><a href={href} rel="noopener noreferrer" target="_blank">{children}</a>,img:({src,alt})=>typeof src==='string'&&src?<img loading="lazy" src={src} alt={alt||''}/>:null}}>{body}</Markdown></div>
}
