import Script from 'next/script';
import '@fontsource-variable/plus-jakarta-sans';
import '../design.css';
import '../motion.css';
import {publicSite} from '@/modules/site/site.service';
import {findGroup,galleryData,renderSection} from '@/modules/site/templates';
import {admin} from '@/lib/auth';
import {projectService} from '@/modules/content/content.service';
import {latestPosts} from '@/modules/content/post-queries';
import {postHasVideo} from '@/components/blog/video';
export const dynamic='force-dynamic';
export async function generateMetadata(){
 const settings=findGroup(await publicSite(),'settings');
 return {title:settings.hidden||settings.rows[0]?.hidden?'Portfolio':settings.rows[0].fields[0].value};
}
export default async function Home(){
 const [site,projects,posts,owner]=await Promise.all([publicSite(),projectService.list().catch(()=>[]),latestPosts().catch(()=>[]),admin()]);
 const blog=renderSection('blog',site);
 return <>{renderSection('navbar',site,[],owner)}<main id="top" data-galleries={JSON.stringify(galleryData(site))}>
 {renderSection('hero',site)}{renderSection('experience',site)}{renderSection('highlights',site)}{renderSection('work',site)}
 {renderSection('directory',site,projects)}
 {blog&&<section className="directory-section" id="blog"><div className="container">{blog}
 {posts.map(post=><a key={post._id} href={'/blog/'+post._id} className="latest-row reveal"><span>{postHasVideo(post)?'Video':'Article'}</span><strong>{post.title}</strong><span>↗</span></a>)}</div></section>}
 {renderSection('certificates',site)}{renderSection('contact',site)}</main>{renderSection('footer',site)}<Script src="/portfolio.js" strategy="afterInteractive"/></>}
