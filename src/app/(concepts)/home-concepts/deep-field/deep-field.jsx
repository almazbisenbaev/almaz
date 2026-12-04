"use client";

import { useEffect, useRef, useState } from "react";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import { HIRE_URL, channels, external, intro, pickReviews, projects } from "../_shared/content";

const quotes = pickReviews("ux-and-business-oriented", "responsive-communication", "quick-javascript-help");
const pad = (n) => String(n).padStart(2, "0");

/** Splits a line into words that rise in one after another on load. */
function Rise({ children, delay = 0 }) {
  return children.split(" ").map((word, i) => (
    <span key={i}>
      <span className="df-word" style={{ "--d": `${delay + i * 70}ms` }}>
        <span>{word}</span>
      </span>{" "}
    </span>
  ));
}

export default function DeepField({ fontClassName }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const cursorRef = useRef(null);
  const [hovered, setHovered] = useState(null);
  const [noGl, setNoGl] = useState(false);

  useEffect(() => {
    let engine;
    let cancelled = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    import("./engine").then(({ createDeepField }) => {
      if (cancelled) return;
      try {
        engine = createDeepField({
          canvas: canvasRef.current,
          root: rootRef.current,
          projects,
          reducedMotion,
          onHover: setHovered,
        });
        rootRef.current.dataset.ready = "true";
      } catch (error) {
        console.warn("Deep Field: WebGL unavailable, showing the flat version.", error);
        setNoGl(true);
      }
    });

    // Keyboard users: a focused link scrolls its section into the camera's view.
    const onFocusIn = (event) => {
      const anchor = event.target.closest("[data-k]");
      if (!anchor || !event.target.matches(":focus-visible")) return;
      const rect = anchor.getBoundingClientRect();
      window.scrollTo({ top: rect.top + window.scrollY + rect.height / 2 - window.innerHeight / 2 });
    };
    const onPointerMove = (event) => {
      cursorRef.current?.style.setProperty("transform", `translate3d(${event.clientX}px, ${event.clientY}px, 0)`);
    };
    const root = rootRef.current;
    root.addEventListener("focusin", onFocusIn);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      cancelled = true;
      engine?.dispose();
      root.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <div ref={rootRef} className={`df ${fontClassName}${noGl ? " df-nogl" : ""}${hovered ? " is-pointing" : ""}`}>
      <canvas ref={canvasRef} className="df-canvas" aria-hidden="true" />
      <div className="df-vignette" aria-hidden="true" />
      <div className="df-wash" aria-hidden="true" />
      <div className="df-grain" aria-hidden="true" />

      <div ref={cursorRef} className="df-cursor" aria-hidden="true">
        <span className={hovered ? "is-on" : ""}>
          {hovered ? <>Open {hovered.name} <ArrowUpRight className="h-[0.7em]" /></> : null}
        </span>
      </div>

      <header className="df-nav">
        <a href="#top" className="df-logo" aria-label="Almaz Bissenbayev, back to top">
          <span className="df-logo-mark" aria-hidden="true" />
          almaz<span className="df-dim">.bissenbayev</span>
        </a>
        <nav aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#reviews">Reviews</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="df-btn df-btn--ghost df-btn--sm" href={HIRE_URL} {...external()}>
          Hire me <ArrowUpRight className="h-[0.65em]" />
        </a>
      </header>

      <aside className="df-hud" aria-hidden="true">
        <div className="df-hud-row">
          <span className="df-hud-pulse" />
          <span data-hud-label>Intro</span>
        </div>
        <div className="df-hud-row df-hud-meta">
          <span>Depth <b data-hud-depth>000.00</b></span>
          <span>V <b data-hud-speed>000.0</b> u/s</span>
        </div>
      </aside>
      <div className="df-rail" aria-hidden="true">
        <span data-hud-bar />
      </div>

      <section id="top" className="df-hero" data-k="hero">
        <div className="df-hero-copy">
          <p className="df-eyebrow df-enter" style={{ "--d": "100ms" }}>
            <span className="df-live" /> Available for new projects
          </p>
          <h1 className="df-h1">
            <span className="df-line"><Rise delay={180}>Hi, I’m Almaz,</Rise></span>
            <span className="df-line df-italic"><Rise delay={380}>a full-stack</Rise></span>
            <span className="df-line"><Rise delay={540}>web developer.</Rise></span>
          </h1>
          <p className="df-lead df-enter" style={{ "--d": "800ms" }}>
            {intro.pitch} {intro.stats.map((s) => `${s.value} ${s.label}`).join(", ")}.
          </p>
          <div className="df-actions df-enter" style={{ "--d": "950ms" }}>
            <a className="df-btn" href={HIRE_URL} {...external()}>
              Work with me <ArrowUpRight className="h-[0.7em]" />
            </a>
            <a className="df-btn df-btn--ghost" href="#work">Fly through my work</a>
          </div>
        </div>
        <div className="df-scrollcue df-enter" style={{ "--d": "1300ms" }} aria-hidden="true">
          <span>Scroll to fly</span>
          <i />
        </div>
      </section>

      <section id="work" className="df-intro" data-k="intro" aria-labelledby="df-work-title">
        <div className="df-sticky">
          <p className="df-eyebrow">Portfolio · {pad(projects.length)} launches</p>
          <h2 id="df-work-title" className="df-h2">Recent <em>projects</em></h2>
          <p className="df-lead">
            Client sites first, then a few things I built for myself. Point at a screen to look closer;
            click it to open the site.
          </p>
        </div>
      </section>

      {projects.map((project, i) => (
        <article
          key={project.name}
          className="df-project"
          data-k="project"
          data-i={i}
          data-side={i % 2 === 0 ? "right" : "left"}
          aria-labelledby={`df-p-${i}`}
        >
          <div className="df-label">
            <p className="df-index">
              <b>{pad(i + 1)}</b> / {pad(projects.length)} · {project.year}
            </p>
            <h3 id={`df-p-${i}`} className="df-h3">{project.name}</h3>
            <p className="df-meta">{project.own ? "My own product" : project.client ? `Built with ${project.client}` : "Client project"}</p>
            <ul className="df-tags">
              {project.skills.map((skill) => <li key={skill}>{skill}</li>)}
            </ul>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="df-fallback-img" src={project.image} alt="" loading="lazy" width={project.width} height={project.height} />
            <a className="df-link" href={project.url} {...external(project.isExternal)}>
              {project.buttonText} <ArrowUpRight className="h-[0.65em]" />
            </a>
          </div>
        </article>
      ))}

      <section id="reviews" className="df-reviews" data-k="reviews" aria-labelledby="df-reviews-title">
        <div className="df-sticky">
          <p className="df-eyebrow">Reviews · 5.0 on Upwork</p>
          <h2 id="df-reviews-title" className="df-h2">Out here, <em>people talk.</em></h2>
          <p className="df-lead">Word for word, from Upwork and Freelancer.</p>
        </div>
      </section>

      {quotes.map((quote, i) => (
        <figure key={quote.id} className="df-quote" data-k="quote" data-i={i}>
          <div className="df-quote-inner">
            <blockquote>“{quote.quote}”</blockquote>
            <figcaption>
              <a href={quote.url} {...external()}>Client on {quote.source} <ArrowUpRight className="h-[0.65em]" /></a>
            </figcaption>
          </div>
        </figure>
      ))}

      <section id="contact" className="df-cta" data-k="cta" aria-labelledby="df-cta-title">
        <div className="df-cta-inner">
          <p className="df-eyebrow">Contact</p>
          <h2 id="df-cta-title" className="df-h2 df-h2--cta">
            Let’s build your <em>next website.</em>
          </h2>
          <p className="df-lead">
            A business website, an online store, or a web app with AI built in. Tell me what you need
            and I’ll suggest a way to build it.
          </p>
          <div className="df-actions">
            <a className="df-btn df-btn--hot" href={HIRE_URL} {...external()}>
              Message me on Telegram <ArrowUpRight className="h-[0.7em]" />
            </a>
          </div>
          <footer className="df-footer">
            <ul>
              {channels.map((c) => (
                <li key={c.label}><a href={c.href} {...external()}>{c.label}</a></li>
              ))}
            </ul>
            <p>© {new Date().getFullYear()} {intro.fullName}</p>
          </footer>
        </div>
      </section>
    </div>
  );
}
