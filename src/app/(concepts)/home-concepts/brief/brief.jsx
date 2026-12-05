"use client";

/**
 * Concept O — Brief. The page asks what you are building and rearranges
 * itself around the answer: the matching work comes first (a GSAP Flip),
 * then the tools for that kind of job, and the contact card names it. The
 * choice lives in the URL (?need=website|store|app) so a filtered page can
 * be shared. Which project counts as what is decided in ./needs.js.
 */
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ArrowRight, ArrowUpRight as LinkArrow, ExternalLink, Images, Pause, Play, X } from "lucide-react";

import Button from "@/components/button/button";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import LazyVideo from "@/components/lazy-video/lazy-video";
import ProjectCredit from "@/components/portfolio/project-credit";
import { ReviewCard } from "@/components/reviews-section/reviews-section";
import { PROFILES } from "@/lib/site";
import { pickReviews } from "../_shared/content";
import { CheckGlyph, GLYPHS } from "./glyphs";
import { CHOICES, NEEDS, OPTIONS, PROJECTS, countLine, isHit, isNeed, matches, projectsFor } from "./needs";
import { TOOLS, toolsFor } from "./tools";

gsap.registerPlugin(Flip, ScrollToPlugin);

const REDUCED = "(prefers-reduced-motion: reduce)";
const COVER_SIZES = "(max-width: 767px) 100vw, (max-width: 1535px) 50vw, 740px";
const BAR_OPTIONS = ["all", ...CHOICES];
const QUOTES = pickReviews("ux-and-business-oriented", "responsive-communication", "quick-javascript-help");
const HEADINGS = [...new Set(OPTIONS.map((key) => NEEDS[key].heading))];

const isExternal = (url) => url.startsWith("//") || url.startsWith("http");
const linkProps = (url) => (isExternal(url) ? { target: "_blank", rel: "noopener noreferrer" } : {});

/** Each word in its own clip, so the heading rises line by line on load. */
function Words({ text, from = 0 }) {
  const words = text.split(" ");
  return words.map((word, i) => (
    <Fragment key={i}>
      <span className="bf-w"><span className="bf-wi" style={{ "--i": from + i }}>{word}</span></span>
      {i < words.length - 1 ? " " : null}
    </Fragment>
  ));
}

/** Arrow keys, Home and End move the choice, as in any radio group. */
function radioKeys(options, current, onChoose, origin) {
  return (event) => {
    const i = options.indexOf(current);
    const last = options.length - 1;
    const next = {
      ArrowRight: options[i === last ? 0 : i + 1],
      ArrowDown: options[i === last ? 0 : i + 1],
      ArrowLeft: options[i === 0 ? last : i - 1],
      ArrowUp: options[i === 0 ? last : i - 1],
      Home: options[0],
      End: options[last],
    }[event.key];
    if (!next) return;
    event.preventDefault();
    onChoose(next, origin);
    event.currentTarget.querySelector(`[data-need="${next}"]`)?.focus({ preventScroll: true });
  };
}

/* ── Hero ─────────────────────────────────────────────────────────── */

function Hero({ heroRef }) {
  return (
    <section ref={heroRef} className="intro-wrapper bf-hero" aria-labelledby="bf-title">
      <div className="site-container">
        <div className="intro">
          <h1 id="bf-title" className="intro-text">
            <span><Words text="Hi, I’m Almaz," /></span>
            <span className="intro-me bf-me">
              <Image className="intro-me-picture" src="/me.jpg" width={150} height={150}
                sizes="(max-width: 767px) 120px, (max-width: 1199px) 125px, 146px"
                alt="Almaz Bissenbayev" loading="eager" fetchPriority="high" />
              <span className="intro-badge" aria-hidden="true">
                <span className="intro-badge-dot" />
                <span className="intro-badge-label">Available</span>
              </span>
            </span>
            <span> <Words text={"a Full-Stack Web Developer"} from={3} /></span>
          </h1>
          <div className="intro-pitch">
            <p className="intro-lead bf-lead">
              From WordPress and WooCommerce to Next.js apps with AI built in. 8+ years, 100+ sites shipped, 5.0 on Upwork.
            </p>
            <div className="intro-actions bf-actions">
              <Button href={PROFILES.telegram} variant="black">
                <span>Work with me</span>
                <ArrowUpRight className="h-[0.7em]" />
              </Button>
              <Button href="#portfolio" variant="secondary">See my work</Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── The chooser ──────────────────────────────────────────────────── */

function Chooser({ need, onChoose, chooserRef }) {
  const total = PROJECTS.length;
  return (
    <section ref={chooserRef} className="bf-choose" aria-labelledby="bf-q">
      <div className="site-container">
        <div className="bf-choose-grid" role="radiogroup" aria-labelledby="bf-q"
          onKeyDown={radioKeys(OPTIONS, need, onChoose, "chooser")}>
          <p id="bf-q" className="bf-eyebrow bf-q">What are you building?</p>
          <div className="bf-choices">
            {CHOICES.map((key, i) => {
              const Glyph = GLYPHS[key];
              const checked = need === key;
              const count = projectsFor(key).length;
              return (
                <button key={key} type="button" role="radio" aria-checked={checked} tabIndex={checked ? 0 : -1}
                  data-need={key} className="bf-choice" style={{ "--i": i }}
                  onClick={() => onChoose(key, "chooser")}>
                  <span className="bf-choice-icon"><Glyph /></span>
                  <span className="bf-choice-text">
                    <span className="bf-choice-title">{NEEDS[key].label}</span>
                    <span className="bf-choice-sub">
                      {count} {count === 1 ? "project" : "projects"} · {NEEDS[key].hint}
                    </span>
                  </span>
                  <span className="bf-radio" aria-hidden="true"><CheckGlyph /></span>
                </button>
              );
            })}
          </div>
          <button type="button" role="radio" aria-checked={need === "all"} tabIndex={need === "all" ? 0 : -1}
            data-need="all" className="bf-all" onClick={() => onChoose("all", "chooser")}>
            <GLYPHS.all className="bf-all-icon" />
            {NEEDS.all.label}
            <span className="bf-all-count">{total}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

/** The compact copy that follows you down the work and the tools. */
function Bar({ need, onChoose, shown }) {
  return (
    <div className="bf-bar" data-shown={shown || undefined} inert={!shown}>
      <div className="bf-bar-in" role="radiogroup" aria-label="What are you building?"
        style={{ "--idx": BAR_OPTIONS.indexOf(need) }}
        onKeyDown={radioKeys(BAR_OPTIONS, need, onChoose, "bar")}>
        <span className="bf-bar-pill" aria-hidden="true" />
        {BAR_OPTIONS.map((key) => (
          <button key={key} type="button" role="radio" aria-checked={need === key}
            tabIndex={need === key ? 0 : -1} data-need={key} className="bf-seg"
            onClick={() => onChoose(key, "bar")}>
            {NEEDS[key].short}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── Work ─────────────────────────────────────────────────────────── */

function Card({ project, need, out }) {
  const [hovered, setActive] = useState(false);
  // Out of the current choice: no recording keeps playing behind display:none.
  const active = hovered && !out;
  const { name, image, url, media = [], hoverPreview = true } = project;
  const alternate = !hoverPreview ? undefined : media.find((item) => item.type === "video")
    ?? media.find((item) => item.src !== image && item.width >= item.height)
    ?? media.find((item) => item.src !== image);
  const Arrow = isExternal(url) ? LinkArrow : ArrowRight;
  const cover = (
    <Image src={image} fill sizes={COVER_SIZES} className="bf-cover-img"
      alt={media.find((item) => item.src === image)?.alt ?? ""} />
  );

  return (
    <li className="bf-card" data-out={out || undefined}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse" || !alternate) return;
        if (alternate.type === "video" && window.matchMedia(REDUCED).matches) return;
        setActive(true);
      }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") setActive(false); }}>
      <div className="bf-card-in">
        {alternate ? (
          <button type="button" className="bf-cover" aria-label={`Preview ${name}`} aria-pressed={active}
            onClick={() => setActive((on) => !on)}>
            {cover}
            {active && (
              <span className="bf-layer" onPlayingCapture={(event) => { event.currentTarget.dataset.ready = "true"; }}>
                {alternate.type === "video" ? (
                  <LazyVideo src={alternate.src} label={alternate.alt} className="bf-layer-media" />
                ) : (
                  <Image src={alternate.src} width={alternate.width} height={alternate.height} sizes={COVER_SIZES}
                    className="bf-layer-media" alt={alternate.alt} loading="eager"
                    onLoad={(event) => { event.currentTarget.parentElement.dataset.ready = "true"; }} />
                )}
              </span>
            )}
            {/* Touch has no hover, so the cover says it can be tapped. */}
            <span className="bf-peek" aria-hidden="true">
              {active ? (alternate.type === "video" ? <Pause size={15} /> : <X size={15} />)
                : (alternate.type === "video" ? <Play size={15} /> : <Images size={15} />)}
            </span>
          </button>
        ) : (
          <a className="bf-cover" href={url} tabIndex={-1} aria-hidden="true" {...linkProps(url)}>{cover}</a>
        )}
        <div className="bf-cap">
          <a className="bf-link" href={url} aria-label={`${project.buttonText} — ${name}`} {...linkProps(url)}>
            <h3 className="bf-name">{name}</h3>
            <span className="bf-arrow"><Arrow size={20} aria-hidden="true" /></span>
          </a>
          <p className="bf-skills">
            {project.skills.map((skill, i) => (
              <Fragment key={skill}>
                {i > 0 && " · "}
                <span className="bf-skill" data-hit={(!out && isHit(need, skill)) || undefined}>{skill}</span>
              </Fragment>
            ))}
          </p>
          <div className="bf-meta">
            <ProjectCredit project={project} />
            <time dateTime={project.year}>{project.year}</time>
          </div>
        </div>
      </div>
    </li>
  );
}

function Work({ need, onChoose, workRef, listRef }) {
  // Matching projects first, in the live order; the rest wait, hidden, at the end.
  const ordered = [...PROJECTS.filter((p) => matches(need, p)), ...PROJECTS.filter((p) => !matches(need, p))];
  const Glyph = GLYPHS[need];
  return (
    <section id="portfolio" ref={workRef} aria-labelledby="portfolio-title" className="site-container bf-work">
      <header className="bf-work-head">
        <p className="bf-eyebrow">Portfolio</p>
        <h2 id="portfolio-title" className="bf-h2">Recent projects</h2>
        <div className="bf-count-row">
          <p className="bf-count" aria-live="polite" aria-atomic="true">
            <span key={need} className="bf-count-in">
              <span className="bf-count-icon" aria-hidden="true"><Glyph /></span>
              {countLine(need)}
            </span>
          </p>
          {need !== "all" && (
            <button type="button" className="bf-reset" onClick={() => onChoose("all", "count")}>
              Show all {PROJECTS.length}
            </button>
          )}
        </div>
      </header>
      <ul ref={listRef} className="bf-list" aria-label="Project covers">
        {ordered.map((project) => (
          <Card key={project.name} project={project} need={need} out={!matches(need, project)} />
        ))}
      </ul>
    </section>
  );
}

/* ── Tools ────────────────────────────────────────────────────────── */

function Tools({ need, toolsRef, chipsRef }) {
  const used = toolsFor(need);
  const ordered = [...TOOLS.filter((t) => used.has(t.name)), ...TOOLS.filter((t) => !used.has(t.name))];
  return (
    <section ref={toolsRef} className="bf-tools" aria-labelledby="bf-tools-title">
      <div className="site-container">
        <header className="bf-tools-head">
          <div>
            <p className="bf-eyebrow">Stack</p>
            <h2 id="bf-tools-title" className="bf-h2-md">Tools for the job</h2>
          </div>
          <p className="bf-tools-for" aria-live="polite"><span key={need} className="bf-count-in">{NEEDS[need].tools}</span></p>
        </header>
        <ul ref={chipsRef} className="bf-chips" aria-label="Tools">
          {ordered.map(({ name, icon: Icon, dot, chip, ink }) => (
            <li key={name} className="bf-chip" data-out={!used.has(name) || undefined}
              style={{ backgroundColor: chip, color: ink }}>
              {Icon ? <Icon className="bf-chip-icon" aria-hidden="true" /> : <span className="bf-dot" style={{ background: dot }} aria-hidden="true" />}
              <span>{name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── Reviews ──────────────────────────────────────────────────────── */

function Stars() {
  return (
    <span className="bf-stars" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 20 20"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8L10 1.6Z" /></svg>
      ))}
    </span>
  );
}

function Reviews() {
  return (
    <section className="bf-reviews" aria-labelledby="bf-reviews-title">
      <div className="site-container">
        <header className="bf-reviews-head">
          <div>
            <p className="bf-eyebrow">Reviews</p>
            <h2 id="bf-reviews-title" className="bf-h2-md">What people say</h2>
          </div>
          <a className="bf-rating" href={PROFILES.upwork} target="_blank" rel="noopener noreferrer">
            <Stars />
            <span>5.0 on Upwork</span>
            <ArrowUpRight className="h-[0.62em]" />
          </a>
        </header>
        <div className="bf-reviews-grid">
          {QUOTES.map((review) => (
            <ReviewCard key={review.id} quote={review.quote} source={{ name: review.source, url: review.url }} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Contact ──────────────────────────────────────────────────────── */

function Contact({ need, contactRef }) {
  const phrase = (key, text) => <span className="bf-phrase" data-on={need === key || undefined}>{text}</span>;
  return (
    <section ref={contactRef} aria-labelledby="cta-title" className="site-container py-16 md:py-24 bf-contact">
      <div className="bf-cta bg-[#0A0A0A] relative overflow-hidden rounded-[32px] md:rounded-[40px] text-white border border-white/10 p-8 sm:p-12 lg:p-20"
        data-need={need}>
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-center">
          <div className="lg:col-span-7 flex flex-col justify-center">
            {/* All three headings share one cell, so the swap never moves the layout. */}
            <h2 id="cta-title" className="bf-cta-title text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-title leading-[1.08] text-white">
              {HEADINGS.map((heading) => {
                const on = heading === NEEDS[need].heading;
                return <span key={heading} className="bf-cta-line" data-on={on || undefined} aria-hidden={!on || undefined}>{heading}</span>;
              })}
            </h2>
            <p className="bf-cta-copy mt-6 text-base sm:text-xl text-neutral-300 leading-relaxed max-w-xl">
              {phrase("website", "A business website")}, {phrase("store", "an online store")}, or {phrase("app", "a web app with AI built in")}. Tell me what you need and I’ll suggest a way to build it.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Button href={PROFILES.telegram} variant="telegram" className="h-12 px-6">
                Telegram
                <ExternalLink size={18} />
              </Button>
              <Button href={PROFILES.whatsapp} variant="whatsapp" className="h-12 px-6">
                WhatsApp
                <ExternalLink size={18} />
              </Button>
              <Button href={PROFILES.upwork} variant="outline-white" className="h-12 px-6">
                Hire me on Upwork
                <ExternalLink size={18} />
              </Button>
            </div>
          </div>
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-[4/5] w-full rounded-2xl md:rounded-3xl overflow-hidden bg-neutral-900">
              <Image src="/images/me-2.jpg" alt="Almaz Bissenbayev - Web Developer" fill
                className="object-cover object-top" sizes="(max-width: 1024px) 100vw, 40vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── The page ─────────────────────────────────────────────────────── */

/** Bottom edge of the last visible child, i.e. the box's natural height. */
const contentHeight = (box) => {
  const shown = [...box.children].filter((el) => !el.hasAttribute("data-out"));
  const last = shown[shown.length - 1];
  return last ? last.offsetTop + last.offsetHeight : 0;
};

/**
 * Bring the work into view after a choice: from the bar always (its eyebrow
 * lands just under the bar), from the chooser only when the list is still far
 * down the screen. Returns how long the rearrangement should wait for it.
 */
function scrollToWork(head, origin, reduced, tweenRef) {
  if (origin === "count") return 0;
  const box = head.getBoundingClientRect();
  const gap = window.innerWidth < 768 ? 76 : 84;
  let y = null;
  if (origin === "bar") {
    const target = Math.max(0, window.scrollY + box.top - gap);
    if (Math.abs(window.scrollY - target) > 24) y = target;
  } else if (box.top > window.innerHeight * 0.74) {
    // Chosen low on the screen: lift the list so its first card shows.
    y = window.scrollY + box.top - window.innerHeight * 0.42;
  }
  if (y === null) return 0;
  tweenRef.current?.kill();
  if (reduced) {
    window.scrollTo(0, y);
    return 0;
  }
  const duration = gsap.utils.clamp(0.45, 0.95, 0.35 + Math.abs(window.scrollY - y) / 3600);
  tweenRef.current = gsap.to(window, { scrollTo: { y, autoKill: true }, duration, ease: "power3.inOut" });
  return origin === "bar" ? duration * 0.55 : 0.05;
}

export default function Brief({ initialNeed = "all" }) {
  const [need, setNeed] = useState(initialNeed);
  const [barShown, setBarShown] = useState(false);
  const [dockShown, setDockShown] = useState(false);
  const needRef = useRef(initialNeed);
  const pending = useRef(null);
  const scrollTween = useRef(null);
  const heroRef = useRef(null);
  const chooserRef = useRef(null);
  const workRef = useRef(null);
  const listRef = useRef(null);
  const toolsRef = useRef(null);
  const chipsRef = useRef(null);
  const contactRef = useRef(null);

  const workHead = () => workRef.current.querySelector(".bf-work-head");

  // A page restored from history may carry a different ?need than the server saw.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("need");
    if (isNeed(fromUrl) && fromUrl !== needRef.current) {
      needRef.current = fromUrl;
      setNeed(fromUrl);
    }
  }, []);

  function choose(next, origin) {
    const reduced = window.matchMedia(REDUCED).matches;
    if (next === needRef.current) {
      // Tapping the current choice in the bar still takes you to the work.
      if (origin === "bar") scrollToWork(workHead(), origin, reduced, scrollTween);
      return;
    }
    const list = listRef.current;
    const chips = chipsRef.current;
    // Heights first (mid-flip, if one is running), then positions. getState
    // also pushes a running flip to its end, so a quick second tap is clean.
    const workH = list.offsetHeight;
    const toolsH = chips.offsetHeight;
    pending.current = {
      origin,
      reduced,
      workH,
      toolsH,
      work: reduced ? null : Flip.getState([...list.children]),
      tools: reduced ? null : Flip.getState([...chips.children]),
    };
    if (!reduced) {
      // Hold both boxes at their old height through the re-render, so the
      // page below never jumps while the cards rearrange.
      list.style.height = `${workH}px`;
      chips.style.height = `${toolsH}px`;
    }
    needRef.current = next;
    setNeed(next);
    const url = new URL(window.location.href);
    if (next === "all") url.searchParams.delete("need");
    else url.searchParams.set("need", next);
    window.history.replaceState(null, "", url);
  }

  // The rearrangement, right after React has put the new order in the DOM.
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    const list = listRef.current;
    const chips = chipsRef.current;
    const root = document.documentElement;

    if (p.reduced) {
      scrollToWork(workHead(), p.origin, true, scrollTween);
      gsap.fromTo([list, chips], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out", overwrite: true });
      return;
    }

    // The browser must not "help" by anchoring the scroll to a moving card.
    root.style.overflowAnchor = "none";
    const delay = scrollToWork(workHead(), p.origin, false, scrollTween);
    const workEnd = contentHeight(list);
    const toolsEnd = contentHeight(chips);
    const staying = [...list.children].filter((el) => !el.hasAttribute("data-out")).length;

    list.classList.add("is-flipping");
    // Out-easing: cards set off at once and spend their time settling, so a
    // card arriving from far down the list is on screen almost immediately.
    const work = Flip.from(p.work, {
      duration: 0.9,
      ease: "expo.out",
      absolute: true,
      zIndex: 2,
      stagger: 0.06,
      delay,
      // Flip places absolute cards with x/y, so arrivals rise with yPercent.
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, yPercent: 16, scale: 1 },
        { autoAlpha: 1, yPercent: 0, duration: 0.8, delay: 0.08, stagger: 0.08, ease: "expo.out" }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.94, duration: 0.32, ease: "power2.in" }),
      onComplete: () => {
        list.classList.remove("is-flipping");
        root.style.overflowAnchor = "";
      },
    });
    work.fromTo(list, { height: p.workH }, {
      height: workEnd, duration: 0.9 + 0.06 * Math.max(0, staying - 1), ease: "power3.inOut", clearProps: "height",
    }, 0);

    const tools = Flip.from(p.tools, {
      duration: 0.6,
      ease: "power3.inOut",
      absolute: true,
      stagger: 0.03,
      delay: delay + 0.1,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.6 },
        { autoAlpha: 1, scale: 1, duration: 0.5, delay: 0.2, stagger: 0.04, ease: "back.out(1.7)" }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.6, duration: 0.28, ease: "power2.in" }),
    });
    tools.fromTo(chips, { height: p.toolsH }, { height: toolsEnd, duration: 0.6, ease: "power3.inOut", clearProps: "height" }, 0);
  }, [need]);

  // The compact bar shows over the work and the tools once the chooser is
  // scrolled away; the bottom button shows between the hero and the contact card.
  useEffect(() => {
    const tween = scrollTween;
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      // The options themselves, not the section's padding: once they are under
      // the bar's edge, the bar takes over.
      const chooser = chooserRef.current.querySelector(".bf-choose-grid").getBoundingClientRect();
      const tools = toolsRef.current.getBoundingClientRect();
      const hero = heroRef.current.getBoundingClientRect();
      const contact = contactRef.current.getBoundingClientRect();
      // On phones the bar spans the width and covers the top 64px; wider, it
      // is a small pill, so the chooser has to be fully gone.
      const edge = window.innerWidth < 768 ? 64 : 0;
      setBarShown(chooser.bottom < edge && tools.bottom > vh * 0.35);
      setDockShown(hero.bottom < 0 && contact.top > vh - 40);
    };
    const onScroll = () => { frame ||= window.requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      tween.current?.kill();
      document.documentElement.style.overflowAnchor = "";
    };
  }, []);

  return (
    <div className="bf-root" data-need={need}>
      <Hero heroRef={heroRef} />
      <Chooser need={need} onChoose={choose} chooserRef={chooserRef} />
      <Bar need={need} onChoose={choose} shown={barShown} />
      <Work need={need} onChoose={choose} workRef={workRef} listRef={listRef} />
      <Tools need={need} toolsRef={toolsRef} chipsRef={chipsRef} />
      <Reviews />
      <Contact need={need} contactRef={contactRef} />
      <a href={PROFILES.telegram} target="_blank" rel="noopener noreferrer" className="bf-dock"
        data-shown={dockShown || undefined} inert={!dockShown}>
        Work with me
        <ArrowUpRight className="h-[0.7em]" />
      </a>
    </div>
  );
}
