import {isDirectVideo,isLinkedInUrl,linkedinEmbedUrl,youtubeId} from './video';

export function PostVideo({src,title}:{src:string;title:string}){
 const youtube=youtubeId(src);
 const linkedin=linkedinEmbedUrl(src);
 if(youtube)return <aside className="post-video-rail" aria-label="Video">
  <div className="post-video-card">
   <div className="post-video-head"><span>Video</span><span>YouTube</span></div>
   <div className="post-video-frame">
    <iframe src={`https://www.youtube-nocookie.com/embed/${youtube}`} allowFullScreen loading="lazy" title={`YouTube video — ${title}`}/>
   </div>
   <a className="post-video-open" href={src} target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a>
  </div>
 </aside>;
 if(linkedin)return <aside className="post-video-rail" aria-label="Video">
  <div className="post-video-card">
   <div className="post-video-head"><span>Video</span><span>LinkedIn</span></div>
   <div className="post-video-frame post-video-frame--linkedin">
    <iframe src={linkedin} allowFullScreen loading="lazy" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" title={`LinkedIn video — ${title}`}/>
   </div>
   <a className="post-video-open" href={src} target="_blank" rel="noopener noreferrer">Open on LinkedIn ↗</a>
  </div>
 </aside>;
 if(isDirectVideo(src))return <aside className="post-video-rail" aria-label="Video">
  <div className="post-video-card">
   <div className="post-video-head"><span>Video</span></div>
   <div className="post-video-frame">
    <video controls preload="metadata" playsInline src={src}/>
   </div>
  </div>
 </aside>;
 if(!isLinkedInUrl(src))return null;
 return <aside className="post-video-rail" aria-label="Video">
  <div className="post-video-card">
   <div className="post-video-head"><span>Video</span><span>LinkedIn</span></div>
   <a className="post-video-open" href={src} target="_blank" rel="noopener noreferrer">Watch video on LinkedIn ↗</a>
  </div>
 </aside>;
}
