import {cleanVideoInput,linkedinEmbedUrl} from '@/components/blog/video';
import {ContentError} from '@/lib/errors';

function httpsUrl(src:string){
 try{
  const url=new URL(src);
  return url.protocol==='https:'?url:null;
 }catch{return null}
}
function isLinkedInHost(url:URL){
 const host=url.hostname.replace(/^www\./,'');
 return host==='linkedin.com'||host.endsWith('.linkedin.com');
}
async function resolveShortLinkedIn(url:URL){
 let response:Response|null=null;
 for(const method of ['HEAD','GET'] as const){
  try{
   response=await fetch(url.href,{method,redirect:'follow',cache:'no-store',signal:AbortSignal.timeout(8000),headers:{'user-agent':'Mozilla/5.0 (compatible; PortfolioStudio/1.0)'}});
   if(response.ok)break;
  }catch{
   if(method==='GET')break;
  }
 }
 if(response?.ok){
  if(response.body){try{await response.body.cancel()}catch{}}
  const embed=linkedinEmbedUrl(response.url);
  if(embed)return embed;
 }
 throw new ContentError('Could not resolve this LinkedIn short link. Paste the post URL or embed iframe instead.');
}
export async function normalizeVideoLink(key:'video'|'youtubeVideo'|'linkedinVideo',raw:string):Promise<string>{
 const cleaned=cleanVideoInput(raw);
 if(!cleaned||key==='youtubeVideo')return cleaned;
 const url=httpsUrl(cleaned);
 if(!url)return cleaned;
 if(url.hostname.replace(/^www\./,'')==='lnkd.in')return resolveShortLinkedIn(url);
 if(isLinkedInHost(url))return linkedinEmbedUrl(cleaned)??cleaned;
 return cleaned;
}
