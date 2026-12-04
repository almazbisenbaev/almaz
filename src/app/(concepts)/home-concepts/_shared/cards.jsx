"use client";

/**
 * The copy, tabs and top bar shared by the one-screen concepts. Each concept
 * brings its own world; these are the same five sections of real text and
 * links beside it. Styled by `cards.css` through `--cc-*` variables.
 */
import { useEffect, useRef } from "react";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import { HIRE_URL, channels, external, intro, projects, stack } from "./content";

export const SECTIONS = [
  { id: "hello", label: "Hello" },
  { id: "work", label: "Work" },
  { id: "stack", label: "Stack" },
  { id: "reviews", label: "Reviews" },
  { id: "contact", label: "Contact" },
];

export const Arrow = ({ back }) => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" style={back ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M4 10h11M10.5 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Arrow keys and the wheel move one step at a time. `step` may change between renders. */
export function useStepNav(step) {
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    let travelled = 0;
    let lastTurn = 0;
    const onWheel = (event) => {
      // A panel that really scrolls keeps the wheel to itself.
      const scroller = event.target.closest?.("[data-scrolls]");
      if (scroller && scroller.scrollHeight > scroller.clientHeight + 2) return;
      const t = performance.now();
      if (t - lastTurn < 850) return;
      travelled += Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (Math.abs(travelled) > 60) {
        latest.current(travelled > 0 ? 1 : -1);
        travelled = 0;
        lastTurn = t;
      }
    };
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (["ArrowRight", "PageDown"].includes(event.key)) latest.current(1);
      else if (["ArrowLeft", "PageUp"].includes(event.key)) latest.current(-1);
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}

export function ConceptNav({ onHome }) {
  return (
    <header className="cc-nav">
      <button type="button" className="cc-logo" onClick={onHome} aria-label="almaz, back to the start">
        almaz
      </button>
      <a className="cc-btn cc-btn-small" href={HIRE_URL} {...external()}>
        Hire me <ArrowUpRight className="h-[0.65em]" />
      </a>
    </header>
  );
}

export function ConceptTabs({ active, onGo, tabs = SECTIONS }) {
  return (
    <nav className="cc-tabs" aria-label="Sections">
      <ol>
        {tabs.map((tab, i) => (
          <li key={tab.id}>
            <button type="button" aria-current={i === active ? "page" : undefined} onClick={() => onGo(i)}>
              {tab.label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export const toolDot = (hex, onDark) => {
  const sum = parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
  return onDark && sum < 120 ? "#f1efe9" : hex;
};

/**
 * @param {number}  active    Which section shows.
 * @param {boolean} all       Show every section (the version without WebGL).
 * @param {string}  eyebrow   The line above the first heading.
 * @param {string}  nextLabel What the "go on" button on the first card says.
 */
export default function ConceptCards({
  active,
  all = false,
  project,
  onProject,
  quotes,
  quote,
  onQuote,
  onGo,
  eyebrow = "Web developer",
  nextLabel = "See the work",
  contactTitle = "Let’s build your next website.",
  onDark = false,
}) {
  const card = (index) => ({ className: "cc-card", "data-active": all || active === index, inert: !all && active !== index });
  const picked = projects[project];
  const review = quotes[quote];

  return (
    <div className="cc-panel" data-scrolls>
      <section {...card(0)}>
        <div className="cc-head">
          <p className="cc-eyebrow">{eyebrow}</p>
          <h1>Hi, I’m Almaz, a <span className="cc-nowrap">full-stack</span> web developer.</h1>
        </div>
        <div className="cc-body">
          <p className="cc-lead">{intro.pitch}</p>
          <dl className="cc-stats">
            {intro.stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.value}</dt>
                <dd>{stat.label}</dd>
              </div>
            ))}
          </dl>
          <div className="cc-actions">
            <a className="cc-btn" href={HIRE_URL} {...external()}>
              Hire me <ArrowUpRight className="h-[0.65em]" />
            </a>
            {!all && (
              <button type="button" className="cc-more" onClick={() => onGo(1)}>
                {nextLabel} <Arrow />
              </button>
            )}
          </div>
        </div>
      </section>

      <section {...card(1)}>
        <div className="cc-head">
          <p className="cc-eyebrow">Work</p>
          <h2>Recent projects</h2>
          <p className="cc-note">{picked.year} · {picked.skills.join(" · ")}</p>
        </div>
        <div className="cc-body">
          <ul className="cc-work">
            {projects.map((item, i) => (
              <li key={item.name}>
                <a
                  href={item.url}
                  {...external(item.isExternal)}
                  aria-current={i === project ? "true" : undefined}
                  onMouseEnter={() => onProject(i)}
                  onFocus={() => onProject(i)}
                  onClick={(event) => {
                    // On a touch screen the first tap shows the project, the second opens it.
                    if (i !== project) {
                      event.preventDefault();
                      onProject(i);
                    }
                  }}
                >
                  <span>{item.name}</span>
                  <ArrowUpRight className="cc-work-arrow h-[0.6em]" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section {...card(2)}>
        <div className="cc-head">
          <p className="cc-eyebrow">Stack</p>
          <h2>What I build with</h2>
        </div>
        <div className="cc-body">
          <p className="cc-lead">{intro.pitch}</p>
          <ul className="cc-chips">
            {stack.map((tool) => (
              <li key={tool.name}>
                <i style={{ background: toolDot(tool.color, onDark) }} aria-hidden="true" />
                {tool.name}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section {...card(3)}>
        <div className="cc-head">
          <p className="cc-eyebrow">Reviews</p>
          <h2>5.0 on Upwork</h2>
        </div>
        <div className="cc-body">
          <blockquote className="cc-quote">
            <p>“{review.quote}”</p>
            <footer>
              <a href={review.url} {...external()}>
                A client on {review.source} <ArrowUpRight className="h-[0.6em]" />
              </a>
            </footer>
          </blockquote>
          <div className="cc-quote-nav">
            <button type="button" className="cc-round" onClick={() => onQuote((quote + quotes.length - 1) % quotes.length)} aria-label="Previous review">
              <Arrow back />
            </button>
            <span>{quote + 1} / {quotes.length}</span>
            <button type="button" className="cc-round" onClick={() => onQuote((quote + 1) % quotes.length)} aria-label="Next review">
              <Arrow />
            </button>
          </div>
        </div>
      </section>

      <section {...card(4)}>
        <div className="cc-head">
          <p className="cc-eyebrow">Contact</p>
          <h2>{contactTitle}</h2>
        </div>
        <div className="cc-body">
          <p className="cc-lead">
            A business website, an online store, or a web app with AI built in. Tell me what you need and I’ll suggest a way to build it.
          </p>
          <div className="cc-actions">
            <a className="cc-btn" href={HIRE_URL} {...external()}>
              Message me on Telegram <ArrowUpRight className="h-[0.65em]" />
            </a>
          </div>
          <ul className="cc-channels">
            {channels.map((channel) => (
              <li key={channel.label}>
                <a href={channel.href} {...external()}>{channel.label}</a>
              </li>
            ))}
          </ul>
          <p className="cc-foot">© {new Date().getFullYear()} {intro.fullName}</p>
        </div>
      </section>
    </div>
  );
}
