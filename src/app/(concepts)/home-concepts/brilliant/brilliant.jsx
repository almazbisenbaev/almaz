"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import { HIRE_URL, channels, external, intro, pickReviews, projects, stack } from "../_shared/content";

const quotes = pickReviews("ux-and-business-oriented", "frontend-requirements", "quick-javascript-help");
const pad = (n) => String(n).padStart(2, "0");
// A jeweller grades a stone on its cut, its weight and its clarity.
const GRADES = ["Cut", "Carat", "Clarity"];

function Diamond({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d="M6.5 3h11L22 9 12 21 2 9l4.5-6Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M2 9h20M8.5 9 12 21l3.5-12M6.5 3l2 6 3.5-6 3.5 6 2-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export default function Brilliant({ fontClassName }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  // The project the stone points at, and the one before it (kept underneath
  // while the new cover wipes in).
  const [{ active, previous }, setShowing] = useState({ active: 0, previous: 0 });
  const setActive = (next) =>
    setShowing((now) => {
      const index = typeof next === "function" ? next(now.active) : next;
      return index === now.active ? now : { active: index, previous: now.active };
    });
  const [ready, setReady] = useState(false);
  const [noGl, setNoGl] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    (async () => {
      const { createBrilliant } = await import("./engine");
      if (cancelled) return;
      try {
        engineRef.current = createBrilliant({
          canvas: canvasRef.current,
          root: rootRef.current,
          projects,
          reducedMotion,
          onSelect: setActive,
          onReady: () => setReady(true),
        });
      } catch (error) {
        console.warn("Brilliant: WebGL unavailable, showing the flat version.", error);
        setNoGl(true);
      }
    })();
    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const project = projects[active];
  const step = (direction) => {
    if (engineRef.current) engineRef.current.step(direction);
    else setActive((i) => (i + direction + projects.length) % projects.length);
  };

  return (
    <div ref={rootRef} className={`br ${fontClassName}${ready ? " is-ready" : ""}${noGl ? " br-nogl" : ""}`}>
      <canvas ref={canvasRef} className="br-canvas" aria-hidden="true" />

      <header className="br-nav">
        <a href="#top" className="br-logo">
          <span className="br-logo-slot" data-slot="logo"><Diamond className="br-logo-glyph" /></span>
          almaz
        </a>
        <nav aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#reviews">Reviews</a>
          <a href="#stack">Stack</a>
        </nav>
        <a className="br-btn br-btn--sm" href={HIRE_URL} {...external()}>Hire me <ArrowUpRight className="h-[0.65em]" /></a>
      </header>

      <section id="top" className="br-hero">
        <div className="br-hero-copy">
          <p className="br-eyebrow br-in" style={{ "--d": "80ms" }}>
            <Diamond className="br-eyebrow-glyph" /> Almaz means “diamond”
          </p>
          <h1 className="br-h1">
            <span className="br-in" style={{ "--d": "160ms" }}>Hi, I’m Almaz,</span>
            <em className="br-in" style={{ "--d": "280ms" }}>a full-stack web developer.</em>
          </h1>
          <p className="br-lead br-in" style={{ "--d": "420ms" }}>{intro.pitch}</p>
          <div className="br-actions br-in" style={{ "--d": "520ms" }}>
            <a className="br-btn" href={HIRE_URL} {...external()}>Work with me <ArrowUpRight className="h-[0.7em]" /></a>
            <a className="br-btn br-btn--ghost" href="#work">See the work</a>
          </div>
          <dl className="br-grades br-in" style={{ "--d": "640ms" }}>
            {intro.stats.map((stat, i) => (
              <div key={stat.label}>
                <dt>{GRADES[i]}</dt>
                <dd><b>{stat.value}</b> {stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="br-stage br-in" style={{ "--d": "300ms" }} data-stage>
          <a
            className="br-cover"
            data-slot="cover"
            href={project.url}
            {...external(project.isExternal)}
            aria-label={`Open ${project.name}`}
          >
            {projects.map((p, i) => (
              <Image
                key={p.name}
                data-cover-img
                className={i === active ? "is-active" : i === previous ? "is-previous" : undefined}
                src={p.image}
                alt=""
                width={p.width}
                height={p.height}
                sizes="(max-width: 900px) 88vw, 48vw"
                priority={i === 0}
                loading={i === 0 ? undefined : "eager"}
              />
            ))}
            <span key={active} className="br-cover-sheen" aria-hidden="true" />
          </a>
          <div className="br-gem" data-slot="gem" aria-hidden="true" />
          <div className="br-caption" aria-live="polite">
            <p className="br-count"><b>{pad(active + 1)}</b> / {pad(projects.length)}</p>
            <div className="br-now" key={project.name}>
              <p className="br-now-name">{project.name}</p>
              <p className="br-now-meta">{project.year} · {project.skills.join(" · ")}</p>
            </div>
            <div className="br-steps">
              <button type="button" onClick={() => step(-1)} aria-label="Previous project">←</button>
              <button type="button" onClick={() => step(1)} aria-label="Next project">→</button>
            </div>
          </div>
          <p className="br-hint" aria-hidden="true">Drag the stone to turn it</p>
        </div>
      </section>

      <section id="work" className="br-section" aria-labelledby="br-work-title">
        <div className="br-head">
          <p className="br-eyebrow">01 · Work</p>
          <h2 id="br-work-title" className="br-h2">Recent <em>projects</em></h2>
        </div>
        <ul className="br-grid">
          {projects.map((p, i) => (
            <li key={p.name}>
              <a href={p.url} {...external(p.isExternal)} className="br-card">
                <span className="br-card-media" style={{ "--tone": p.tone }}>
                  <Image src={p.image} alt="" width={p.width} height={p.height} sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 30vw" />
                </span>
                <span className="br-card-row">
                  <span className="br-card-num">{pad(i + 1)}</span>
                  <span className="br-card-name">{p.name}</span>
                  <span className="br-card-year">{p.year}</span>
                </span>
                <span className="br-card-meta">
                  {p.skills.join(" · ")}
                  {p.own ? " · My own product" : p.client ? ` · with ${p.client}` : ""}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section id="reviews" className="br-section" aria-labelledby="br-reviews-title">
        <div className="br-head">
          <p className="br-eyebrow">02 · Reviews</p>
          <h2 id="br-reviews-title" className="br-h2">Graded <em>5.0</em> on Upwork</h2>
        </div>
        <div className="br-quotes">
          {quotes.map((quote) => (
            <figure key={quote.id}>
              <blockquote>“{quote.quote}”</blockquote>
              <figcaption>
                <a href={quote.url} {...external()}>A client on {quote.source} <ArrowUpRight className="h-[0.65em]" /></a>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="stack" className="br-section" aria-labelledby="br-stack-title">
        <div className="br-head">
          <p className="br-eyebrow">03 · Stack</p>
          <h2 id="br-stack-title" className="br-h2">The <em>tools</em></h2>
        </div>
        <ul className="br-stack">
          {stack.map((tool) => (
            <li key={tool.name} style={{ "--c": tool.color }}><i aria-hidden="true" />{tool.name}</li>
          ))}
        </ul>
      </section>

      <section id="contact" className="br-cta" aria-labelledby="br-cta-title">
        <div className="br-cta-copy">
          <p className="br-eyebrow">04 · Contact</p>
          <h2 id="br-cta-title" className="br-h2 br-h2--xl">Let’s build your <em>next website.</em></h2>
          <p className="br-lead">
            A business website, an online store, or a web app with AI built in. Tell me what you
            need and I’ll suggest a way to build it.
          </p>
          <div className="br-actions">
            <a className="br-btn" href={HIRE_URL} {...external()}>Message me on Telegram <ArrowUpRight className="h-[0.7em]" /></a>
          </div>
        </div>
        <div className="br-cta-gem" data-slot="cta" aria-hidden="true" />
        <footer className="br-footer">
          <ul>{channels.map((c) => <li key={c.label}><a href={c.href} {...external()}>{c.label}</a></li>)}</ul>
          <p>© {new Date().getFullYear()} {intro.fullName}</p>
        </footer>
      </section>
    </div>
  );
}
