import {DashboardLink} from '@/components/DashboardLink';

export function BlogNav({owner}:{owner:boolean}){
 return <nav aria-label="Blog navigation">
  <a href="/">← Portfolio</a>
  <a href="/blog">Blog</a>
  <DashboardLink owner={owner}/>
 </nav>;
}
