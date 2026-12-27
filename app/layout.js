import './loading.css';

export const metadata={title:'Md Kawsar Ahmed Zihad — Full Stack Engineer & Web Instructor'};

const themeScript = `
  try {
    if (localStorage.getItem('zihad-portfolio-theme') === 'light') {
      document.documentElement.dataset.theme = 'light';
    }
  } catch { /* Keep the server default when storage is blocked. */ }
  window.bindThemeToggle = function (button) {
    if (!button) return;
    const root = document.documentElement;
    function update() {
      const dark = root.dataset.theme === 'dark';
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('title', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
    update();
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      update();
      try { localStorage.setItem('zihad-portfolio-theme', root.dataset.theme); }
      catch { /* The current page can still switch themes. */ }
    });
  };
  document.addEventListener('DOMContentLoaded', () => {
    window.bindThemeToggle(document.getElementById('pageThemeToggle'));
  });
`;

export default function Layout({ children }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <button id="pageThemeToggle" type="button" aria-label="Toggle dark mode" suppressHydrationWarning>
          <span aria-hidden="true" />
        </button>
        {children}
      </body>
    </html>
  );
}
