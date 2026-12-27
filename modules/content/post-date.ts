import type {Post} from './content.validation';

type DatedPost=Pick<Post,'updatedAt'>&{publishedAt?:string};

// Original publish time wins when present; older posts fall back to their last update.
export function postDateValue(post:DatedPost){return post.publishedAt||post.updatedAt}

export function formatPostDate(iso:string){
 const date=new Date(iso);
 const day=new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'Asia/Dhaka'}).format(date);
 const time=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'Asia/Dhaka'}).format(date);
 return `${day} · ${time}`;
}

export function postDateLabel(post:DatedPost){return formatPostDate(postDateValue(post))}
