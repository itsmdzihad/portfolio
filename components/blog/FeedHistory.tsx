'use client';
import {useEffect} from 'react';

export const feedHistoryKey='zihad-blog-feed-history';

type FeedPosition={url:string;postId:string;top:number;scrollY:number;at:number};

function readPosition():FeedPosition|null{
 try{
  const raw=sessionStorage.getItem(feedHistoryKey);
  if(!raw)return null;
  const saved=JSON.parse(raw) as Partial<FeedPosition>;
  if(typeof saved.url!=='string'||typeof saved.postId!=='string'||typeof saved.top!=='number')return null;
  if(typeof saved.at==='number'&&Date.now()-saved.at>24*60*60*1000)return null;
  return saved as FeedPosition;
 }catch{return null}
}

function findCard(postId:string){
 return Array.from(document.querySelectorAll<HTMLElement>('.blog-card[data-post-id]')).find(card=>card.dataset.postId===postId)??null;
}

export function savedFeedUrl(postId?:string,current?:string){
 const saved=readPosition();
 if(!saved)return '/blog';
 if(!/^\/blog(?:\?page=[1-9]\d*)?$/.test(saved.url))return '/blog';
 if(postId&&saved.postId!==postId)return '/blog';
 if(current&&saved.postId!==current)return '/blog';
 return saved.url;
}

function restoreFeedPosition(){
 const saved=readPosition();
 if(!saved||saved.url!==location.pathname+location.search)return;
 const card=findCard(saved.postId);
 if(card){
  const delta=card.getBoundingClientRect().top-saved.top;
  if(Math.abs(delta)>0.5)window.scrollBy(0,delta);
 }else window.scrollTo(0,saved.scrollY);
}

export function FeedHistory(){
 useEffect(()=>{
  const save=(event:MouseEvent)=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const target=event.target instanceof Element?event.target:null;
   const link=target?.closest<HTMLAnchorElement>('a[href^="/blog/"]');
   const card=link?.closest<HTMLElement>('.blog-card[data-post-id]');
   const postId=card?.dataset.postId;
   if(!link||!card||!postId||link.target==='_blank')return;
   try{
    const saved:FeedPosition={url:location.pathname+location.search,postId,top:card.getBoundingClientRect().top,scrollY:window.scrollY,at:Date.now()};
    sessionStorage.setItem(feedHistoryKey,JSON.stringify(saved));
   }catch{/* The link still works when storage is unavailable. */}
  };
  document.addEventListener('click',save,true);
  const previous=history.scrollRestoration;
  history.scrollRestoration='manual';
  const saved=readPosition();
  const restoring=!!saved&&saved.url===location.pathname+location.search;
  if(restoring)document.documentElement.classList.add('feed-restoring');
  let cancelled=false;
  let interacted=false;
  const stopRestoring=()=>{interacted=true};
  const userEvents=['wheel','touchstart','pointerdown','keydown'] as const;
  for(const event of userEvents)window.addEventListener(event,stopRestoring,{passive:true});
  const restore=()=>{if(!cancelled&&!interacted)restoreFeedPosition()};
  const frame=requestAnimationFrame(()=>{restore();requestAnimationFrame(restore)});
  const timers=[50,180,400].map(ms=>window.setTimeout(restore,ms));
  const images=Array.from(document.querySelectorAll<HTMLImageElement>('.blog-card img'));
  for(const image of images)if(!image.complete)image.addEventListener('load',restore,{once:true});
  window.addEventListener('load',restore,{once:true});
  window.addEventListener('pageshow',restore);
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(restore);
  const page=document.querySelector('.blog-page');
  if(observer&&page)observer.observe(page);
  document.fonts?.ready.then(restore).catch(()=>{});
  return ()=>{
   cancelled=true;
   cancelAnimationFrame(frame);
   for(const timer of timers)clearTimeout(timer);
   for(const image of images)image.removeEventListener('load',restore);
   for(const event of userEvents)window.removeEventListener(event,stopRestoring);
   observer?.disconnect();
   window.removeEventListener('load',restore);
   window.removeEventListener('pageshow',restore);
   document.removeEventListener('click',save,true);
   if(restoring)document.documentElement.classList.remove('feed-restoring');
   history.scrollRestoration=previous;
  };
 },[]);
 return null;
}
