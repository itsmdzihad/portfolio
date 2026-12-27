import {createHash} from 'node:crypto';
import type {PostInput} from './content.validation';

export type LinkedInMedia={src:string;alt:string;kind:string};
export type LinkedInPost={
 urn:string;
 title:string;
 publishedAt:string;
 publishedLabel:string;
 repostFrom:string|null;
 text:string;
 permalink:string;
 media:LinkedInMedia[];
 video:boolean;
 externalLinks:string[];
};

function stableUuid(key:string){
 const hash=createHash('sha256').update(key).digest('hex');
 return `${hash.slice(0,8)}-${hash.slice(8,12)}-4${hash.slice(13,16)}-8${hash.slice(17,20)}-${hash.slice(20,32)}`;
}

export const linkedinPostId=(urn:string)=>stableUuid(`linkedin-post:${urn}`);
export const linkedinMediaId=(src:string)=>stableUuid(`linkedin-media:${src}`);

function escapeLine(line:string){
 // Keep URLs clickable, escape ordinary post text so Markdown cannot restyle it.
 return line.split(/(https?:\/\/[^\s]+)/g).map((part,index)=>{
  if(index%2)return part;
  let safe=part.replace(/\\/g,'\\\\').replace(/([*_`~\[\]<>|])/g,'\\$1');
  safe=safe.replace(/^(\s*)(#{1,6})(?=\s|$)/,'$1\\$2');
  safe=safe.replace(/^(\s*)([-+])(?=\s)/,'$1\\$2');
  safe=safe.replace(/^(\s*)(\d+)([.)])(?=\s)/,'$1$2\\$3');
  return safe;
 }).join('');
}

export function escapeLinkedInText(text:string){
 const lines=text.replace(/\r\n?/g,'\n').split('\n');
 return lines.map((line,index)=>{
  const next=lines[index+1];
  const breakLine=line.trim()&&next?.trim();
  return escapeLine(line)+(breakLine?'  ':'');
 }).join('\n');
}

function linkLabel(url:string){
 try{
  const parsed=new URL(url);
  const path=parsed.pathname==='/'?'':parsed.pathname;
  return `${parsed.hostname.replace(/^www\./,'')}${path}`.slice(0,70);
 }catch{return url}
}

function imageAlt(alt:string){return alt.replace(/\\/g,'\\\\').replace(/[\[\]\r\n]/g,' ')}

export function buildLinkedInPost(item:LinkedInPost,mediaUrl:(src:string)=>string):Pick<PostInput,'title'|'body'|'cover'|'alt'|'video'|'published'|'publishedAt'>{
 const [cover,...inline]=item.media;
 const parts:string[]=[];
 if(item.repostFrom)parts.push(`*${item.repostFrom}*`);
 parts.push(escapeLinkedInText(item.text));
 for(const media of inline)parts.push(`![${imageAlt(media.alt)}](${mediaUrl(media.src)})`);
 const extraLinks=item.externalLinks.filter(url=>!item.text.includes(url));
 if(extraLinks.length)parts.push(extraLinks.map(url=>`[${linkLabel(url)}](${url})`).join(' · '));
 parts.push(item.video?`[Watch the original video on LinkedIn ↗](${item.permalink})`:`[View this post on LinkedIn ↗](${item.permalink})`);
 return {
  title:item.title,
  body:parts.join('\n\n'),
  cover:cover?mediaUrl(cover.src):'',
  alt:cover?.alt??'',
  video:item.video?item.permalink:'',
  published:true,
  publishedAt:item.publishedAt,
 };
}
