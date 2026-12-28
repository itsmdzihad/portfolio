import '@fontsource-variable/plus-jakarta-sans';
import '../story.css';
import './blog.css';
import '../post-detail.css';
import {admin} from '@/lib/auth';
import {BlogNav} from '@/components/blog/BlogNav';
export const metadata={title:'Blog · Md Kawsar Ahmed Zihad'};
export default async function BlogLayout({children}:{children:React.ReactNode}){
 return <main className="blog-page"><BlogNav owner={await admin()}/>{children}</main>;
}
