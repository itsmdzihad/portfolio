export function Contact(){return <>
<section className="contact-section" id="contact">
      <div className="container">
        <div className="contact-card reveal">
          <div className="social-circles">
            <a className="social-circle" href="https://github.com/itsmdzihad" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.95c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.66.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>
            </a>
            <a className="social-circle" href="https://www.linkedin.com/in/itsmdzihad" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3V9zm7 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C21.6 8.65 22 11.2 22 14.5V21h-4v-5.7c0-1.36-.03-3.1-1.9-3.1-1.9 0-2.19 1.48-2.19 3v5.8H10V9z"/></svg>
            </a>
            <a className="social-circle" href="mailto:mdzihad2244@gmail.com" aria-label="Email">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>
            </a>
            <a className="social-circle" href="https://wa.me/8801812338213" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
            </a>
          </div>

          <h2 className="contact-heading">Want to get in touch? Drop me a line</h2>

          <form className="contact-form" id="contactForm" method="post" action="/api/contact">
            <input className="contact-trap" name="website" autoComplete="off" tabIndex={-1} aria-hidden="true" />
            <div className="form-row">
              <input className="form-input" type="text" id="contactName" name="name" autoComplete="name" maxLength={100} placeholder="Name" required />
              <input className="form-input" type="email" id="contactEmail" name="email" autoComplete="email" maxLength={254} placeholder="Email Address" required />
            </div>
            <textarea className="form-textarea" id="contactMsg" name="message" maxLength={5000} placeholder="Message" required></textarea>
            <div className="form-actions">
              <button className="pill-btn pill-btn--black" type="submit">Submit</button>
              <button className="pill-btn pill-btn--ghost copy-btn" type="button" data-copy="mdzihad2244@gmail.com">Copy Email</button>
              <button className="pill-btn pill-btn--ghost copy-btn" type="button" data-copy="+880****8213">Copy +880****8213</button>
            </div>
            <p className="contact-status" role="status" aria-live="polite"/>
          </form>
        </div>
      </div>
    </section>
</>}
