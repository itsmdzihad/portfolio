const htmlEntities:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",'#39':"'",'#x27':"'",'#x2f':'/'};
function decodeHtml(value:string){
 return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(match,raw:string)=>{
  const key=raw.toLowerCase();
  if(key in htmlEntities)return htmlEntities[key];
  if(/^#x[0-9a-f]+$/.test(key)){
   const code=parseInt(key.slice(2),16);
   return Number.isFinite(code)&&code>0&&code<=0x10ffff?String.fromCodePoint(code):match;
  }
  if(/^#\d+$/.test(key)){
   const code=parseInt(key.slice(1),10);
   return Number.isFinite(code)&&code>0&&code<=0x10ffff?String.fromCodePoint(code):match;
  }
  return match;
 });
}
export function cleanVideoInput(input:string){
 const decoded=decodeHtml(input).trim();
 const iframe=decoded.match(/<iframe\b[^>]*?\s+src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+))/i);
 if(iframe)return (iframe[1]||iframe[2]||iframe[3]||'').trim();
 const attribute=decoded.match(/^src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+))$/i);
 if(attribute)return (attribute[1]||attribute[2]||attribute[3]||'').trim();
 return decoded.replace(/^["']+|["']+$/g,'').trim();
}
function parsed(src:string){
 try{
  const url=new URL(cleanVideoInput(src));
  return url.protocol==='https:'?url:null;
 }catch{return null}
}
export function isLinkedInUrl(src:string){
 const url=parsed(src);
 if(!url)return false;
 const host=url.hostname.replace(/^(www\.|m\.)/,'');
 return host==='linkedin.com'||host.endsWith('.linkedin.com')||host==='lnkd.in';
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
 const urn=url.pathname.match(/^\/feed\/update\/(urn:li:(?:activity|share|ugcPost):\d+)/i)?.[1];
 if(urn)return `https://www.linkedin.com/embed/feed/update/${urn}`;
 const post=url.pathname.match(/-(activity|ugcPost|share)-(\d+)/i);
 if(post){
  const type=post[1].toLowerCase()==='ugcpost'?'ugcPost':post[1].toLowerCase();
  return `https://www.linkedin.com/embed/feed/update/urn:li:${type}:${post[2]}`;
 }
 return null;
}
export function isDirectVideo(src:string){
 if(src.startsWith('/api/media/'))return true;
 const url=parsed(src);
 return !!url&&/\.(mp4|webm)$/i.test(url.pathname);
}
function youtubeInText(body:string){
 const match=body.match(/https?:\/\/(?:(?:www|m)\.)?(?:youtu\.be\/[^\s)\]"'<>]+|youtube(?:-nocookie)?\.com\/[^\s)\]"'<>]+)/i);
 if(!match)return null;
 const candidate=match[0].replace(/[.,;!?]+$/,'');
 return youtubeId(candidate)?candidate:null;
}
export function postVideoSrc(video:string,body:string){
 const explicit=cleanVideoInput(video);
 if(explicit)return explicit;
 return youtubeInText(body)??'';
}
export function hasPostVideo(src:string){
 return youtubeId(src)!==null||linkedinEmbedUrl(src)!==null||isLinkedInUrl(src)||isDirectVideo(src);
}
type VideoFields={video?:string;youtubeVideo?:string;linkedinVideo?:string;body?:string};
export function postHasVideo(post:Pick<VideoFields,'video'|'youtubeVideo'|'linkedinVideo'>){
 return [post.youtubeVideo,post.video,post.linkedinVideo].some(src=>{
  const value=(src??'').trim();
  return !!value&&hasPostVideo(value);
 });
}
export function postVideoSources(post:VideoFields){
 const explicit=[post.youtubeVideo,post.video,post.linkedinVideo].map(src=>cleanVideoInput(src??'')).filter(Boolean);
 const raw=explicit.length?explicit:[youtubeInText(post.body??'')].filter((src):src is string=>!!src);
 const youtube:string[]=[],other:string[]=[],linkedin:string[]=[];
 const seen=new Set<string>();
 for(const src of raw){
  if(seen.has(src)||!hasPostVideo(src))continue;
  seen.add(src);
  if(youtubeId(src))youtube.push(src);
  else if(isLinkedInUrl(src))linkedin.push(src);
  else other.push(src);
 }
 // YouTube always comes first; LinkedIn always sits below other videos.
 return [...youtube,...other,...linkedin];
}
export function normalizeVideoFields(entry:{video?:string;youtubeVideo?:string;linkedinVideo?:string}){
 const video=cleanVideoInput(entry.video??'');
 const youtubeVideo=cleanVideoInput(entry.youtubeVideo??'');
 const linkedinVideo=cleanVideoInput(entry.linkedinVideo??'');
 if(video&&youtubeId(video))return {video:'',youtubeVideo:youtubeVideo||video,linkedinVideo};
 if(video&&isLinkedInUrl(video))return {video:'',youtubeVideo,linkedinVideo:linkedinVideo||video};
 return {video,youtubeVideo,linkedinVideo};
}
