import {DashboardLink} from '@/components/DashboardLink';

export function Navbar({owner=false}={}){return <>
<div className="floating-nav-wrap">
    <nav className="floating-nav" id="floatingNav" aria-label="Primary Navigation">
      <a className="nav-brand" href="#top">Md Zihad</a>
      <a href="#experience">Experience</a>
      <a href="#highlights">Highlights</a>
      <a href="#work">Work</a><a className="nav-blog" href="/blog">Blog</a>
      <DashboardLink owner={owner}/>
      <a className="nav-ext nav-ext--github" href="https://github.com/itsmdzihad" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
      <a className="nav-ext nav-ext--linkedin" href="https://www.linkedin.com/in/itsmdzihad" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
      <a className="nav-ext nav-ext--resume" href="https://docs.google.com/document/d/1V4FZPQDqLVGhD4wTYHhoR4tmi9axeNv23NlrChkAczk/edit?usp=drive_link" target="_blank" rel="noopener noreferrer">Resume ↗</a>
      <a className="nav-cta" href="#contact">Get in touch</a>
      <button className="theme-toggle" id="themeToggle" type="button" aria-label="Toggle dark mode" title="Toggle dark mode">
        <svg className="icon-moon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        <svg className="icon-sun" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
      </button>
      <button className="mobile-nav-btn" id="mobileNavBtn" type="button" aria-label="Toggle menu" aria-expanded="false" aria-controls="floatingNav">☰</button>
    </nav>
  </div>
</>}
