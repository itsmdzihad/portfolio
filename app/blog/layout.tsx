import '@fontsource-variable/plus-jakarta-sans';
import '../story.css';
import './blog.css';
export const metadata={title:'Blog · Md Kawsar Ahmed Zihad'};
export default function BlogLayout({children}:{children:React.ReactNode}){return <main className="blog-page"><nav><a href="/">← Portfolio</a><a href="/blog">Blog</a><a href="/dashboard">Dashboard ↗</a></nav>{children}</main>}
