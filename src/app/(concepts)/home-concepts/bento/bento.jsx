"use client";

/**
 * Concept N — Bento. The whole home page as one tidy grid of rounded tiles:
 * on a phone everything is in reach at a glance, and any project opens its
 * screenshots and details in a bottom sheet (a centred dialog on desktop).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronRight, ExternalLink } from "lucide-react";

import Button from "@/components/button/button";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import { channels } from "@/data/channels";
import { PROFILES } from "@/lib/site";
import { intro, shortReviews } from "../_shared/content";
import ProjectSheet from "./sheet";
import { PROJECTS, STACK, hashOf, projectFromHash, spanStyle, tileSizes } from "./tiles";

gsap.registerPlugin(ScrollTrigger);

/** Four of the short quotes, two from each platform, verbatim. */
const QUOTE_IDS = ["ux-and-business-oriented", "frontend-requirements", "quick-javascript-help", "responsive-communication"];
const QUOTES = QUOTE_IDS.map((id) => shortReviews.find((review) => review.id === id)).filter(Boolean);

const YOUTUBE = channels.find((channel) => channel.id === "youtube");
const BLOG = channels.find((channel) => channel.id === "blog");
const TELEGRAM_HANDLE = "@almazbisenbaev";

/** "8+" → { value: 8, decimals: 0, suffix: "+" }, so the number can count up. */
const parseStat = (text) => {
  const [, number, suffix] = text.match(/^([\d.]+)(.*)$/);
  return { value: parseFloat(number), decimals: number.split(".")[1]?.length ?? 0, suffix };
};

const [YEARS, SITES, RATING] = intro.stats;

/* Spans as [columns, rows] for phone (2 cols), tablet (4) and desktop (6);
   a row is half a column. A row of 1 grows to its content. */
const SPAN = {
  hero: spanStyle({ sm: [2, 1], md: [4, 1], lg: [4, 6] }),
  rating: spanStyle({ sm: [1, 4], md: [2, 2], lg: [2, 2] }),
  years: spanStyle({ sm: [1, 2], md: [1, 2], lg: [1, 2] }),
  sites: spanStyle({ sm: [1, 2], md: [1, 2], lg: [1, 2] }),
  stack: spanStyle({ sm: [2, 1], md: [4, 2], lg: [2, 2] }),
  quoteWide: spanStyle({ sm: [2, 1], md: [4, 2], lg: [3, 3] }),
  quote: spanStyle({ sm: [2, 1], md: [2, 3], lg: [3, 3] }),
  quoteSmall: spanStyle({ sm: [2, 1], md: [2, 3], lg: [2, 3] }),
  upwork: spanStyle({ sm: [2, 2], md: [2, 3], lg: [2, 3] }),
  contact: spanStyle({ sm: [2, 1], md: [4, 1], lg: [4, 6] }),
  channel: spanStyle({ sm: [2, 1], md: [2, 3], lg: [2, 2] }),
  telegram: spanStyle({ sm: [2, 2], md: [4, 2], lg: [2, 2] }),
};

const QUOTE_SPANS = [SPAN.quoteWide, SPAN.quote, SPAN.quoteSmall, SPAN.quoteSmall];

function Stars({ className = "" }) {
  return (
    <span className={`bn-stars ${className}`} aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20">
          <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" />
        </svg>
      ))}
    </span>
  );
}

/** The number is drawn from 0 when the tile comes into view; readers get the final value. */
function Stat({ stat, span, tint, wide = false, stars = false, index }) {
  return (
    <div
      className={`bn-t bn-stat${wide ? " bn-stat--rating" : ""} bn-enter-md`}
      style={{ ...span, "--tint": tint, "--i": index }}
    >
      <p className="bn-stat-value">
        <span className="bn-num" data-count={stat.value} aria-hidden="true">{stat.value}</span>
        <span className="bn-sr">{stat.value}</span>
      </p>
      <div className="bn-stat-foot">
        {stars && <Stars />}
        <p className="bn-stat-label">{stat.label}</p>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <div className="bn-t bn-hero bn-enter" style={{ ...SPAN.hero, "--i": 0 }}>
      <div className="bn-me">
        <Image
          src="/me.jpg"
          width={150}
          height={150}
          sizes="(max-width: 1023px) 88px, 112px"
          alt="Almaz Bissenbayev"
          className="bn-me-img"
          loading="eager"
          fetchPriority="high"
        />
        {/* The live hero's badge, styled by its global classes. */}
        <span className="intro-badge" aria-hidden="true">
          <span className="intro-badge-dot" />
          <span className="intro-badge-label">Available</span>
        </span>
      </div>
      <div className="bn-hero-copy">
        <h1 id="bn-hello" className="bn-h1">
          <span className="bn-h1-a">Hi, I&apos;m Almaz,</span>{" "}
          <span className="bn-h1-b">
            a&nbsp;<span className="bn-nowrap">Full-Stack</span> Web Developer
          </span>
        </h1>
        <p className="bn-lead">
          From WordPress and WooCommerce to Next.js apps with AI built in. 8+ years, 100+ sites shipped, 5.0 on Upwork.
        </p>
        <div className="bn-actions">
          <Button href={PROFILES.telegram} variant="black">
            <span>Work with me</span>
            <ArrowUpRight className="bn-arrow" />
          </Button>
          <Button href="#portfolio" variant="secondary">See my work</Button>
        </div>
      </div>
    </div>
  );
}

function Stack() {
  return (
    <div className="bn-t bn-stack bn-enter-md" style={{ ...SPAN.stack, "--i": 4 }}>
      <h2 className="bn-tile-label">Stack</h2>
      <ul className="bn-stack-grid">
        {STACK.map(({ name, icon: Icon, chip, ink }) => (
          <li key={name} className="bn-app">
            <span className="bn-app-icon" style={{ "--chip": chip, color: ink }}>
              <Icon aria-hidden="true" focusable="false" />
            </span>
            <span className="bn-app-name">{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProjectTile({ project, onOpen }) {
  const { name, year, image, width, height, recording, layout } = project;
  return (
    // The whole tile opens the sheet; the button inside the heading is the
    // keyboard and screen reader route to the same click.
    <li
      className="bn-t bn-proj bn-press"
      style={{ ...spanStyle(layout), "--focus": layout.focus, "--focus-wide": layout.focusWide ?? layout.focus, "--ar": width / height }}
      data-project={project.slug}
      data-wide={layout.sm[0] === 2 ? "" : undefined}
      data-playing="false"
      onClick={(event) => onOpen(project.name, event.currentTarget.querySelector(".bn-proj-btn"))}
    >
      <div className="bn-proj-media">
        <Image src={image} width={width} height={height} sizes={tileSizes(layout)} alt="" className="bn-proj-img" />
        {recording && (
          <video
            className="bn-proj-video"
            data-tile-video=""
            src={recording.src}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
          />
        )}
      </div>
      <span className="bn-proj-plus" aria-hidden="true">
        <svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" /></svg>
      </span>
      <div className="bn-proj-cap">
        <h3 className="bn-chip bn-chip-name">
          <button type="button" className="bn-proj-btn" aria-haspopup="dialog">{name}</button>
        </h3>
        <span className="bn-chip bn-chip-year">{year}</span>
      </div>
    </li>
  );
}

const QuoteMark = () => (
  <svg className="bn-quote-mark" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M12 12a1 1 0 0 0 1-1V8.558a1 1 0 0 0-1-1h-1.388q0-.527.062-1.054.093-.558.31-.992t.559-.683q.34-.279.868-.279V3q-.868 0-1.52.372a3.3 3.3 0 0 0-1.085.992 4.9 4.9 0 0 0-.62 1.458A7.7 7.7 0 0 0 9 7.558V11a1 1 0 0 0 1 1zm-6 0a1 1 0 0 0 1-1V8.558a1 1 0 0 0-1-1H4.612q0-.527.062-1.054.094-.558.31-.992.217-.434.559-.683.34-.279.868-.279V3q-.868 0-1.52.372a3.3 3.3 0 0 0-1.085.992 4.9 4.9 0 0 0-.62 1.458A7.7 7.7 0 0 0 3 7.558V11a1 1 0 0 0 1 1z" />
  </svg>
);

function QuoteTile({ review, span }) {
  return (
    <li className="bn-t bn-quote" style={span}>
      <figure>
        <QuoteMark />
        <blockquote>{review.quote}</blockquote>
        <figcaption>
          <a href={review.url} target="_blank" rel="noopener noreferrer" className="bn-quote-link">
            <ArrowUpRight className="bn-arrow" />
            View on {review.source}
          </a>
        </figcaption>
      </figure>
    </li>
  );
}

function UpworkTile() {
  return (
    <li className="bn-t bn-upwork bn-press" style={SPAN.upwork}>
      <a href={PROFILES.upwork} target="_blank" rel="noopener noreferrer" className="bn-tile-link">
        <span className="bn-upwork-top">
          <span className="bn-upwork-score">5.0</span>
          <Stars />
        </span>
        <span className="bn-upwork-label">on Upwork</span>
        <span className="bn-pill">
          All reviews <ArrowUpRight className="bn-arrow" />
        </span>
      </a>
    </li>
  );
}

function ContactTile() {
  return (
    <div className="bn-t bn-contact" style={SPAN.contact}>
      <div className="bn-contact-photo">
        <Image
          src="/images/me-2.jpg"
          alt="Almaz Bissenbayev - Web Developer"
          fill
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 40vw, 360px"
          className="bn-contact-img"
        />
      </div>
      <div className="bn-contact-copy">
        <h3 className="bn-contact-title">Let’s build your next website.</h3>
        <p className="bn-contact-desc">
          A business website, an online store, or a web app with AI built in. Tell me what you need and I’ll suggest a way to build it.
        </p>
        <div className="bn-contact-actions">
          <Button href={PROFILES.telegram} variant="telegram">
            Telegram
            <ExternalLink size={18} aria-hidden="true" />
          </Button>
          <Button href={PROFILES.whatsapp} variant="whatsapp">
            WhatsApp
            <ExternalLink size={18} aria-hidden="true" />
          </Button>
          <Button href={PROFILES.upwork} variant="outline-white">
            Hire me on Upwork
            <ExternalLink size={18} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function ChannelTile({ channel, tint, art }) {
  const external = channel.link.startsWith("http");
  return (
    <div className="bn-t bn-channel bn-press" style={{ ...SPAN.channel, "--tint": tint }}>
      <a
        href={channel.link}
        className="bn-tile-link"
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        <span className="bn-channel-art" aria-hidden="true">{art}</span>
        <span className="bn-channel-copy">
          <h3 className="bn-channel-title">{channel.title}</h3>
          <span className="bn-channel-desc">{channel.description}</span>
        </span>
        <span className="bn-pill bn-pill--black">
          {channel.cta}
          <ChevronRight size={16} aria-hidden="true" />
          {external && <span className="bn-sr"> (opens in a new tab)</span>}
        </span>
      </a>
    </div>
  );
}

const YouTubeArt = (
  <span className="bn-yt">
    <Image src="/me.jpg" alt="" width={96} height={96} sizes="56px" className="bn-yt-img" />
    <span className="bn-yt-badge">
      <svg viewBox="0 0 24 24">
        <path d="M6 6.7C6 4.9 7.6 4 9.1 4.9L18.7 10.5C20.2 11.4 20.2 12.6 18.7 13.5L9.1 19.1C7.6 20 6 19.1 6 17.3Z" fill="#ff0000" />
      </svg>
    </span>
  </span>
);

const BlogArt = (
  <span className="bn-blog-icon">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  </span>
);

function TelegramTile() {
  return (
    <div className="bn-t bn-tg bn-press" style={SPAN.telegram}>
      <a href={PROFILES.telegram} target="_blank" rel="noopener noreferrer" className="bn-tile-link">
        <span className="bn-tg-label">Telegram:</span>
        <span className="bn-tg-handle">{TELEGRAM_HANDLE}</span>
        <span className="bn-tg-go" aria-hidden="true">
          <ArrowUpRight className="bn-arrow" />
        </span>
      </a>
    </div>
  );
}

/**
 * Phones only: once the hero's buttons have scrolled away, the main action
 * waits at the bottom, in thumb reach, until the contact tile takes over.
 */
function Dock({ rootRef, sheetOpen }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const actions = root.querySelector(".bn-actions");
    const contact = root.querySelector(".bn-contact");
    const state = { pastHero: false, atContact: false };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === actions) state.pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        else state.atContact = entry.isIntersecting || entry.boundingClientRect.top < 0;
      });
      setShow(state.pastHero && !state.atContact);
    });
    observer.observe(actions);
    observer.observe(contact);
    return () => observer.disconnect();
  }, [rootRef]);

  const visible = show && !sheetOpen;
  return (
    <div className="bn-dock" data-show={visible} inert={!visible}>
      <Button href={PROFILES.telegram} variant="black">
        <span>Work with me</span>
        <ArrowUpRight className="bn-arrow" />
      </Button>
    </div>
  );
}

function Eyebrow({ id, children, aside }) {
  return (
    <div className="bn-eyebrow">
      <h2 id={id}>{children}</h2>
      {aside}
    </div>
  );
}

/**
 * Plays the tile recordings that are on screen, at most two at a time (the
 * most visible win), and none while the sheet is open or motion is reduced.
 */
function useTileVideos(rootRef, paused) {
  const pausedRef = useRef(paused);
  const pickRef = useRef(() => {});

  useEffect(() => {
    pausedRef.current = paused;
    pickRef.current();
  }, [paused]);

  useEffect(() => {
    const root = rootRef.current;
    const videos = [...root.querySelectorAll("video[data-tile-video]")];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ratios = new Map();

    const pick = () => {
      const live = pausedRef.current || reduce.matches
        ? []
        : videos
          .filter((video) => (ratios.get(video) ?? 0) >= 0.2)
          .sort((a, b) => ratios.get(b) - ratios.get(a))
          .slice(0, 2);
      videos.forEach((video) => {
        if (live.includes(video)) {
          video.play().catch(() => {});
        } else {
          if (!video.paused) video.pause();
          video.closest(".bn-proj").dataset.playing = "false";
        }
      });
    };
    pickRef.current = pick;

    const onPlaying = (event) => {
      event.currentTarget.closest(".bn-proj").dataset.playing = "true";
    };
    videos.forEach((video) => video.addEventListener("playing", onPlaying));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => ratios.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0));
        pick();
      },
      { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] }
    );
    videos.forEach((video) => observer.observe(video));
    reduce.addEventListener("change", pick);

    return () => {
      observer.disconnect();
      reduce.removeEventListener("change", pick);
      videos.forEach((video) => {
        video.removeEventListener("playing", onPlaying);
        video.pause();
      });
      pickRef.current = () => {};
    };
  }, [rootRef]);
}

/** Tiles below the fold rise into place in a quick stagger as their row arrives; the stats count up once. */
function useReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
        (context) => {
          const { motion } = context.conditions;
          const fold = window.innerHeight * 0.92;

          // Tiles already on screen stay put; the hero has its own CSS entrance.
          const targets = gsap.utils.toArray(".bn-t, .bn-eyebrow", root).filter(
            (el) => getComputedStyle(el).animationName === "none" && el.getBoundingClientRect().top > fold
          );
          gsap.set(targets, motion ? { opacity: 0, y: 44 } : { opacity: 0 });
          ScrollTrigger.batch(targets, {
            start: "top 95%",
            once: true,
            onEnter: (batch) =>
              gsap.to(
                batch,
                motion
                  ? { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.07, overwrite: true, clearProps: "transform" }
                  : { opacity: 1, duration: 0.5, stagger: 0.04, overwrite: true }
              ),
          });

          gsap.utils.toArray("[data-count]", root).forEach((el) => {
            const { value, decimals, suffix } = parseStat(el.dataset.count);
            const format = (n) => `${n.toFixed(decimals)}${suffix}`;
            // Take over from the CSS fallback that keeps the final value hidden.
            el.style.animation = "none";
            el.style.opacity = "1";
            if (!motion) {
              el.textContent = format(value);
              return;
            }
            const state = { n: 0 };
            el.textContent = format(0);
            ScrollTrigger.create({
              trigger: el,
              start: "top 92%",
              once: true,
              onEnter: () =>
                gsap.to(state, {
                  n: value,
                  duration: value > 10 ? 1.5 : 1.1,
                  delay: 0.2,
                  ease: "power2.out",
                  onUpdate: () => {
                    el.textContent = format(decimals ? state.n : Math.round(state.n));
                  },
                }),
            });
          });
        }
      );
    }, root);
    return () => ctx.revert();
  }, [rootRef]);
}

export default function Bento() {
  const rootRef = useRef(null);
  const originRef = useRef(null);
  const [openName, setOpenName] = useState(null);
  const project = PROJECTS.find((item) => item.name === openName) ?? null;

  useTileVideos(rootRef, project !== null);
  useReveal(rootRef);

  const tileButton = (name) =>
    rootRef.current?.querySelector(`[data-project="${PROJECTS.find((item) => item.name === name)?.slug}"] .bn-proj-btn`);

  // The open project lives in the URL hash, so the back button closes the
  // sheet and a link to #project-… opens it.
  useEffect(() => {
    const sync = () => {
      const fromHash = projectFromHash(window.location.hash);
      if (fromHash) originRef.current = tileButton(fromHash.name);
      setOpenName(fromHash?.name ?? null);
    };
    const initial = projectFromHash(window.location.hash);
    let frame = 0;
    if (initial) {
      // A shared link: bring the tile on screen first, so the sheet grows out
      // of it and settles back into it.
      tileButton(initial.name)?.closest(".bn-proj")?.scrollIntoView({ block: "center" });
      frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(sync);
      });
    }
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  const openProject = useCallback((name, button) => {
    originRef.current = button;
    const hash = hashOf(name);
    if (window.location.hash !== hash) window.history.pushState({ bnSheet: true }, "", hash);
    setOpenName(name);
  }, []);

  const closeProject = useCallback(() => {
    setOpenName(null);
    if (!projectFromHash(window.location.hash)) return;
    // Opened here: step back, so Back does not reopen it. Opened from a link:
    // drop the hash in place.
    if (window.history.state?.bnSheet) window.history.back();
    else window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }, []);

  return (
    <>
      <div ref={rootRef} className="bn-body site-container">
        <section className="bn-section" aria-labelledby="bn-hello">
          <div className="bn-grid bn-grid--intro">
            <Hero />
            <Stat stat={RATING} span={SPAN.rating} tint="#EFD81C33" wide stars index={1} />
            <Stat stat={YEARS} span={SPAN.years} tint="#5ED3F333" index={2} />
            <Stat stat={SITES} span={SPAN.sites} tint="#EB4C1C26" index={3} />
            <Stack />
          </div>
        </section>

        <section id="portfolio" className="bn-section" aria-labelledby="bn-work">
          <Eyebrow
            id="bn-work"
            aside={
              <p className="bn-eyebrow-aside">
                <span className="bn-touch">Tap a project for details</span>
                <span className="bn-mouse">Click a project for details</span>
              </p>
            }
          >
            Work
          </Eyebrow>
          <ul className="bn-grid">
            {PROJECTS.map((item) => (
              <ProjectTile key={item.name} project={item} onOpen={openProject} />
            ))}
          </ul>
        </section>

        <section className="bn-section" aria-labelledby="bn-reviews">
          <Eyebrow id="bn-reviews">Reviews</Eyebrow>
          <ul className="bn-grid">
            {QUOTES.slice(0, 3).map((review, i) => (
              <QuoteTile key={review.id} review={review} span={QUOTE_SPANS[i]} />
            ))}
            <UpworkTile />
            {QUOTES.slice(3).map((review) => (
              <QuoteTile key={review.id} review={review} span={QUOTE_SPANS[3]} />
            ))}
          </ul>
        </section>

        <section className="bn-section" aria-labelledby="bn-contact">
          <Eyebrow id="bn-contact">Contact</Eyebrow>
          <div className="bn-grid">
            <ContactTile />
            <ChannelTile channel={YOUTUBE} tint="#EB4C1C1F" art={YouTubeArt} />
            <ChannelTile channel={BLOG} tint="#0671BE1C" art={BlogArt} />
            <TelegramTile />
          </div>
        </section>
      </div>

      {/* Outside the grid: the grid is a size container, which would trap a
          fixed element inside it. */}
      <Dock rootRef={rootRef} sheetOpen={project !== null} />
      <ProjectSheet project={project} originRef={originRef} onClose={closeProject} />
    </>
  );
}
