"use client";

/**
 * Concept L — Deck. The live home page, made tactile: the projects start as a
 * hand of cards in the hero and are dealt onto the table as the portfolio
 * grid; the quotes are dealt onto a pile; the contact photo is the front card
 * of a small hand.
 */
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUpRight as LinkArrow, ExternalLink } from "lucide-react";

import Button from "@/components/button/button";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import LazyVideo from "@/components/lazy-video/lazy-video";
import ProjectCredit from "@/components/portfolio/project-credit";
import TechMarquee from "@/components/tech-marquee/tech-marquee";
import { portfolioProjects } from "@/data/works";
import { PROFILES } from "@/lib/site";
import { shortReviews } from "../_shared/content";
import { HAND, createHand } from "./hand";
import { ANGLES, createPile } from "./pile";

gsap.registerPlugin(ScrollTrigger);

const PROJECTS = portfolioProjects;
const QUOTES = shortReviews.slice(0, 5);
const COVER_SIZES = "(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 34vw";
const pad = (n) => String(n).padStart(2, "0");
const isExternal = (url) => url.startsWith("//") || url.startsWith("http");
const linkProps = (url) => (isExternal(url) ? { target: "_blank", rel: "noopener noreferrer" } : {});

const MEDIA = {
  deal: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
  phone: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
  still: "(prefers-reduced-motion: reduce)",
  hover: "(hover: hover) and (pointer: fine)",
};

/** The cover's own description where the data has one. */
const coverAlt = (project) =>
  project.media?.find((item) => item.src === project.image)?.alt ?? `${project.name} website cover`;

/** Each word in a clip, so a line can rise out of its own mask. */
function Words({ text }) {
  const words = text.split(" ");
  return words.map((word, i) => (
    <span key={i}>
      <span className="dk-w"><span className="dk-wi">{word}</span></span>
      {i < words.length - 1 ? " " : null}
    </span>
  ));
}

function Tile({ project, index }) {
  const [active, setActive] = useState(false);
  const { name, image, url, media = [], hoverPreview = true } = project;
  const alternate = !hoverPreview
    ? undefined
    : media.find((item) => item.type === "video")
      ?? media.find((item) => item.src !== image && item.width >= item.height)
      ?? media.find((item) => item.src !== image);
  const Arrow = isExternal(url) ? LinkArrow : ArrowRight;

  const show = () => {
    if (alternate?.type === "video" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setActive(true);
  };

  useEffect(() => {
    if (!active) return undefined;
    const dismiss = (event) => { if (event.key === "Escape") setActive(false); };
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [active]);

  return (
    <li className="dk-tile" data-index={index}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") show(); }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && !event.currentTarget.querySelector(":focus-visible")) setActive(false);
      }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setActive(false); }}>
      <button type="button" className="dk-frame" aria-label={`Preview ${name}`} aria-pressed={active}
        onClick={() => setActive((current) => !current)}>
        <span className="dk-zoom">
          <Image className="dk-cover" src={image} width={project.width} height={project.height}
            sizes={COVER_SIZES} alt={coverAlt(project)} loading={index < HAND ? "eager" : "lazy"} />
          {active && alternate && (
            <span className="dk-layer" onPlayingCapture={(event) => { event.currentTarget.dataset.ready = "true"; }}>
              {alternate.type === "video" ? (
                <LazyVideo src={alternate.src} label={alternate.alt} className="dk-layer-media" />
              ) : (
                <Image src={alternate.src} width={alternate.width} height={alternate.height} sizes={COVER_SIZES}
                  className="dk-layer-media" alt={alternate.alt} loading="eager"
                  onLoad={(event) => { event.currentTarget.parentElement.dataset.ready = "true"; }} />
              )}
            </span>
          )}
        </span>
      </button>
      <div className="dk-cap">
        <a className="dk-link" href={url} aria-label={`${project.buttonText} — ${name}`} {...linkProps(url)}>
          <h3 className="dk-name">{name}</h3>
          <span className="dk-arrow"><Arrow size={20} aria-hidden="true" /></span>
        </a>
        <p className="dk-skills">{project.skills.join(" · ")}</p>
        <div className="dk-meta">
          <ProjectCredit project={project} />
          <time dateTime={project.year}>{project.year}</time>
        </div>
      </div>
    </li>
  );
}

function QuoteMark() {
  return (
    <svg className="dk-q-mark" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M12 12a1 1 0 0 0 1-1V8.558a1 1 0 0 0-1-1h-1.388q0-.527.062-1.054.093-.558.31-.992t.559-.683q.34-.279.868-.279V3q-.868 0-1.52.372a3.3 3.3 0 0 0-1.085.992 4.9 4.9 0 0 0-.62 1.458A7.7 7.7 0 0 0 9 7.558V11a1 1 0 0 0 1 1zm-6 0a1 1 0 0 0 1-1V8.558a1 1 0 0 0-1-1H4.612q0-.527.062-1.054.094-.558.31-.992.217-.434.559-.683.34-.279.868-.279V3q-.868 0-1.52.372a3.3 3.3 0 0 0-1.085.992 4.9 4.9 0 0 0-.62 1.458A7.7 7.7 0 0 0 3 7.558V11a1 1 0 0 0 1 1z" />
    </svg>
  );
}

export default function Deck() {
  const rootRef = useRef(null);
  const entered = useRef(false);
  const ctaRef = useRef(null);

  // Hero entrance: once, on load.
  useEffect(() => {
    if (window.matchMedia(MEDIA.still).matches) return undefined;
    const root = rootRef.current;
    const hero = root.querySelector(".dk-hero");
    const title = root.querySelector(".dk-title");
    const pitch = root.querySelector(".dk-pitch").children;
    const words = [...title.querySelectorAll(".dk-wi")];
    // Group the words by the line they sit on, so whole lines rise together.
    const tops = [];
    const lineOf = words.map((word) => {
      const top = word.parentElement.offsetTop;
      let line = tops.findIndex((t) => Math.abs(t - top) < 12);
      if (line < 0) line = tops.push(top) - 1;
      return line;
    });
    const me = title.querySelector(".dk-me");
    const badge = title.querySelector(".intro-badge");
    const meLine = tops.findIndex((t) => Math.abs(t - me.offsetTop) < 40);

    hero.classList.add("is-in");
    gsap.set(words, { yPercent: 125 });
    gsap.set(me, { scale: 0.4, autoAlpha: 0 });
    gsap.set(badge, { scale: 0.6, autoAlpha: 0 });
    gsap.set(pitch, { y: 18, autoAlpha: 0 });

    const tl = gsap.timeline({ delay: 0.15, onComplete: () => title.classList.add("is-done") });
    words.forEach((word, i) => {
      tl.to(word, { yPercent: 0, duration: 1.05, ease: "expo.out" }, lineOf[i] * 0.09);
    });
    tl.to(me, { scale: 1, autoAlpha: 1, duration: 0.9, ease: "back.out(1.6)" }, Math.max(meLine, 0) * 0.09 + 0.12)
      .to(badge, { scale: 1, autoAlpha: 1, duration: 0.5, ease: "back.out(2)" }, ">-0.35")
      .to(pitch, { y: 0, autoAlpha: 1, duration: 0.9, ease: "expo.out", stagger: 0.08 }, 0.42);
    return () => tl.kill();
  }, []);

  // The hand, the deal and the pile, per media condition.
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(MEDIA, (context) => {
      const { deal, phone, hover } = context.conditions;
      const mode = deal ? "deal" : phone ? "phone" : "still";
      const root = rootRef.current;
      const all = (selector) => [...root.querySelectorAll(selector)];
      const c = {
        deal: root.querySelector(".dk-deal"),
        fanbox: root.querySelector(".dk-fanbox"),
        cards: all(".dk-card"),
        frames: all(".dk-frame"),
        tiles: all(".dk-tile"),
        workEyebrow: root.querySelector(".dk-work-head .dk-eyebrow"),
        workTitle: root.querySelector(".dk-h2-in"),
        copy: root.querySelector(".dk-copy"),
        reviews: root.querySelector(".dk-rev"),
        quotes: all(".dk-q"),
        counter: root.querySelector(".dk-rev-count strong"),
      };
      const stopHand = createHand({
        mode,
        hover,
        entered: entered.current,
        onEntered: () => { entered.current = true; },
        wrapper: c.deal,
        fanbox: c.fanbox,
        cards: c.cards,
        frames: c.frames,
        covers: c.frames.slice(0, HAND).map((frame) => frame.querySelector(".dk-cover")),
        captions: c.tiles.slice(0, HAND).map((tile) => tile.querySelector(".dk-cap")),
        risers: c.tiles.slice(HAND),
        eyebrow: c.workEyebrow,
        title: c.workTitle,
        copy: c.copy,
      });

      const stopPile = deal ? createPile({ section: c.reviews, cards: c.quotes, counter: c.counter }) : null;

      // Phones: the quotes are a plain stack whose slight angles straighten as each arrives.
      if (phone) {
        c.quotes.forEach((card, k) => {
          gsap.fromTo(card, { rotation: ANGLES[k] * 1.1, y: 36 }, {
            rotation: 0, y: 0, ease: "none",
            scrollTrigger: { trigger: card, start: "top bottom", end: "top 62%", scrub: true },
          });
        });
      }
      ScrollTrigger.refresh();

      return () => {
        stopHand();
        stopPile?.();
      };
    });
    return () => mm.revert();
  }, []);

  // Contact: the two covers behind the photo fan out once the card is in view.
  useEffect(() => {
    const hand = ctaRef.current;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      hand.classList.add("is-open");
      observer.disconnect();
    }, { threshold: 0.45 });
    observer.observe(hand);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="dk-root" ref={rootRef}>
      {/* The deal: a sticky stage holding the hero (with the hand) over the grid. */}
      <div className="dk-deal">
        <div className="dk-stage">
          <div className="dk-hero">
            <div className="site-container dk-hero-inner">
              <div className="dk-copy">
                <h1 className="dk-title">
                  <span className="dk-t1"><Words text="Hi, I’m Almaz," /></span>{" "}
                  <span className="dk-me">
                    <Image className="dk-me-pic" src="/me.jpg" width={150} height={150}
                      sizes="(max-width: 767px) 96px, 120px" alt="Almaz Bissenbayev" loading="eager" fetchPriority="high" />
                    <span className="intro-badge" aria-hidden="true">
                      <span className="intro-badge-dot" />
                      <span className="intro-badge-label">Available</span>
                    </span>
                  </span>{" "}
                  <span className="dk-t2"><Words text={"a Full-Stack Web Developer"} /></span>
                </h1>
                <div className="dk-pitch">
                  <p className="dk-lead">
                    From WordPress and WooCommerce to Next.js apps with AI built in. 8+ years, 100+ sites shipped, 5.0 on Upwork.
                  </p>
                  <div className="dk-actions">
                    <Button href={PROFILES.telegram} variant="black">
                      <span>Work with me</span>
                      <ArrowUpRight className="h-[0.7em]" />
                    </Button>
                    <Button href="#portfolio" variant="secondary">See my work</Button>
                  </div>
                </div>
              </div>

              {/* The same five projects as the first row and a half of the grid below. */}
              <div className="dk-fanbox" aria-hidden="true">
                {PROJECTS.slice(0, HAND).map((project, i) => (
                  <a key={project.name} className="dk-card" href={project.url} tabIndex={-1}
                    draggable={false} data-slot={i} {...linkProps(project.url)}>
                    <span className="dk-card-rest" />
                    <span className="dk-card-air" />
                    <span className="dk-card-face">
                      <Image src={project.image} width={project.width} height={project.height} sizes={COVER_SIZES}
                        alt="" draggable={false} loading="eager" fetchPriority={i === HAND - 1 ? "high" : undefined} />
                    </span>
                    <span className="dk-chip">{project.name}<ArrowUpRight className="h-[0.62em]" /></span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <section id="portfolio" className="dk-work" aria-labelledby="portfolio-title">
            <div className="site-container">
              <header className="dk-work-head">
                <p className="dk-eyebrow">Portfolio</p>
                <h2 id="portfolio-title" className="dk-h2">
                  <span className="dk-h2-line"><span className="dk-h2-in">Recent projects</span></span>
                </h2>
              </header>
              <ul className="dk-grid" aria-label="Project covers">
                {PROJECTS.map((project, i) => (
                  <Tile key={project.name} project={project} index={i} />
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>

      <div className="dk-marquee">
        <TechMarquee />
      </div>

      <section className="dk-rev" aria-labelledby="dk-rev-title">
        <div className="dk-rev-stage">
          <div className="site-container dk-rev-grid">
            <header className="dk-rev-copy">
              <p className="dk-eyebrow">Reviews</p>
              <h2 id="dk-rev-title" className="dk-h2 dk-rev-h2">What people say</h2>
              <p className="dk-rev-count" aria-hidden="true">
                <strong>01</strong> / {pad(QUOTES.length)}
              </p>
            </header>
            <ol className="dk-pile" aria-label="Client reviews">
              {QUOTES.map((review, i) => (
                <li key={review.id} className="dk-q">
                  <figure className="dk-q-card">
                    <QuoteMark />
                    <blockquote className="dk-q-text">{review.quote}</blockquote>
                    <figcaption className="dk-q-foot">
                      <span className="dk-q-n">{pad(i + 1)}</span>
                      <a className="dk-q-link" href={review.url} target="_blank" rel="noopener noreferrer">
                        View on {review.source}
                        <ArrowUpRight className="h-[0.62em]" />
                      </a>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section aria-labelledby="cta-title" className="site-container dk-cta-wrap">
        <div className="dk-cta">
          <div className="dk-cta-grid">
            <div className="dk-cta-copy">
              <h2 id="cta-title" className="dk-cta-title">Let’s build your next website.</h2>
              <p className="dk-cta-text">
                A business website, an online store, or a web app with AI built in. Tell me what you need and I’ll suggest a way to build it.
              </p>
              <div className="dk-cta-actions">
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
            <div className="dk-cta-hand" ref={ctaRef}>
              {[PROJECTS[0], PROJECTS[1]].map((project, i) => (
                <span key={project.name} className={`dk-cta-back dk-cta-back--${i ? "r" : "l"}`} aria-hidden="true">
                  <Image src={project.image} width={project.width} height={project.height} sizes="(max-width: 1023px) 80vw, 30vw" alt="" />
                </span>
              ))}
              <div className="dk-cta-photo">
                <Image src="/images/me-2.jpg" alt="Almaz Bissenbayev - Web Developer" fill
                  className="dk-cta-img" sizes="(max-width: 1024px) 100vw, 40vw" />
                <div className="dk-cta-shade" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
