import type {Project} from '@/modules/content/content.validation';
export function ProjectDirectory({projects}:{projects:Project[]}){return <section className="directory-section" id="github"><div className="container">
 <div className="section-bar reveal"><div><h2>Selected GitHub Repositories</h2><p>Live deployments and source code from <a href="https://github.com/itsmdzihad" target="_blank" rel="noreferrer"><strong>github.com/itsmdzihad</strong></a>.</p></div>
 <div className="filter-pills" role="group" aria-label="Filter repositories">{Object.entries({all:'All',fullstack:'Full-Stack',devops:'DevOps & Systems',ai:'AI & Campus'}).map(([key,label])=><button key={key} aria-pressed={key==='all'} className={'filter-btn'+(key==='all'?' active':'')} type="button" data-filter={key}>{label}</button>)}</div></div>
 <div className="repo-grid" id="repoGrid">{projects.map(p=><article className="repo-card reveal" key={p._id} id={'project-'+p._id} data-category={p.category}>
 <div>{p.cover&&<img loading="lazy" className="project-cover" src={p.cover} alt={p.alt}/>}<div className="repo-head"><h4>{p.title}</h4>{p.stack&&<span className="repo-lang">{p.stack}</span>}</div><p>{p.description}</p></div>
 <div className="repo-links">{p.links.map(({url,label},index)=><a key={index} href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}</div>
 </article>)}</div>{!projects.length&&<p>No projects published yet.</p>}</div></section>}
