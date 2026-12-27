import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type {PostInput} from '@/modules/content/content.validation';
function isLinkedIn(src:string){
 let url:URL;try{url=new URL(src)}catch{return false}
 if(url.protocol!=='https:')return false;
 const host=url.hostname.replace(/^(www\.|m\.)/,'');
 return host==='linkedin.com'||host.endsWith('.linkedin.com');
}
function isYouTube(src:string){
 let url:URL;try{url=new URL(src)}catch{return null}
 if(url.protocol!=='https:')return null;
 const host=url.hostname.replace(/^(www\.|m\.)/,'');
 if(host==='youtu.be'){
  const id=url.pathname.slice(1).split('/')[0];
  return /^[\w-]{11}$/.test(id)?id:null;
 }
 if(host==='youtube.com'||host==='youtube-nocookie.com'){
  const id=url.searchParams.get('v')||url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1];
  return id&&/^[\w-]{11}$/.test(id)?id:null;
 }
 return null;
}
function Video({src,body}:{src:string;body:string}){
 if(src.startsWith('/api/media/'))return <video controls preload="none" playsInline src={src}/>;
 const youtube=isYouTube(src);
 if(youtube)return <iframe src={`https://www.youtube-nocookie.com/embed/${youtube}`} allowFullScreen loading="lazy" title="YouTube video"/>;
 if(isLinkedIn(src)){
  // LinkedIn post embeds render as a white third-party page inside the article,
  // so keep LinkedIn videos as a simple outbound link when the body doesn't already have one.
  if(body.includes(src))return null;
  return <a className="story-video-link" href={src} target="_blank" rel="noopener noreferrer">Watch video on LinkedIn ↗</a>;
 }
 let url:URL;try{url=new URL(src)}catch{return null}
 if(url.protocol!=='https:')return null;
 if(/\.(mp4|webm)$/i.test(url.pathname))return <video controls preload="none" playsInline src={src}/>;
 return <a className="story-video-link" href={src} target="_blank" rel="noopener noreferrer">Watch video ↗</a>;
}
type StoryProps=Pick<PostInput,'cover'|'alt'|'body'|'video'>&{priority?:boolean;coverHref?:string};
export function Story({cover,alt,body,video,priority=false,coverHref}:StoryProps){
 const coverImage=cover&&<img className="story-cover" alt={alt} src={cover} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async"/>;
 return <div className="story">
{cover&&(coverHref?<a className="story-cover-link" href={coverHref}>{coverImage}</a>:coverImage)}{video&&<Video src={video} body={body}/>}
<Markdown skipHtml remarkPlugins={[remarkGfm]} components={{a:({href,children})=><a href={href} rel="noopener noreferrer" target="_blank">{children}</a>,img:({src,alt})=>typeof src==='string'&&src?<img loading="lazy" src={src} alt={alt||''}/>:null}}>{body}</Markdown></div>
}
