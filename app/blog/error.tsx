"use client";
export default function ErrorPage({reset}:{reset:()=>void}){return <section className="blog-card"><h2>The blog is temporarily unavailable</h2><button type="button" onClick={reset}>Try again</button></section>}
