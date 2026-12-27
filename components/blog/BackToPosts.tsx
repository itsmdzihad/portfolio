'use client';
import {useEffect,useState} from 'react';
import {savedFeedUrl} from './FeedHistory';

export function BackToPosts({className='nav-back-posts'}:{className?:string}){
 const [href,setHref]=useState('/blog');
 useEffect(()=>{
  const current=document.querySelector<HTMLElement>('.blog-card[data-detail]')?.dataset.postId;
  setHref(savedFeedUrl(current));
 },[]);
 return <a className={className} href={href}>← Back to all posts</a>;
}
