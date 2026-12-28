import {hasPostVideo,isDirectVideo,isLinkedInUrl,linkedinEmbedUrl,youtubeId} from './video';

function VideoCard({src,title}:{src:string;title:string}){
 const youtube=youtubeId(src);
 const linkedin=linkedinEmbedUrl(src);
 if(youtube)return <div className="post-video-card">
  <div className="post-video-head"><span>Video</span><span>YouTube</span></div>
  <div className="post-video-frame">
   <iframe src={`https://www.youtube-nocookie.com/embed/${youtube}`} allowFullScreen loading="lazy" title={`YouTube video — ${title}`}/>
  </div>
  <a className="post-video-open" href={src} target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a>
 </div>;
 if(linkedin)return <div className="post-video-card">
  <div className="post-video-head"><span>Video</span><span>LinkedIn</span></div>
  <div className="post-video-frame post-video-frame--linkedin">
   <iframe src={linkedin} allowFullScreen loading="lazy" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" title={`LinkedIn video — ${title}`}/>
  </div>
  <a className="post-video-open" href={src} target="_blank" rel="noopener noreferrer">Open on LinkedIn ↗</a>
 </div>;
 if(isDirectVideo(src))return <div className="post-video-card">
  <div className="post-video-head"><span>Video</span></div>
  <div className="post-video-frame">
   <video controls preload="metadata" playsInline src={src}/>
  </div>
 </div>;
 if(!isLinkedInUrl(src))return null;
 return <div className="post-video-card">
  <div className="post-video-head"><span>Video</span><span>LinkedIn</span></div>
  <a className="post-video-open" href={src} target="_blank" rel="noopener noreferrer">Watch video on LinkedIn ↗</a>
 </div>;
}
export function PostVideo({sources,title}:{sources:string[];title:string}){
 const cards=sources.filter(hasPostVideo);
 if(!cards.length)return null;
 return <aside className={`post-video-rail${cards.length>1?' post-video-rail--multi':''}`} aria-label="Video">
  {cards.map((src,index)=><VideoCard key={`${src}-${index}`} src={src} title={title}/>)}
 </aside>;
}
