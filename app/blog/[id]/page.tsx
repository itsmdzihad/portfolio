import {notFound} from 'next/navigation';
import {postService} from '@/modules/content/content.service';
import {FeedPost} from '@/components/blog/FeedPost';
import {BackToPosts} from '@/components/blog/BackToPosts';
export const dynamic='force-dynamic';
export default async function PostPage({params}:{params:Promise<{id:string}>}){
 const post=await postService.getPublished((await params).id);
 if(!post)notFound();
 return <><FeedPost detail post={post}/><BackToPosts className="return-link"/></>
}
