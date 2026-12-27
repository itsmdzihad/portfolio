export function Footer(){return <>
<footer className="site-footer">
    <div className="container">
      <strong>🙌 Thanks for visiting!</strong>
      <span>© <span id="year"></span> Md Kawsar Ahmed Zihad · Dhaka, Bangladesh</span>
      <div className="footer-links"><a href="/blog">Blog</a>
        <a href="https://www.mdzihad.xyz" target="_blank" rel="noopener noreferrer">mdzihad.xyz</a>
        <a href="https://github.com/itsmdzihad" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="https://www.linkedin.com/in/itsmdzihad" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href="https://docs.google.com/document/d/1V4FZPQDqLVGhD4wTYHhoR4tmi9axeNv23NlrChkAczk/edit?usp=drive_link" target="_blank" rel="noopener noreferrer">Resume</a>
      </div>
    </div>
  </footer>

  
  <div className="modal" id="galleryModal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <div className="modal-dialog">
      <div className="modal-head">
        <div className="modal-title-wrap">
          <h3 id="modalTitle">Gallery</h3>
          <span className="modal-counter" id="modalCounter">1 / 1</span>
        </div>
        <button className="modal-close" id="modalClose" type="button" aria-label="Close modal">✕</button>
      </div>
      <div className="modal-stage">
        <button className="modal-nav prev" id="modalPrev" type="button" aria-label="Previous image">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <div className="modal-img-wrap">
          <img id="modalImg" alt="" />
        </div>
        <button className="modal-nav next" id="modalNext" type="button" aria-label="Next image">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
      <div className="modal-thumbs" id="modalThumbs"></div>
    </div>
  </div>

  <button className="back-to-top" id="backToTop" type="button" aria-label="Back to top" title="Back to top">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="18 15 12 9 6 15" />
    </svg>
  </button>

  <div className="toast" id="toast" role="status" aria-live="polite"></div>
</>}
