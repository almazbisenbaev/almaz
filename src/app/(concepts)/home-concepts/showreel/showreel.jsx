"use client";

import { Fragment, useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowRight, ExternalLink } from "lucide-react";

import Button from "@/components/button/button";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import ProjectCredit from "@/components/portfolio/project-credit";
import useScrollSkew from "@/hooks/use-scroll-skew";
import { PROFILES } from "@/lib/site";
import { chips, chipsAlt, pad, quotes, reel } from "./data";
import { createShowreelMotion } from "./motion";

/* Without JavaScript nothing waits for an entrance. */
const NO_SCRIPT_CSS = "<style>.sr-root .sr-pre{visibility:visible!important}</style>";

/** The live hero, word for word; the entrance is added by `motion.js`. */
function Hero() {
  const skewRef = useScrollSkew({ maxSkew: 3, velocityDivisor: 500 });

  return (
    <div className="intro-wrapper sr-hero">
      <div className="site-container">
        <div ref={skewRef} className="intro intro-scroll-skew">
          <h1 className="intro-text sr-hero-title">
            <span className="sr-hero-text sr-pre">Hi, I'm Almaz,</span>
            <span className="intro-me sr-hero-avatar sr-pre">
              <Image
                className="intro-me-picture"
                src="/me.jpg"
                width={150}
                height={150}
                sizes="(max-width: 767px) 120px, (max-width: 1199px) 125px, 146px"
                alt=""
                loading="eager"
                fetchPriority="high"
              />
              <span className="intro-badge sr-hero-badge" aria-hidden="true">
                <span className="intro-badge-dot" />
                <span className="intro-badge-label">Available</span>
              </span>
            </span>
            <span className="sr-hero-text sr-pre"> a&nbsp;Full-Stack Web Developer</span>
          </h1>
          <div className="intro-pitch">
            <p className="intro-lead sr-hero-lead sr-pre">
              From WordPress and WooCommerce to Next.js apps with AI built
              in. 8+ years, 100+ sites shipped, 5.0 on Upwork.
            </p>
            <div className="intro-actions sr-hero-actions sr-pre">
              <Button href={PROFILES.telegram} variant="black">
                <span>Work with me</span>
                <ArrowUpRight className="h-[0.7em]" />
              </Button>
              <Button href="#portfolio" variant="secondary">See my work</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const markReady = (event) => {
  event.currentTarget.dataset.ready = "true";
};

/** One project: a full-screen shot on wide screens, a card in a list below. */
function Slide({ project, first }) {
  const { recording } = project;
  const Arrow = project.external ? ArrowUpRight : ArrowRight;

  return (
    <li className="sr-slide" style={{ "--sr-tone": project.tone }}>
      <div className="sr-media">
        <div className="sr-media-in">
          <Image
            className="sr-img"
            src={project.image}
            alt={project.alt}
            fill
            sizes="100vw"
            loading={first ? "eager" : "lazy"}
          />
          {recording && (
            <video
              className="sr-video"
              src={recording.src}
              role="img"
              aria-label={recording.alt}
              muted
              loop
              playsInline
              preload="none"
              onPlaying={markReady}
            />
          )}
        </div>
      </div>
      <div className="sr-shade" aria-hidden="true" />
      <div className="sr-caption">
        {project.label && <p className="sr-label">{project.label}</p>}
        <h3 className="sr-name"><span className="sr-name-in">{project.name}</span></h3>
        <div className="sr-meta">
          <p className="sr-facts">
            <span className="sr-skills">{project.skills.join(" · ")}</span>
            <span className="sr-credit">
              <ProjectCredit project={project} />
              <time dateTime={project.year}>{project.year}</time>
            </span>
          </p>
          <Button
            href={project.url}
            variant="secondary"
            className="sr-visit"
            aria-label={`${project.buttonText} — ${project.name}`}
          >
            {project.buttonText}
            <Arrow className="sr-visit-arrow" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </li>
  );
}

function Reel() {
  const total = reel.length;

  return (
    <section id="portfolio" className="sr-reel" aria-labelledby="sr-reel-title">
      <header className="site-container sr-head sr-reel-head">
        <p className="sr-eyebrow">Portfolio</p>
        <h2 id="sr-reel-title" className="sr-h2">Recent projects</h2>
      </header>
      <div className="sr-stage" style={{ "--sr-n": total }}>
        <ol className="sr-track">
          {reel.map((project, i) => <Slide key={project.name} project={project} first={i === 0} />)}
        </ol>
        <div className="sr-hud" aria-hidden="true">
          <span className="sr-progress"><span className="sr-progress-fill" /></span>
          <Counter total={total} />
        </div>
      </div>
    </section>
  );
}

/** "01 / 09": the current number rolls on a strip as the reel moves. */
function Counter({ total }) {
  return (
    <span className="sr-count">
      <span className="sr-count-window">
        <span className="sr-count-strip">
          {Array.from({ length: total }, (_, i) => <span key={i}>{pad(i + 1)}</span>)}
        </span>
      </span>
      <span className="sr-count-total">/ {pad(total)}</span>
    </span>
  );
}

function ChipRow({ items, dir, hidden }) {
  return (
    <div className="sr-row" data-dir={dir} aria-hidden={hidden || undefined}>
      <div className="sr-row-in">
        {[0, 1, 2].map((copy) => (
          <ul key={copy} className="sr-chips" aria-hidden={copy > 0 || undefined}>
            {items.map(({ name, icon: Icon, chipColor, textColor }) => (
              <li key={name} className="sr-chip" style={{ backgroundColor: chipColor, color: textColor }}>
                <Icon className="sr-chip-icon" aria-hidden="true" />
                <span>{name}</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

function Stack() {
  return (
    <section className="sr-stack" aria-label="Tools I build with">
      <ChipRow items={chips} dir={-1} />
      <ChipRow items={chipsAlt} dir={1} hidden />
    </section>
  );
}

function Reviews() {
  const total = quotes.length;

  return (
    <section className="sr-reviews" aria-labelledby="sr-reviews-title">
      <header className="site-container sr-head sr-reviews-head">
        <p className="sr-eyebrow">Reviews</p>
        <h2 id="sr-reviews-title" className="sr-h2">What people say</h2>
      </header>
      <div className="sr-rstage">
        <ol className="site-container sr-quotes">
          {quotes.map((quote, i) => (
            <li key={quote.id} className="sr-quote">
              <figure className="sr-figure">
                <p className="sr-qindex" aria-hidden="true">{pad(i + 1)} / {pad(total)}</p>
                <blockquote className="sr-qtext">
                  <p>
                    <span className="sr-qw sr-qmark" aria-hidden="true">“</span>
                    {quote.words.map((word, j) => (
                      <Fragment key={j}>
                        <span className="sr-qw">{word}</span>
                        {j < quote.words.length - 1 ? " " : ""}
                      </Fragment>
                    ))}
                    <span className="sr-qw" aria-hidden="true">”</span>
                  </p>
                </blockquote>
                <figcaption className="sr-qsource">
                  <a href={quote.url} target="_blank" rel="noopener noreferrer">
                    View on {quote.source}
                    <ArrowUpRight className="h-[0.7em]" />
                  </a>
                </figcaption>
              </figure>
            </li>
          ))}
        </ol>
        <div className="site-container sr-rhud" aria-hidden="true">
          <span className="sr-bars">
            {quotes.map((quote) => <span key={quote.id} className="sr-bar"><span className="sr-bar-fill" /></span>)}
          </span>
          <Counter total={total} />
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section className="sr-cta" aria-labelledby="sr-cta-title">
      <div className="sr-cta-bg" aria-hidden="true" />
      <div className="sr-cta-in">
        <div className="sr-cta-copy">
          <h2 id="sr-cta-title" className="sr-cta-title">Let’s build your next website.</h2>
          <p className="sr-cta-desc">
            A business website, an online store, or a web app with AI built in. Tell me what you need and I’ll suggest a
            way to build it.
          </p>
          <div className="sr-cta-actions">
            <span className="sr-magnet">
              <Button href={PROFILES.telegram} variant="telegram" className="h-12 px-6">
                Telegram
                <ExternalLink size={18} aria-hidden="true" />
              </Button>
            </span>
            <span className="sr-magnet">
              <Button href={PROFILES.whatsapp} variant="whatsapp" className="h-12 px-6">
                WhatsApp
                <ExternalLink size={18} aria-hidden="true" />
              </Button>
            </span>
            <span className="sr-magnet">
              <Button href={PROFILES.upwork} variant="outline-white" className="h-12 px-6">
                Hire me on Upwork
                <ExternalLink size={18} aria-hidden="true" />
              </Button>
            </span>
          </div>
        </div>
        <div className="sr-cta-photo">
          <div className="sr-cta-photo-in">
            <Image
              className="sr-cta-img"
              src="/images/me-2.jpg"
              alt="Almaz Bissenbayev - Web Developer"
              fill
              sizes="(max-width: 1023px) 100vw, 40vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Showreel() {
  const rootRef = useRef(null);

  useEffect(() => createShowreelMotion(rootRef.current), []);

  return (
    <div ref={rootRef} className="sr-root">
      <noscript dangerouslySetInnerHTML={{ __html: NO_SCRIPT_CSS }} />
      <Hero />
      <Reel />
      <Stack />
      <Reviews />
      <Contact />
    </div>
  );
}
