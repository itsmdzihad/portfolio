import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type {PostInput} from '@/modules/content/content.validation';
function Video({src}:{src:string}){
 if(src.startsWith('/api/media/'))return <video controls preload="none" playsInline src={src}/>;
 let url:URL;try{url=new URL(src)}catch{return null}
 if(url.protocol!=='https:')return null;
 const host=url.hostname.replace(/^(www\.|m\.)/,'');
 const id=host==='youtu.be'?url.pathname.slice(1):host==='youtube.com'?url.searchParams.get('v')||url.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)/)?.[1]:null;
 if(id&&/^[\w-]{11}$/.test(id))return <iframe src={`https://www.youtube-nocookie.com/embed/${id}`} allowFullScreen loading="lazy" title="YouTube video"/>;
 if(/\.(mp4|webm)$/i.test(url.pathname))return <video controls preload="none" playsInline src={src}/>;
 return <a href={src} target="_blank" rel="noopener noreferrer">Watch video ↗</a>;
}
type StoryProps=Pick<PostInput,'cover'|'alt'|'body'|'video'>&{priority?:boolean};
export function Story({cover,alt,body,video,priority=false}:StoryProps){return <div className="story">
{cover&&<img className="story-cover" alt={alt} src={cover} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async"/>}{video&&<Video src={video}/>}
<Markdown skipHtml remarkPlugins={[remarkGfm]} components={{a:({href,children})=><a href={href} rel="noopener noreferrer" target="_blank">{children}</a>,img:({src,alt})=>typeof src==='string'&&src?<img loading="lazy" src={src} alt={alt||''}/>:null}}>{body}</Markdown></div>}
