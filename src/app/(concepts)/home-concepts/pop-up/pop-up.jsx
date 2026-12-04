"use client";

import { useEffect, useRef, useState } from "react";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import { HIRE_URL, channels, external, intro, pickReviews, projects, stack } from "../_shared/content";
import { SPREADS } from "./art";

const quotes = pickReviews("ux-and-business-oriented", "frontend-requirements", "quick-javascript-help");
const LAST = SPREADS.length - 1;
// Brand colours too dark to show on the blue are lifted to cream.
const dot = (hex) => (parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16) < 120 ? "#f6efe1" : hex);

const Arrow = ({ back }) => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" style={back ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M4 10h11M10.5 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function PopUp({ fontClassName }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [spread, setSpread] = useState(0);
  const [project, setProject] = useState(0);
  const [quote, setQuote] = useState(0);
  const [ready, setReady] = useState(false);
  const [noGl, setNoGl] = useState(false);
  const [turned, setTurned] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const root = rootRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    (async () => {
      // The book is printed with the page's own typefaces, so wait for them.
      const style = getComputedStyle(root);
      const fonts = {
        display: style.getPropertyValue("--pu-display").trim() || "serif",
        sans: style.getPropertyValue("--pu-sans").trim() || "sans-serif",
      };
      await Promise.all([
        document.fonts.load(`100px ${fonts.display.split(",")[0]}`),
        document.fonts.load(`700 24px ${fonts.sans.split(",")[0]}`),
        document.fonts.load(`500 24px ${fonts.sans.split(",")[0]}`),
      ]).catch(() => {});
      const { createPopUp } = await import("./engine");
      if (cancelled) return;
      try {
        engineRef.current = createPopUp({
          canvas: canvasRef.current,
          root,
          projects,
          fonts,
          reducedMotion,
          onTurn: (index) => {
            setSpread(index);
            if (index > 0) setTurned(true);
          },
          onReady: () => setReady(true),
        });
      } catch (error) {
        console.warn("Pop-Up: WebGL unavailable, showing the flat version.", error);
        setNoGl(true);
      }
    })();
    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setProject(project);
  }, [project]);

  // Arrow keys and the wheel turn the pages too.
  useEffect(() => {
    let travelled = 0;
    let lastTurn = 0;
    const onWheel = (event) => {
      if (event.target.closest?.(".pu-panel") && window.innerWidth <= 900) return;
      const t = performance.now();
      if (t - lastTurn < 850) return;
      travelled += Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (Math.abs(travelled) > 60) {
        engineRef.current?.step(travelled > 0 ? 1 : -1);
        travelled = 0;
        lastTurn = t;
      }
    };
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (["ArrowRight", "PageDown"].includes(event.key)) engineRef.current?.step(1);
      else if (["ArrowLeft", "PageUp"].includes(event.key)) engineRef.current?.step(-1);
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const go = (index) => engineRef.current?.go(index);
  // Without the book every section is simply on the page.
  const card = (index) => ({
    className: "pu-card",
    "data-active": noGl || spread === index,
    inert: !noGl && spread !== index,
  });
  const picked = projects[project];

  return (
    <div ref={rootRef} className={`pu ${fontClassName}${ready ? " is-ready" : ""}${noGl ? " pu-nogl" : ""}`}>
      <canvas ref={canvasRef} className="pu-canvas" aria-hidden="true" />
      <div className="pu-stage" data-stage aria-hidden="true" />

      <header className="pu-nav">
        <button type="button" className="pu-logo" onClick={() => go(0)} aria-label="almaz, back to the first page">
          almaz
        </button>
        <a className="pu-btn pu-btn-small" href={HIRE_URL} {...external()}>
          Hire me <ArrowUpRight className="h-[0.65em]" />
        </a>
      </header>

      <div className="pu-panel">
        <section {...card(0)}>
          <p className="pu-eyebrow">A pop-up portfolio</p>
          <h1>Hi, I’m Almaz, a <span className="pu-nowrap">full-stack</span> web developer.</h1>
          <p className="pu-lead">{intro.pitch}</p>
          <dl className="pu-stats">
            {intro.stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.value}</dt>
                <dd>{stat.label}</dd>
              </div>
            ))}
          </dl>
          <div className="pu-actions">
            <a className="pu-btn" href={HIRE_URL} {...external()}>
              Hire me <ArrowUpRight className="h-[0.65em]" />
            </a>
            {!noGl && (
              <button type="button" className="pu-more" onClick={() => go(1)}>
                Turn the page <Arrow />
              </button>
            )}
          </div>
        </section>

        <section {...card(1)}>
          <p className="pu-eyebrow">Work</p>
          <h2>Recent projects</h2>
          <ul className="pu-work">
            {projects.map((item, i) => (
              <li key={item.name}>
                <a
                  href={item.url}
                  {...external(item.isExternal)}
                  aria-current={i === project ? "true" : undefined}
                  onMouseEnter={() => setProject(i)}
                  onFocus={() => setProject(i)}
                  onClick={(event) => {
                    // On a touch screen the first tap shows the project in the book, the second opens it.
                    if (i !== project) {
                      event.preventDefault();
                      setProject(i);
                    }
                  }}
                >
                  <span>{item.name}</span>
                  <span className="pu-work-year">{item.year}</span>
                  <ArrowUpRight className="pu-work-arrow h-[0.6em]" />
                </a>
              </li>
            ))}
          </ul>
          <p className="pu-note">{picked.skills.join(" · ")}</p>
        </section>

        <section {...card(2)}>
          <p className="pu-eyebrow">Stack</p>
          <h2>What I build with</h2>
          <p className="pu-lead">{intro.pitch}</p>
          <ul className="pu-chips">
            {stack.map((tool) => (
              <li key={tool.name}>
                <i style={{ background: dot(tool.color) }} aria-hidden="true" />
                {tool.name}
              </li>
            ))}
          </ul>
        </section>

        <section {...card(3)}>
          <p className="pu-eyebrow">Reviews</p>
          <h2>5.0 on Upwork</h2>
          <blockquote className="pu-quote">
            <p>“{quotes[quote].quote}”</p>
            <footer>
              <a href={quotes[quote].url} {...external()}>
                A client on {quotes[quote].source} <ArrowUpRight className="h-[0.6em]" />
              </a>
            </footer>
          </blockquote>
          <div className="pu-quote-nav">
            <button type="button" onClick={() => setQuote((q) => (q + quotes.length - 1) % quotes.length)} aria-label="Previous review">
              <Arrow back />
            </button>
            <span>{quote + 1} / {quotes.length}</span>
            <button type="button" onClick={() => setQuote((q) => (q + 1) % quotes.length)} aria-label="Next review">
              <Arrow />
            </button>
          </div>
        </section>

        <section {...card(4)}>
          <p className="pu-eyebrow">Contact</p>
          <h2>Let’s build your next website.</h2>
          <p className="pu-lead">
            A business website, an online store, or a web app with AI built in. Tell me what you need and I’ll suggest a way to build it.
          </p>
          <div className="pu-actions">
            <a className="pu-btn" href={HIRE_URL} {...external()}>
              Message me on Telegram <ArrowUpRight className="h-[0.65em]" />
            </a>
          </div>
          <ul className="pu-channels">
            {channels.map((channel) => (
              <li key={channel.label}>
                <a href={channel.href} {...external()}>{channel.label}</a>
              </li>
            ))}
          </ul>
          <p className="pu-foot">© {new Date().getFullYear()} {intro.fullName}</p>
        </section>
      </div>

      {!noGl && (
        <nav className="pu-pager" aria-label="Pages">
          <button type="button" className="pu-turn" onClick={() => go(spread - 1)} disabled={spread === 0} aria-label="Previous page">
            <Arrow back />
          </button>
          <ol>
            {SPREADS.map((item, i) => (
              <li key={item.id}>
                <button type="button" aria-current={i === spread ? "page" : undefined} onClick={() => go(i)}>
                  {item.label}
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="pu-turn" onClick={() => go(spread + 1)} disabled={spread === LAST} aria-label="Next page">
            <Arrow />
          </button>
        </nav>
      )}
      {!noGl && <p className={`pu-hint${turned ? " is-gone" : ""}`} aria-hidden="true">Drag a page to turn it</p>}
    </div>
  );
}
