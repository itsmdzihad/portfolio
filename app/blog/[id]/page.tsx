import {notFound} from 'next/navigation';
import {postService} from '@/modules/content/content.service';
import {FeedPost} from '@/components/blog/FeedPost';
import {BackToPosts} from '@/components/blog/BackToPosts';
import {PostVideo} from '@/components/blog/PostVideo';
import {hasPostVideo,postVideoSrc} from '@/components/blog/video';
export const dynamic='force-dynamic';
export default async function PostPage({params}:{params:Promise<{id:string}>}){
 const post=await postService.getPublished((await params).id);
 if(!post)notFound();
 const video=postVideoSrc(post.video,post.body);
 const hasVideo=!!video&&hasPostVideo(video);
 return <div className={hasVideo?'blog-detail blog-detail--video':'blog-detail'}>
  <FeedPost detail post={post}/>
  {hasVideo&&<PostVideo src={video} title={post.title}/>}
  <BackToPosts className="return-link"/>
 </div>;
}
