function parsed(src:string){
 try{
  const url=new URL(src);
  return url.protocol==='https:'?url:null;
 }catch{return null}
}
export function isLinkedInUrl(src:string){
 const url=parsed(src);
 if(!url)return false;
 const host=url.hostname.replace(/^(www\.|m\.)/,'');
 return host==='linkedin.com'||host.endsWith('.linkedin.com');
}
export function isYouTubeUrl(src:string){
 return youtubeId(src)!==null;
}
export function youtubeId(src:string):string|null{
 const url=parsed(src);
 if(!url)return null;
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
export function linkedinEmbedUrl(src:string):string|null{
 const url=parsed(src);
 if(!url)return null;
 const host=url.hostname.replace(/^(www\.|m\.)/,'');
 if(host!=='linkedin.com'&&!host.endsWith('.linkedin.com'))return null;
 if(url.pathname.startsWith('/embed/feed/update/urn:li:'))return url.href;
 const urn=url.pathname.match(/^\/feed\/update\/(urn:li:(?:activity|share|ugcPost):\d+)/)?.[1];
 if(urn)return `https://www.linkedin.com/embed/feed/update/${urn}`;
 const activity=url.pathname.match(/-activity-(\d+)/)?.[1];
 if(activity)return `https://www.linkedin.com/embed/feed/update/urn:li:activity:${activity}`;
 return null;
}
export function isDirectVideo(src:string){
 if(src.startsWith('/api/media/'))return true;
 const url=parsed(src);
 return !!url&&/\.(mp4|webm)$/i.test(url.pathname);
}
export function postVideoSrc(video:string,body:string){
 const explicit=video.trim();
 if(explicit)return explicit;
 const match=body.match(/https?:\/\/(?:(?:www|m)\.)?(?:youtu\.be\/[^\s)\]"'<>]+|youtube(?:-nocookie)?\.com\/[^\s)\]"'<>]+)/i);
 if(!match)return '';
 const candidate=match[0].replace(/[.,;!?]+$/,'');
 return youtubeId(candidate)?candidate:'';
}
export function hasPostVideo(src:string){
 return youtubeId(src)!==null||linkedinEmbedUrl(src)!==null||isLinkedInUrl(src)||isDirectVideo(src);
}
