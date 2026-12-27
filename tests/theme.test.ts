import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const layout = readFileSync("app/layout.js", "utf8");
const initial = layout.match(/<html[^>]*data-theme="(.*?)"/)?.[1];
function load(saved?: string, blocked = false) {
  const dataset = { theme: initial };
  const attrs = new Map<string, string>();
  let click = () => {};
  const button = {
    setAttribute: (key: string, value: string) => attrs.set(key, value),
    addEventListener: (type: string, listener: () => void) => {
      if (type === "click") click = listener;
    },
  };
  const localStorage = {
    getItem(key: string) {
      if (blocked) throw new Error("Unavailable");
      return key === "zihad-portfolio-theme" ? saved : null;
    },
    setItem(key: string, value: string) {
      if (blocked) throw new Error("Unavailable");
      if (key === "zihad-portfolio-theme") saved = value;
    },
  };
  const document = { documentElement: { dataset }, getElementById: () => button,
    addEventListener: (_: string, listener: () => void) => listener(), };
  runInNewContext(layout.match(/const themeScript = `([\s\S]*?)`/)?.[1] ?? "", { document, localStorage, window: {} });
  return { get theme() { return dataset.theme; }, attrs, click, saved: () => saved };
}

test("all routes start dark unless a valid light preference is available before paint", () => {
  assert.equal(initial, "dark");
  assert.equal(load().theme, "dark");
  assert.equal(load("invalid").theme, "dark");
  assert.equal(load("dark").theme, "dark");
  assert.equal(load("light").theme, "light");
  assert.equal(load("light", true).theme, "dark");
});

test("theme button reports dark mode and persists both choices", () => {
  const page = load();
  assert.equal(page.attrs.get("aria-pressed"), "true");
  page.click();
  assert.equal(page.theme, "light");
  assert.equal(page.saved(), "light");
  assert.equal(page.attrs.get("aria-pressed"), "false");
  page.click();
  assert.equal(page.saved(), "dark");
  assert.equal(page.attrs.get("aria-pressed"), "true");
  const privatePage = load(undefined, true);
  privatePage.click();
  assert.equal(privatePage.theme, "light");
});

test("public pages, article previews and dashboard support the dark palette", () => {
  for (const file of ["blog/blog", "story", "dashboard/dashboard", "design"]) {
    const css = readFileSync(`app/${file}.css`, "utf8");
    assert.ok(css.includes('[data-theme="dark"]'), file);
    if (file === "dashboard/dashboard") {
      assert.match(css, /animation:none!important;transition:none!important/);
    }
  }
});

test("blog article links use the readable dark-theme link color", () => {
  const blog = readFileSync("app/blog/blog.css", "utf8");
  const story = readFileSync("app/story.css", "utf8");
  assert.match(blog, /\[data-theme="dark"\] \.blog-page\s*\{[^}]*--blog-link:\s*#b2b6ff/);
  assert.match(blog, /\.blog-page \.story a[^{]*\{[^}]*color:\s*var\(--blog-link\)/);
  assert.match(story, /html\[data-theme="dark"\] \.story a\s*\{[^}]*#b2b6ff/);
});
