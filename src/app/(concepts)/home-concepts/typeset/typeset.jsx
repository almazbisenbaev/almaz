"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

import Button from "@/components/button/button";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import { HIRE_URL, intro } from "../_shared/content";
import { HERO_LINES, HERO_TEXT } from "./type";
import ProjectIndex from "./project-index";
import TechStrip from "./tech-strip";
import ReviewsMarquee from "./reviews-marquee";
import Contact from "./contact";

gsap.registerPlugin(ScrollTrigger, SplitText);

/** "8+" → { value: 8, decimals: 0, suffix: "+" }, so the number can count up. */
const parseStat = (text) => {
  const [, number, suffix] = text.match(/^([\d.]+)(.*)$/);
  return { number, value: parseFloat(number), decimals: number.split(".")[1]?.length ?? 0, suffix };
};

function Badge() {
  return (
    <span className="ts-badge">
      <span className="ts-badge-dot" />
      <span className="ts-badge-label">Available</span>
    </span>
  );
}

function HeroLine({ line, index }) {
  return (
    <span className={`ts-line ts-line-${index + 1}`} style={{ "--li": index }}>
      {[...line.text].map((char, i) => (
        <span
          key={i}
          className={char === " " ? "ts-ch ts-sp" : "ts-ch"}
          style={{ "--ci": i, marginRight: line.kern[i] ? `${line.kern[i]}em` : undefined }}
        >
          {char}
        </span>
      ))}
      {line.avatar && (
        // Set into the first line like one more letter, flush with the right edge.
        <span className="ts-me">
          <span className="ts-me-photo">
            <Image src="/me.jpg" width={150} height={150} sizes="180px" alt="" className="ts-me-img" />
            <Badge />
          </span>
        </span>
      )}
    </span>
  );
}

function Hero() {
  return (
    <section className="ts-hero" aria-labelledby="ts-hero-title">
      <div className="site-container">
        {/* Phones: the photo sits above the lines, as on the live page. */}
        <div className="ts-me-block">
          <span className="ts-me-photo">
            <Image src="/me.jpg" width={150} height={150} sizes="180px" alt="Almaz Bissenbayev" className="ts-me-img" />
            <Badge />
          </span>
        </div>

        <h1 id="ts-hero-title" className="ts-h1">
          <span className="ts-sr">{HERO_TEXT}</span>
          <span className="ts-fit" aria-hidden="true">
            {HERO_LINES.map((line, index) => <HeroLine key={line.text} line={line} index={index} />)}
          </span>
        </h1>

        <div className="ts-hero-row">
          <p className="ts-lead">
            From WordPress and WooCommerce to Next.js apps with AI built
            in. 8+ years, 100+ sites shipped, 5.0 on Upwork.
          </p>
          <div className="ts-actions">
            <Button href={HIRE_URL} variant="black">
              <span>Work with me</span>
              <ArrowUpRight className="h-[0.7em]" />
            </Button>
            <Button href="#portfolio" variant="secondary">See my work</Button>
          </div>
        </div>

        <ul className="ts-stats" aria-label="In numbers">
          {intro.stats.map((stat) => {
            const { number, value, decimals, suffix } = parseStat(stat.value);
            return (
              <li key={stat.label} className="ts-stat">
                <span className="ts-stat-value">
                  <span className="ts-stat-num" data-value={value} data-decimals={decimals}>{number}</span>
                  {suffix}
                </span>
                <span className="ts-stat-label">{stat.label}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export default function Typeset() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // The stats count up once, the first time they come into view. The
        // server renders the final numbers, so without script they are simply there.
        root.querySelectorAll(".ts-stat-num").forEach((el) => {
          const target = parseFloat(el.dataset.value);
          const decimals = Number(el.dataset.decimals);
          const counter = { value: 0 };
          const render = () => { el.textContent = counter.value.toFixed(decimals); };
          render();
          gsap.to(counter, {
            value: target,
            duration: target > 50 ? 1.8 : 1.4,
            ease: "power3.out",
            onUpdate: render,
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          });
        });

        // Section titles rise line by line from a mask as they arrive.
        root.querySelectorAll(".ts-reveal").forEach((el) => {
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            linesClass: "ts-split-line",
            autoSplit: true,
            onSplit: (self) => gsap.from(self.lines, {
              yPercent: 110,
              duration: 1.1,
              ease: "expo.out",
              stagger: 0.09,
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            }),
          });
        });
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="ts-page">
      <Hero />
      <ProjectIndex />
      <TechStrip />
      <ReviewsMarquee />
      <Contact />
    </div>
  );
}
