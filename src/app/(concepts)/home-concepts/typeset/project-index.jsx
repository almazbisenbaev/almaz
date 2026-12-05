"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { portfolioProjects } from "@/data/works";
import { external, projects } from "../_shared/content";

gsap.registerPlugin(ScrollTrigger);

const pad = (n) => String(n).padStart(2, "0");

/** Every home page project, with the recording (if the live page plays one on hover). */
const ROWS = projects.map((project, index) => {
  const work = portfolioProjects[index];
  const recording = work.hoverPreview === false ? null : work.media?.find((item) => item.type === "video") ?? null;
  return { ...project, recording };
});

/** Where the floating preview exists: a real pointer that can hover, on a wide enough screen. */
const FINE_POINTER = "(hover: hover) and (pointer: fine) and (min-width: 768px)";

function Row({ project, index }) {
  const Arrow = project.isExternal ? ArrowUpRight : ArrowRight;
  return (
    <li className="ts-row-item">
      <a
        className="ts-row"
        href={project.url}
        aria-label={`${project.buttonText} — ${project.name}`}
        {...external(project.isExternal)}
      >
        {/* Touch screens and phones have no hover, so the cover is part of the row. */}
        <span className="ts-row-cover" style={{ backgroundColor: project.tone }}>
          <Image
            src={project.image}
            width={project.width}
            height={project.height}
            sizes="(max-width: 767px) 100vw, 45vw"
            alt=""
          />
        </span>
        <span className="ts-row-num">{pad(index + 1)}</span>
        <h3 className="ts-row-name"><span>{project.name}</span></h3>
        <span className="ts-row-meta">
          <span className="ts-row-label">{project.label}</span>
          <span className="ts-row-skills">{project.skills.join(" · ")}</span>
        </span>
        <span className="ts-row-end">
          <time dateTime={project.year}>{project.year}</time>
          <span className="ts-row-arrow" aria-hidden="true"><Arrow size={20} strokeWidth={2.25} /></span>
        </span>
      </a>
    </li>
  );
}

/** The card that follows the pointer. Decorative: every row already says what it is. */
function Preview({ previewRef }) {
  return (
    <div ref={previewRef} className="ts-pv" aria-hidden="true">
      <div className="ts-pv-card">
        {ROWS.map((project) => (
          <div key={project.name} className="ts-pv-slide" style={{ backgroundColor: project.tone }}>
            <Image
              src={project.image}
              width={project.width}
              height={project.height}
              sizes="420px"
              alt=""
              loading="eager"
              className="ts-pv-media"
            />
            {project.recording && (
              <video
                className="ts-pv-media ts-pv-video"
                src={project.recording.src}
                muted
                loop
                playsInline
                preload="none"
                onPlaying={(event) => { event.currentTarget.dataset.ready = "true"; }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ProjectIndex() {
  const sectionRef = useRef(null);
  const listRef = useRef(null);
  const previewRef = useRef(null);
  // The preview (and its nine covers) is only built for a fine pointer, and only
  // once the list is getting close, so phones and quick visitors never pay for it.
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(FINE_POINTER);
    let observer;
    const watch = () => {
      observer?.disconnect();
      if (!query.matches) return;
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setArmed(true);
      }, { rootMargin: "800px 0px" });
      observer.observe(sectionRef.current);
    };
    watch();
    query.addEventListener("change", watch);
    return () => {
      observer?.disconnect();
      query.removeEventListener("change", watch);
    };
  }, []);

  // Rows arrive as you reach them: the rule draws in, then the type rises.
  useEffect(() => {
    const list = listRef.current;
    const ctx = gsap.context(() => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const items = gsap.utils.toArray(".ts-row-item", list);
        const partsOf = (item) => item.querySelectorAll(".ts-row-cover, .ts-row-num, .ts-row-name, .ts-row-meta, .ts-row-end");
        items.forEach((item) => {
          gsap.set(item, { "--ts-rule": 0 });
          gsap.set(partsOf(item), { y: 28, autoAlpha: 0 });
        });
        ScrollTrigger.batch(items, {
          start: "top 94%",
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, { "--ts-rule": 1, duration: 1.3, ease: "expo.out", stagger: 0.07 });
            batch.forEach((item, i) => {
              gsap.to(partsOf(item), {
                y: 0,
                autoAlpha: 1,
                duration: 1,
                ease: "expo.out",
                stagger: 0.035,
                delay: 0.08 + i * 0.07,
                clearProps: "transform,opacity,visibility",
              });
            });
          },
        });
      });
    }, list);
    return () => ctx.revert();
  }, []);

  // The floating preview.
  useEffect(() => {
    if (!armed) return undefined;
    const list = listRef.current;
    const preview = previewRef.current;
    const card = preview.firstElementChild;
    const slides = [...card.children];
    const rows = [...list.querySelectorAll(".ts-row")];
    const fine = window.matchMedia(FINE_POINTER);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const GAP = 28;
    const EDGE = 16;
    const timers = new Map();
    let current = -1;
    let shown = false;
    let mode = null; // "pointer" | "focus"
    let pointer = null;

    const ctx = gsap.context(() => {
      gsap.set(slides, { yPercent: 100 });
      gsap.set(card, { autoAlpha: 0, scale: 0.5 });
    });
    // Inertia: the card trails the hand by about half a second.
    const follow = reduce ? 0.001 : 0.6;
    const xTo = gsap.quickTo(preview, "x", { duration: follow, ease: "power3" });
    const yTo = gsap.quickTo(preview, "y", { duration: follow, ease: "power3" });
    const moveTo = (x, y, jump) => {
      if (jump) { xTo(x, x); yTo(y, y); } else { xTo(x); yTo(y); }
    };

    // Up and to the right of the pointer, and never lower than the top of the
    // name being read, so it covers only rows that have stepped back. It flips
    // to the left near the right edge, and below the row near the top.
    const placeAtPointer = (row, jump) => {
      const w = preview.offsetWidth;
      const h = preview.offsetHeight;
      const name = row.querySelector(".ts-row-name").getBoundingClientRect();
      let x = pointer.x + GAP;
      let y = Math.min(pointer.y - GAP, name.top - 10) - h;
      let originX = "0%";
      let originY = "100%";
      if (x + w > window.innerWidth - EDGE) { x = pointer.x - GAP - w; originX = "100%"; }
      if (y < EDGE) { y = Math.max(pointer.y + GAP, row.getBoundingClientRect().bottom + 10); originY = "0%"; }
      if (jump || !shown) card.style.transformOrigin = `${originX} ${originY}`;
      moveTo(x, y, jump);
    };

    // Keyboard: anchored to the focused row, over its right-hand columns, just
    // above it (or below it when there is no room above).
    const placeBesideRow = (row, jump) => {
      const box = row.getBoundingClientRect();
      const w = preview.offsetWidth;
      const h = preview.offsetHeight;
      const x = box.right - w;
      let y = box.top - 12 - h;
      let originY = "100%";
      if (y < EDGE) { y = box.bottom + 12; originY = "0%"; }
      if (jump || !shown) card.style.transformOrigin = `100% ${originY}`;
      moveTo(x, y, jump);
    };

    const videoOf = (slide) => slide?.querySelector("video");
    const play = (slide) => {
      const video = videoOf(slide);
      if (!video || reduce) return;
      clearTimeout(timers.get(video));
      video.play().catch(() => {});
    };
    const pause = (slide, delay) => {
      const video = videoOf(slide);
      if (!video) return;
      clearTimeout(timers.get(video));
      timers.set(video, setTimeout(() => video.pause(), delay));
    };

    const activate = (index) => {
      if (index === current || index < 0) return;
      const next = slides[index];
      const prev = current >= 0 ? slides[current] : null;
      // Down the list, the next preview comes up from below; up the list, from above.
      const dir = current < 0 || index > current ? 1 : -1;
      gsap.killTweensOf([next, ...next.querySelectorAll(".ts-pv-media")]);

      if (!shown) {
        shown = true;
        gsap.set(slides, { yPercent: 100, zIndex: 0 });
        gsap.set(next, { yPercent: 0, zIndex: 2 });
        gsap.killTweensOf(card);
        gsap.to(card, { autoAlpha: 1, scale: 1, duration: reduce ? 0.2 : 0.7, ease: reduce ? "none" : "expo.out" });
        if (!reduce) gsap.fromTo(next.querySelectorAll(".ts-pv-media"), { scale: 1.35 }, { scale: 1, duration: 1, ease: "expo.out" });
      } else if (prev) {
        gsap.killTweensOf(prev);
        gsap.set(prev, { zIndex: 1 });
        gsap.set(next, { zIndex: 2 });
        if (reduce) {
          gsap.set(next, { yPercent: 0 });
          gsap.set(prev, { yPercent: 100 });
        } else {
          gsap.fromTo(next, { yPercent: 100 * dir }, { yPercent: 0, duration: 0.75, ease: "expo.out" });
          gsap.fromTo(next.querySelectorAll(".ts-pv-media"), { scale: 1.2 }, { scale: 1, duration: 0.9, ease: "expo.out" });
          gsap.to(prev, { yPercent: -35 * dir, duration: 0.75, ease: "expo.out" });
        }
        pause(prev, 750);
      }
      play(next);
      current = index;
    };

    const hide = () => {
      mode = null;
      if (!shown) return;
      shown = false;
      gsap.killTweensOf(card);
      gsap.to(card, { autoAlpha: 0, scale: reduce ? 1 : 0.5, duration: reduce ? 0.15 : 0.4, ease: "power3.in" });
      if (current >= 0) pause(slides[current], 400);
      current = -1;
    };

    const onPointerMove = (event) => {
      if (event.pointerType === "touch" || !fine.matches) return;
      const row = event.target.closest(".ts-row");
      if (!row) return;
      pointer = { x: event.clientX, y: event.clientY };
      mode = "pointer";
      placeAtPointer(row, !shown);
      activate(rows.indexOf(row));
    };
    const onPointerLeave = () => { if (mode === "pointer") hide(); };

    // Scrolling moves the rows under a still pointer, so re-read what is under it.
    const onScroll = () => {
      if (mode === "pointer" && pointer) {
        const row = document.elementFromPoint(pointer.x, pointer.y)?.closest(".ts-row");
        if (row && list.contains(row)) {
          activate(rows.indexOf(row));
          placeAtPointer(row, false);
        } else hide();
      } else if (mode === "focus") {
        const row = document.activeElement?.closest?.(".ts-row");
        if (row) placeBesideRow(row, false);
      }
    };

    const onFocusIn = (event) => {
      const row = event.target.closest(".ts-row");
      if (!row || !row.matches(":focus-visible") || !fine.matches) return;
      mode = "focus";
      placeBesideRow(row, !shown);
      activate(rows.indexOf(row));
    };
    const onFocusOut = (event) => {
      if (mode === "focus" && !list.contains(event.relatedTarget)) hide();
    };
    const onKeyDown = (event) => { if (event.key === "Escape") hide(); };
    const onQueryChange = () => { if (!fine.matches) hide(); };

    list.addEventListener("pointermove", onPointerMove);
    list.addEventListener("pointerleave", onPointerLeave);
    list.addEventListener("focusin", onFocusIn);
    list.addEventListener("focusout", onFocusOut);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    fine.addEventListener("change", onQueryChange);

    return () => {
      list.removeEventListener("pointermove", onPointerMove);
      list.removeEventListener("pointerleave", onPointerLeave);
      list.removeEventListener("focusin", onFocusIn);
      list.removeEventListener("focusout", onFocusOut);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
      fine.removeEventListener("change", onQueryChange);
      timers.forEach((timer) => clearTimeout(timer));
      slides.forEach((slide) => videoOf(slide)?.pause());
      xTo.tween.kill();
      yTo.tween.kill();
      gsap.killTweensOf([card, ...slides]);
      ctx.revert();
    };
  }, [armed]);

  return (
    <section ref={sectionRef} id="portfolio" className="ts-work" aria-labelledby="ts-work-title">
      <div className="site-container">
        <header className="ts-head">
          <p className="ts-eyebrow">Portfolio</p>
          <h2 id="ts-work-title" className="ts-h2 ts-reveal">
            Recent <span className="ts-nowrap">projects<sup className="ts-count" aria-hidden="true">{pad(ROWS.length)}</sup></span>
          </h2>
        </header>
        <ol ref={listRef} className="ts-index">
          {ROWS.map((project, index) => <Row key={project.name} project={project} index={index} />)}
        </ol>
      </div>
      {armed && <Preview previewRef={previewRef} />}
    </section>
  );
}
