"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { ExternalLink } from "lucide-react";

import Button from "@/components/button/button";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import { AUTHOR_NAME, PROFILES } from "@/lib/site";
import { channels, external } from "../_shared/content";
import { CTA, forwardedReviews, intro, LEAD, PROMPTS, workByYear } from "./data";
import Dock from "./dock";
import {
  Bubble,
  Group,
  ProjectMessage,
  Prompt,
  ReviewMessage,
  StatsMessage,
  ToolsMessage,
  YearPill,
} from "./messages";
import { createThreadMotion } from "./motion";

/** The live greeting, one word per span so the words can rise in turn. */
const TITLE_WORDS = ["Hi,", "I'm", "Almaz,", "a Full-Stack", "Web", "Developer"];

function Avatar({ className, sizes, priority = false }) {
  return (
    <div className={`ch-me ${className}`}>
      <Image
        src="/me.jpg"
        width={240}
        height={240}
        sizes={sizes}
        alt={AUTHOR_NAME}
        priority={priority}
        className="ch-me-img"
      />
      <span className="ch-badge" aria-hidden="true">
        <span className="ch-badge-dot" />
        Available
      </span>
    </div>
  );
}

function HeroActions({ id }) {
  return (
    <div className="ch-actions" id={id}>
      <Button href={PROFILES.telegram} variant="black">
        <span>Work with me</span>
        <ArrowUpRight className="ch-btn-arrow" />
      </Button>
      <Button href="#ch-work" variant="secondary">
        See my work
      </Button>
    </div>
  );
}

/** Desktop only: who you are talking to, and how to reach him, always in view. */
function Panel() {
  return (
    <aside className="ch-panel" aria-label="About Almaz">
      <div className="ch-panel-card">
        <Avatar className="ch-panel-me" sizes="88px" />
        <p className="ch-panel-name">{AUTHOR_NAME}</p>
        <p className="ch-panel-role">{intro.role}</p>
        <ul className="ch-panel-stats">
          {intro.stats.map((stat) => (
            <li key={stat.value}>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </li>
          ))}
        </ul>
        <HeroActions />
        <ul className="ch-panel-links" aria-label="Elsewhere">
          {channels.map((channel) => (
            <li key={channel.label}>
              <a href={channel.href} {...external()}>
                {channel.label}
                <ArrowUpRight className="ch-panel-arrow" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

function Hero() {
  return (
    <section className="ch-hero" aria-labelledby="ch-title">
      <Avatar className="ch-hero-me" sizes="(max-width: 767px) 96px, 120px" priority />
      <h1 id="ch-title" className="ch-title">
        {TITLE_WORDS.map((word, index) => (
          <span key={word}>
            {index > 0 && " "}
            <span className="ch-w" style={{ "--i": index }}>
              {word}
            </span>
          </span>
        ))}
      </h1>
      <HeroActions id="ch-hero-actions" />
    </section>
  );
}

function About() {
  return (
    <section id="ch-intro" className="ch-section" aria-labelledby="ch-intro-title">
      <Prompt id="ch-intro-title">{PROMPTS.intro}</Prompt>
      <Group>
        <Bubble className="ch-lead">{LEAD}</Bubble>
        <StatsMessage stats={intro.stats} />
        <ToolsMessage />
      </Group>
    </section>
  );
}

function Work() {
  return (
    <section id="ch-work" className="ch-section" aria-labelledby="ch-work-title">
      <Prompt id="ch-work-title">{PROMPTS.work}</Prompt>
      {workByYear.map(({ year, projects }) => (
        <div key={year} className="ch-year">
          <YearPill year={year} />
          <Group>
            {projects.map((project) => (
              <ProjectMessage key={project.name} project={project} />
            ))}
          </Group>
        </div>
      ))}
    </section>
  );
}

function Reviews() {
  return (
    <section id="ch-reviews" className="ch-section" aria-labelledby="ch-reviews-title">
      <Prompt id="ch-reviews-title">{PROMPTS.reviews}</Prompt>
      <Group>
        {forwardedReviews.map((review) => (
          <ReviewMessage key={review.id} review={review} />
        ))}
      </Group>
    </section>
  );
}

/** The live closing card, sent as Almaz's last message with a reply keyboard. */
function Start() {
  return (
    <section id="ch-start" className="ch-section" aria-labelledby="ch-start-title">
      <Prompt id="ch-start-title">{PROMPTS.start}</Prompt>
      <Group>
        <div className="ch-msg ch-cta ch-pending" id="ch-cta">
          <div className="ch-cta-photo">
            <Image
              src="/images/me-2.jpg"
              fill
              sizes="(max-width: 639px) 86vw, 520px"
              alt="Almaz Bissenbayev - Web Developer"
              className="ch-cta-img"
            />
          </div>
          <div className="ch-cta-copy">
            <h3 className="ch-cta-title">{CTA.title}</h3>
            <p className="ch-cta-desc">{CTA.description}</p>
          </div>
          <div className="ch-keyboard">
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
      </Group>
    </section>
  );
}

export default function Chat() {
  const rootRef = useRef(null);

  // Before the first client paint, so nothing that is about to animate flashes.
  useLayoutEffect(() => createThreadMotion(rootRef.current), []);

  return (
    <div ref={rootRef} className="ch-root">
      <div className="ch-layout site-container">
        <Panel />
        <div className="ch-main">
          <Hero />
          <div className="ch-thread">
            <About />
            <Work />
            <Reviews />
            <Start />
          </div>
        </div>
      </div>
      <Dock />
    </div>
  );
}
