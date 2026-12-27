import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type {PostInput} from '@/modules/content/content.validation';
function linkedinEmbed(src:string){
 let url:URL;try{url=new URL(src)}catch{return null}
 if(url.protocol!=='https:')return null;
 const host=url.hostname.replace(/^(www\.|m\.)/,'');
 if(host!=='linkedin.com'&&!host.endsWith('.linkedin.com'))return null;
 if(url.pathname.startsWith('/embed/feed/update/urn:li:'))return url.href;
 const urn=url.pathname.match(/^\/feed\/update\/(urn:li:(?:activity|share|ugcPost):\d+)/)?.[1];
 if(urn)return `https://www.linkedin.com/embed/feed/update/${urn}`;
 const activity=url.pathname.match(/-activity-(\d+)/)?.[1];
 if(activity)return `https://www.linkedin.com/embed/feed/update/urn:li:activity:${activity}`;
 return null;
}
function Video({src,preview=false}:{src:string;preview?:boolean}){
 if(src.startsWith('/api/media/'))return <video controls preload="none" playsInline src={src}/>;
 let url:URL;try{url=new URL(src)}catch{return null}
 if(url.protocol!=='https:')return null;
 const host=url.hostname.replace(/^(www\.|m\.)/,'');
 const id=host==='youtu.be'?url.pathname.slice(1):host==='youtube.com'?url.searchParams.get('v')||url.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)/)?.[1]:null;
 if(id&&/^[\w-]{11}$/.test(id))return <iframe src={`https://www.youtube-nocookie.com/embed/${id}`} allowFullScreen loading="lazy" title="YouTube video"/>;
 const linkedin=linkedinEmbed(src);
 if(linkedin){
  if(preview)return <a href={src} target="_blank" rel="noopener noreferrer">Watch video on LinkedIn ↗</a>;
  return <div className="story-linkedin-embed">
   <iframe src={linkedin} allowFullScreen loading="lazy" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" title="LinkedIn video"/>
   <a href={src} target="_blank" rel="noopener noreferrer">Open on LinkedIn ↗</a>
  </div>;
 }
 if(/\.(mp4|webm)$/i.test(url.pathname))return <video controls preload="none" playsInline src={src}/>;
 return <a href={src} target="_blank" rel="noopener noreferrer">Watch video ↗</a>;
}
type StoryProps=Pick<PostInput,'cover'|'alt'|'body'|'video'>&{priority?:boolean;coverHref?:string;preview?:boolean};
export function Story({cover,alt,body,video,priority=false,coverHref,preview=false}:StoryProps){
 const coverImage=cover&&<img className="story-cover" alt={alt} src={cover} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async"/>;
 return <div className="story">
{cover&&(coverHref?<a className="story-cover-link" href={coverHref}>{coverImage}</a>:coverImage)}{video&&<Video src={video} preview={preview}/>}
<Markdown skipHtml remarkPlugins={[remarkGfm]} components={{a:({href,children})=><a href={href} rel="noopener noreferrer" target="_blank">{children}</a>,img:({src,alt})=>typeof src==='string'&&src?<img loading="lazy" src={src} alt={alt||''}/>:null}}>{body}</Markdown></div>
}
