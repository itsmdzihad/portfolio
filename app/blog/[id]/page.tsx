import {notFound} from 'next/navigation';
import {postService} from '@/modules/content/content.service';
import {publicSite} from '@/modules/site/site.service';
import {author} from '@/modules/site/templates';
import {PostDetail} from '@/components/blog/PostDetail';
import {BackToPosts} from '@/components/blog/BackToPosts';
export const dynamic='force-dynamic';
export default async function PostPage({params}:{params:Promise<{id:string}>}){
 const post=await postService.getPublished((await params).id);
 if(!post)notFound();
 const profile=author(await publicSite());
 return <PostDetail post={post} profile={profile} priority>
  <BackToPosts className="return-link"/>
 </PostDetail>;
}
