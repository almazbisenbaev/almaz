"use client";

import { useEffect, useRef, useState } from "react";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import { HIRE_URL, channels, external, intro, pickReviews, projects } from "../_shared/content";
import { BOOKS } from "./books";

const quotes = pickReviews("ux-and-business-oriented", "repeat-client", "real-estate-ui-design");
const pad = (n) => String(n).padStart(2, "0");

export default function Studio({ fontClassName }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [noGl, setNoGl] = useState(false);

  useEffect(() => {
    let engine;
    let cancelled = false;
    const root = rootRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    (async () => {
      // The spines and the neon sign are drawn with the page's own font.
      await document.fonts.ready;
      const fontFamily = getComputedStyle(root).fontFamily;
      const { createStudio } = await import("./engine");
      if (cancelled) return;
      try {
        engine = await createStudio({
          canvas: canvasRef.current,
          root,
          projects,
          reducedMotion,
          fontFamily,
          onReady: () => setReady(true),
        });
        if (cancelled) engine.dispose();
      } catch (error) {
        console.warn("Studio: WebGL unavailable, showing the flat version.", error);
        setNoGl(true);
      }
    })();

    return () => {
      cancelled = true;
      engine?.dispose();
    };
  }, []);

  return (
    <div ref={rootRef} className={`st ${fontClassName}${ready ? " is-ready" : ""}${noGl ? " st-nogl" : ""}`}>
      <div className="st-sky" aria-hidden="true" />
      <canvas ref={canvasRef} className="st-canvas" aria-hidden="true" />
      <div className="st-loader" aria-hidden="true"><span /></div>

      <header className="st-nav">
        <a href="#top" className="st-logo">
          <span className="st-logo-dot" aria-hidden="true" />almaz
        </a>
        <nav aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#stack">Stack</a>
          <a href="#reviews">Reviews</a>
        </nav>
        <a className="st-btn st-btn--sm" href={HIRE_URL} {...external()}>Hire me <ArrowUpRight className="h-[0.65em]" /></a>
      </header>

      <section id="top" className="st-hero" data-stop="hero">
        <div className="st-hero-copy">
          <p className="st-chip st-in" style={{ "--d": "100ms" }}><span className="st-live" /> Available for new projects</p>
          <h1 className="st-h1">
            <span className="st-in" style={{ "--d": "200ms" }}>Hi, I’m Almaz,</span>
            <span className="st-in st-h1-soft" style={{ "--d": "320ms" }}>a full-stack web developer.</span>
          </h1>
          <p className="st-lead st-in" style={{ "--d": "460ms" }}>{intro.pitch}</p>
          <ul className="st-stats st-in" style={{ "--d": "560ms" }}>
            {intro.stats.map((s) => (
              <li key={s.label}><b>{s.value}</b> {s.label}</li>
            ))}
          </ul>
          <div className="st-actions st-in" style={{ "--d": "660ms" }}>
            <a className="st-btn" href={HIRE_URL} {...external()}>Work with me <ArrowUpRight className="h-[0.7em]" /></a>
            <a className="st-btn st-btn--soft" href="#work">Look around the desk</a>
          </div>
        </div>
        <p className="st-hint st-in" style={{ "--d": "1000ms" }} aria-hidden="true">Scroll to pull up a chair <i /></p>
      </section>

      <section id="work" className="st-section" data-stop="work" style={{ "--h": `${110 + projects.length * 42}vh` }} aria-labelledby="st-work-title">
        <div className="st-sticky st-sticky--left">
          <div className="st-panel">
            <p className="st-eyebrow">01 · On the screen</p>
            <h2 id="st-work-title" className="st-h2">Recent projects</h2>
            <ol className="st-projects">
              {projects.map((project, i) => (
                <li key={project.name} data-project>
                  <a href={project.url} {...external(project.isExternal)}>
                    <span className="st-num">{pad(i + 1)}</span>
                    <span className="st-pname">{project.name}</span>
                    <span className="st-year">{project.year}</span>
                  </a>
                  <p className="st-pmeta">
                    {project.skills.join(" · ")}
                    {project.own ? " · My own product" : project.client ? ` · with ${project.client}` : ""}
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="st-fallback-img" src={project.image} alt="" loading="lazy" width={project.width} height={project.height} />
                </li>
              ))}
            </ol>
            <p className="st-note">Click the monitor to open the site on it.</p>
          </div>
        </div>
      </section>

      <section id="stack" className="st-section" data-stop="stack" style={{ "--h": `${110 + BOOKS.length * 26}vh` }} aria-labelledby="st-stack-title">
        <div className="st-sticky st-sticky--right">
          <div className="st-panel">
            <p className="st-eyebrow">02 · On the shelf</p>
            <h2 id="st-stack-title" className="st-h2">The stack</h2>
            <p className="st-lead">Well-thumbed, all of them.</p>
            <ul className="st-books">
              {BOOKS.map((book) => (
                <li key={book.name} data-book style={{ "--c": book.color }}>
                  <span className="st-swatch" aria-hidden="true" />
                  <b>{book.name}</b>
                  <span>{book.use}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="reviews" className="st-section" data-stop="reviews" style={{ "--h": "260vh" }} aria-labelledby="st-reviews-title">
        <div className="st-sticky st-sticky--left">
          <div className="st-panel">
            <p className="st-eyebrow">03 · On the wall</p>
            <h2 id="st-reviews-title" className="st-h2">5.0 on Upwork</h2>
            <div className="st-quotes">
              {quotes.map((quote) => (
                <figure key={quote.id} data-quote>
                  <blockquote>“{quote.quote}”</blockquote>
                  <figcaption>
                    <a href={quote.url} {...external()}>A client on {quote.source} <ArrowUpRight className="h-[0.65em]" /></a>
                  </figcaption>
                </figure>
              ))}
            </div>
            <div className="st-dots" aria-hidden="true">{quotes.map((q) => <i key={q.id} data-quote-dot />)}</div>
          </div>
        </div>
      </section>

      <section id="contact" className="st-section st-cta" data-stop="cta" style={{ "--h": "170vh" }} aria-labelledby="st-cta-title">
        <div className="st-sticky st-sticky--left">
          <div className="st-panel st-panel--cta">
            <p className="st-eyebrow">04 · After hours</p>
            <h2 id="st-cta-title" className="st-h2 st-h2--xl">Let’s build your next website.</h2>
            <p className="st-lead">
              A business website, an online store, or a web app with AI built in. Tell me what you
              need and I’ll suggest a way to build it.
            </p>
            <div className="st-actions">
              <a className="st-btn" href={HIRE_URL} {...external()}>Message me on Telegram <ArrowUpRight className="h-[0.7em]" /></a>
            </div>
            <footer className="st-footer">
              <ul>{channels.map((c) => <li key={c.label}><a href={c.href} {...external()}>{c.label}</a></li>)}</ul>
              <p>© {new Date().getFullYear()} {intro.fullName}</p>
            </footer>
          </div>
        </div>
      </section>
    </div>
  );
}
