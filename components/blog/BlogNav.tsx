import {DashboardLink} from '@/components/DashboardLink';
import {BackToPosts} from './BackToPosts';

export function BlogNav({owner}:{owner:boolean}){
 return <nav aria-label="Blog navigation">
  <BackToPosts/>
  <a className="nav-back-feed" href="/">← Portfolio</a>
  <a className="nav-back-portfolio" href="/" aria-label="Back to portfolio">← Portfolio</a>
  <a href="/blog">Blog</a>
  <DashboardLink owner={owner}/>
 </nav>;
}
