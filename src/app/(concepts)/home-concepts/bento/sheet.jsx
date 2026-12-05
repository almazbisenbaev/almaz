"use client";

/**
 * The project sheet. On a phone it slides up from the bottom with a drag
 * handle (drag down to close, with velocity and rubber-banding, like the
 * native sheets); from 768 px it is a centred dialog. The tile's cover flies
 * into the first gallery item on open and back into the tile on close.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ArrowRight, X } from "lucide-react";

import Button from "@/components/button/button";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import ProjectCredit from "@/components/portfolio/project-credit";
import { PROJECTS, chipFor, isExternal } from "./tiles";

gsap.registerPlugin(CustomEase);

const SHEET_QUERY = "(max-width: 767px)";
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
const SLIDE_SIZES = "(max-width: 767px) 90vw, 1000px";
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), video[controls]';

// Whether the visitor last used the keyboard or a pointer: keyboard users get
// focus on the close button and a ring back on the tile; touch users neither.
let lastInput = "pointer";
if (typeof window !== "undefined") {
  window.addEventListener("keydown", () => { lastInput = "keyboard"; }, true);
  window.addEventListener("pointerdown", () => { lastInput = "pointer"; }, true);
}

// The curve iOS sheets move on: quick off the mark, long soft landing.
let sheetEase;
const easeSheet = () => (sheetEase ??= CustomEase.create("bn-sheet", "M0,0 C0.32,0.72 0,1 1,1"));

const pad = (n) => String(n).padStart(2, "0");
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const radiusOf = (el, fallback) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || fallback;
const onScreen = (rect) =>
  rect.width > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
/** How far a sheet pulled past its rest moves: less and less, never past `limit`. */
const rubberBand = (distance, limit) => (1 - 1 / ((distance * 0.55) / limit + 1)) * limit;

/** Stops the page behind from scrolling, the way the site's gallery does. */
function lockScroll() {
  const root = document.documentElement;
  const gutter = window.innerWidth - root.clientWidth;
  root.dataset.scrollLocked = "true";
  root.style.overflow = "hidden";
  document.body.style.overflow = "hidden";
  if (gutter > 0) document.body.style.paddingRight = `${gutter}px`;
  window.dispatchEvent(new Event("app-scroll-lock-change"));
}

function unlockScroll() {
  const root = document.documentElement;
  root.dataset.scrollLocked = "false";
  root.style.overflow = "";
  document.body.style.overflow = "";
  document.body.style.paddingRight = "";
  window.dispatchEvent(new Event("app-scroll-lock-change"));
}

/** A copy of a cover, fixed over everything, that travels between tile and sheet. */
function createFly(img, rect, radius, objectPosition) {
  const fly = document.createElement("div");
  fly.className = "bn-fly";
  const copy = document.createElement("img");
  copy.src = img.currentSrc || img.src;
  copy.alt = "";
  copy.style.objectPosition = objectPosition;
  fly.appendChild(copy);
  Object.assign(fly.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius: `${radius}px`,
  });
  document.body.appendChild(fly);
  return fly;
}

function Strip({ project, reduce }) {
  const stripRef = useRef(null);
  const [active, setActive] = useState(0);
  const items = project.media?.length
    ? project.media
    : [{ src: project.image, width: project.width, height: project.height, alt: project.coverAlt }];
  // Sized so the widest item fits; with more than one, the next one peeks in.
  const ratio = Math.max(...items.map((item) => item.width / item.height));
  const many = items.length > 1;

  useEffect(() => {
    const strip = stripRef.current;
    if (!many) return undefined;
    let frame = 0;
    const onScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const slides = [...strip.children];
        const max = strip.scrollWidth - strip.clientWidth;
        let index = 0;
        let best = Infinity;
        slides.forEach((slide, i) => {
          const distance = Math.abs(Math.min(slide.offsetLeft - slides[0].offsetLeft, max) - strip.scrollLeft);
          // Ties go to the later item, so the last one wins at the end of the strip.
          if (distance <= best) {
            best = distance;
            index = i;
          }
        });
        setActive(index);
      });
    };
    strip.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      strip.removeEventListener("scroll", onScroll);
      window.cancelAnimationFrame(frame);
    };
  }, [many]);

  const show = (index) => {
    const strip = stripRef.current;
    const slides = strip.children;
    strip.scrollTo({ left: slides[index].offsetLeft - slides[0].offsetLeft, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className="bn-strip-wrap">
      <div
        ref={stripRef}
        className="bn-strip"
        data-lenis-prevent=""
        style={{ "--ratio": ratio, "--peek": many ? 0.84 : 1 }}
        tabIndex={many ? 0 : undefined}
        role={many ? "group" : undefined}
        aria-label={many ? `${project.name}: ${items.length} screenshots and recordings` : undefined}
      >
        {items.map((item, i) => (
          <figure
            key={item.src}
            className="bn-slide"
            style={{ "--ar": item.width / item.height }}
            data-morph-target={i === 0 ? "" : undefined}
            data-playing="false"
          >
            {item.type === "video" ? (
              <>
                {/* The cover sits under the first recording, so the morph lands on a frame. */}
                {i === 0 && (
                  <Image src={project.image} fill sizes={SLIDE_SIZES} alt="" className="bn-slide-img" loading="eager" />
                )}
                <video
                  className="bn-slide-video"
                  src={item.src}
                  muted
                  loop
                  playsInline
                  preload={i === 0 ? "none" : "metadata"}
                  controls={reduce}
                  aria-label={item.alt}
                />
              </>
            ) : (
              <Image
                src={item.src}
                width={item.width}
                height={item.height}
                sizes={SLIDE_SIZES}
                alt={item.alt}
                className="bn-slide-img"
                // The panel starts off screen, where lazy images would wait.
                loading="eager"
              />
            )}
          </figure>
        ))}
      </div>
      {many && (
        <div className="bn-dots">
          {items.map((item, i) => (
            <button
              key={item.src}
              type="button"
              className="bn-dot"
              aria-label={`Show item ${i + 1} of ${items.length}`}
              aria-current={i === active ? "true" : undefined}
              onClick={() => show(i)}
            >
              <span />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProjectSheet({ project, originRef, onClose }) {
  // What is on screen outlives `project` by the length of the close animation.
  const [shown, setShown] = useState(null);
  const [previous, setPrevious] = useState(null);
  if (project !== previous) {
    setPrevious(project);
    if (project) setShown(project);
  }
  const [reduce] = useState(() => typeof window !== "undefined" && window.matchMedia(REDUCE_QUERY).matches);

  const panelRef = useRef(null);
  const backdropRef = useRef(null);
  const scrollRef = useRef(null);
  const phaseRef = useRef("closed");
  const timelineRef = useRef(null);
  const flyRef = useRef(null);
  const returnFocusRef = useRef(null);

  /** Removes a flying cover at once and shows what it stood in for. */
  const dropFly = useCallback(() => {
    const fly = flyRef.current;
    if (!fly) return;
    flyRef.current = null;
    fly.target.style.visibility = "";
    fly.origin.style.visibility = "";
    fly.el.remove();
  }, []);

  const startFly = useCallback((fromImg, from, fromRadius, target, origin) => {
    const tileImg = origin.querySelector("img");
    const el = createFly(fromImg, from, fromRadius, getComputedStyle(tileImg).objectPosition);
    // The cover the tile already loaded stands in until the gallery's own
    // copy arrives, so the hand-over never shows an empty frame.
    if (!target.style.backgroundImage) target.style.backgroundImage = `url("${fromImg.currentSrc || fromImg.src}")`;
    flyRef.current = { el, target, origin };
    target.style.visibility = "hidden";
    origin.style.visibility = "hidden";
    return el;
  }, []);

  const runClose = useCallback(
    (velocity = 0) => {
      if (phaseRef.current === "closing" || phaseRef.current === "closed") return;
      phaseRef.current = "closing";
      timelineRef.current?.kill();
      dropFly();

      const panel = panelRef.current;
      const backdrop = backdropRef.current;
      const strip = panel.querySelector(".bn-strip");
      const target = panel.querySelector("[data-morph-target]");
      const tile = originRef.current?.closest(".bn-proj");
      const origin = tile?.querySelector(".bn-proj-media");
      panel.querySelectorAll("video").forEach((video) => video.pause());

      const finish = () => {
        dropFly();
        unlockScroll();
        phaseRef.current = "closed";
        setShown(null);
        const focusTarget = returnFocusRef.current;
        returnFocusRef.current = null;
        if (focusTarget?.isConnected) {
          const tileOfFocus = focusTarget.closest(".bn-t");
          if (tileOfFocus && lastInput === "pointer") {
            tileOfFocus.dataset.quietFocus = "";
            focusTarget.addEventListener("blur", () => delete tileOfFocus.dataset.quietFocus, { once: true });
          }
          focusTarget.focus({ preventScroll: true });
        }
      };
      const tl = gsap.timeline({ onComplete: finish });
      timelineRef.current = tl;

      if (window.matchMedia(REDUCE_QUERY).matches) {
        tl.to([panel, backdrop], { opacity: 0, duration: 0.25, ease: "none" });
        return;
      }

      const isSheet = window.matchMedia(SHEET_QUERY).matches;
      let duration = 0.5;
      if (isSheet) {
        // Carry on from wherever the panel is: mid-drag, or still opening.
        const height = panel.offsetHeight;
        const offset = (gsap.getProperty(panel, "yPercent") / 100) * height + gsap.getProperty(panel, "y");
        gsap.set(panel, { yPercent: 0, y: offset });
        const remaining = height + 24 - offset;
        // A fling keeps its speed: power2.out starts at twice the average.
        duration = velocity > 0.05 ? clamp((2 * remaining) / (velocity * 1000), 0.2, 0.42) : 0.46;
        tl.to(panel, { y: height + 24, duration, ease: velocity > 0.05 ? "power2.out" : easeSheet() }, 0);
        tl.to(backdrop, { opacity: 0, duration, ease: "power1.out" }, 0);
      } else {
        tl.to(panel, { opacity: 0, scale: 0.96, y: 10, duration: 0.26, ease: "power2.in" }, 0);
        tl.to(backdrop, { opacity: 0, duration: 0.34, ease: "power1.out" }, 0.06);
      }

      // Back into the tile, if the first item and the tile are both in view.
      if (target && origin && strip && strip.scrollLeft < 8) {
        const from = target.getBoundingClientRect();
        const to = origin.getBoundingClientRect();
        if (onScreen(from) && onScreen(to)) {
          const fly = startFly(target.querySelector("img"), from, radiusOf(target, 14), target, origin);
          tl.to(
            fly,
            {
              left: to.left,
              top: to.top,
              width: to.width,
              height: to.height,
              borderRadius: radiusOf(tile, 22),
              duration: Math.max(duration, 0.42),
              ease: easeSheet(),
            },
            0
          );
        }
      }
    },
    [dropFly, originRef, startFly]
  );

  /** Close from a control: the parent clears the hash, which closes the sheet. */
  const requestClose = useCallback(() => {
    if (phaseRef.current === "closing" || phaseRef.current === "closed") return;
    onClose();
  }, [onClose]);

  // Open: measure where the first item will rest, then fly the cover there
  // while the panel arrives.
  useLayoutEffect(() => {
    if (!shown) return;
    if (phaseRef.current === "closing") {
      // Reopened mid-close: start over from a clean panel.
      timelineRef.current?.kill();
      dropFly();
      gsap.set([panelRef.current, backdropRef.current], { clearProps: "all" });
      phaseRef.current = "closed";
      unlockScroll();
    }
    if (phaseRef.current !== "closed") return;
    phaseRef.current = "opening";
    returnFocusRef.current = originRef.current ?? document.activeElement;
    lockScroll();

    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    const target = panel.querySelector("[data-morph-target]");
    const tile = originRef.current?.closest(".bn-proj");
    const origin = tile?.querySelector(".bn-proj-media");
    const tl = gsap.timeline({
      onComplete: () => {
        phaseRef.current = "open";
        // Hand over to the real image once it has a frame to show.
        const fly = flyRef.current;
        const img = fly?.target.querySelector("img");
        if (!fly) return;
        if (!img || img.complete) dropFly();
        else {
          const done = () => flyRef.current === fly && dropFly();
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
          window.setTimeout(done, 1500);
        }
      },
    });
    timelineRef.current = tl;

    if (window.matchMedia(REDUCE_QUERY).matches) {
      tl.fromTo([backdrop, panel], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" });
    } else {
      const isSheet = window.matchMedia(SHEET_QUERY).matches;
      const to = target?.getBoundingClientRect();
      const from = origin?.getBoundingClientRect();
      const duration = isSheet ? 0.62 : 0.58;
      if (to && from && onScreen(from)) {
        const fly = startFly(origin.querySelector("img"), from, radiusOf(tile, 22), target, origin);
        tl.to(
          fly,
          { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: radiusOf(target, 14), duration, ease: easeSheet() },
          0
        );
      }
      if (isSheet) tl.fromTo(panel, { yPercent: 100 }, { yPercent: 0, duration, ease: easeSheet() }, 0);
      else tl.fromTo(panel, { opacity: 0, scale: 0.95, y: 16 }, { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: "power3.out" }, 0);
      tl.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power2.out" }, 0);
    }

    // Focus moves into the dialog: onto the close button for keyboard users,
    // onto the dialog itself for touch and mouse.
    (lastInput === "keyboard" ? panel.querySelector(".bn-sheet-close") : panel).focus({ preventScroll: true });
  }, [shown, dropFly, originRef, startFly]);

  // Closed from outside (Back button, hash change, or a control via the parent).
  useEffect(() => {
    if (!project && shown) runClose(0);
  }, [project, shown, runClose]);

  // Leaving the page with the sheet open must not leave the page locked.
  useEffect(
    () => () => {
      if (phaseRef.current !== "closed") {
        timelineRef.current?.kill();
        flyRef.current?.el.remove();
        unlockScroll();
      }
    },
    []
  );

  // Escape closes; Tab stays inside the dialog.
  useEffect(() => {
    if (!shown) return undefined;
    const panel = panelRef.current;
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key !== "Tab") return;
      const nodes = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const inside = panel.contains(document.activeElement) && document.activeElement !== panel;
      if (event.shiftKey && (!inside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shown, requestClose]);

  // Recordings in the gallery play while they are the item in view.
  useEffect(() => {
    if (!shown || reduce) return undefined;
    const strip = panelRef.current.querySelector(".bn-strip");
    const videos = [...strip.querySelectorAll("video")];
    if (!videos.length) return undefined;
    const onPlaying = (event) => {
      event.currentTarget.closest(".bn-slide").dataset.playing = "true";
    };
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
          if (isIntersecting && intersectionRatio >= 0.55) target.play().catch(() => {});
          else target.pause();
        }),
      { root: strip, threshold: [0, 0.55, 1] }
    );
    videos.forEach((video) => {
      video.addEventListener("playing", onPlaying);
      observer.observe(video);
    });
    return () => {
      observer.disconnect();
      videos.forEach((video) => {
        video.removeEventListener("playing", onPlaying);
        video.pause();
      });
    };
  }, [shown, reduce]);

  // Drag to dismiss (phone sheet only). Touch events, not pointer events, so
  // a downward pull can take over from the content's own scroll at its top.
  useEffect(() => {
    if (!shown) return undefined;
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    const scroller = scrollRef.current;
    const grab = panel.querySelector("[data-drag-zone]");
    const sheetQuery = window.matchMedia(SHEET_QUERY);
    let gesture = null;

    const setOffset = (y) => {
      gsap.set(panel, { y });
      gsap.set(backdrop, { opacity: 1 - clamp(y / panel.offsetHeight, 0, 1) * 0.9 });
    };

    const begin = (x, y, target) => {
      gesture = null;
      if (!sheetQuery.matches || phaseRef.current !== "open") return false;
      gesture = { x0: x, y0: y, base: 0, mode: null, handle: Boolean(target.closest("[data-drag-zone]")), samples: [] };
      return true;
    };

    const move = (x, y) => {
      if (!gesture) return false;
      if (!gesture.mode) {
        const dx = x - gesture.x0;
        const dy = y - gesture.y0;
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return false;
        if (gesture.handle) gesture.mode = "drag";
        // Sideways belongs to the gallery; down at the top of the content is a drag.
        else if (Math.abs(dy) > Math.abs(dx) && dy > 0 && scroller.scrollTop <= 0) gesture.mode = "drag";
        else gesture.mode = "pass";
        if (gesture.mode === "drag") {
          gesture.y0 = y;
          gesture.base = gsap.getProperty(panel, "y");
          gsap.killTweensOf([panel, backdrop]);
          dropFly();
        }
      }
      if (gesture.mode !== "drag") return false;
      const offset = gesture.base + (y - gesture.y0);
      setOffset(offset >= 0 ? offset : -rubberBand(-offset, panel.offsetHeight));
      const now = performance.now();
      gesture.samples.push({ y, t: now });
      while (gesture.samples.length > 2 && now - gesture.samples[0].t > 100) gesture.samples.shift();
      return true;
    };

    const release = () => {
      const done = gesture;
      gesture = null;
      if (!done || done.mode !== "drag") return;
      const y = gsap.getProperty(panel, "y");
      const { samples } = done;
      const last = samples[samples.length - 1];
      const velocity = samples.length > 1 ? (last.y - samples[0].y) / Math.max(1, last.t - samples[0].t) : 0;
      const height = panel.offsetHeight;
      if (y > 0 && (velocity > 0.45 || (y > height * 0.3 && velocity > -0.1))) {
        runClose(Math.max(velocity, 0));
        onClose();
      } else {
        gsap.to(panel, { y: 0, duration: 0.5, ease: "expo.out" });
        gsap.to(backdrop, { opacity: 1, duration: 0.3, ease: "power1.out" });
      }
    };

    const onTouchStart = (event) => {
      if (event.touches.length !== 1) {
        gesture = null;
        return;
      }
      const touch = event.touches[0];
      begin(touch.clientX, touch.clientY, event.target);
    };
    const onTouchMove = (event) => {
      const touch = event.touches[0];
      if (touch && move(touch.clientX, touch.clientY) && event.cancelable) event.preventDefault();
    };
    // A mouse can drag the handle too, for narrow desktop windows.
    const onPointerDown = (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || event.target.closest("button")) return;
      if (begin(event.clientX, event.clientY, event.target)) grab.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event) => {
      if (event.pointerType === "mouse") move(event.clientX, event.clientY);
    };
    const onPointerUp = (event) => {
      if (event.pointerType === "mouse") release();
    };

    panel.addEventListener("touchstart", onTouchStart, { passive: true });
    panel.addEventListener("touchmove", onTouchMove, { passive: false });
    panel.addEventListener("touchend", release);
    panel.addEventListener("touchcancel", release);
    grab.addEventListener("pointerdown", onPointerDown);
    grab.addEventListener("pointermove", onPointerMove);
    grab.addEventListener("pointerup", onPointerUp);
    grab.addEventListener("pointercancel", onPointerUp);
    return () => {
      panel.removeEventListener("touchstart", onTouchStart);
      panel.removeEventListener("touchmove", onTouchMove);
      panel.removeEventListener("touchend", release);
      panel.removeEventListener("touchcancel", release);
      grab.removeEventListener("pointerdown", onPointerDown);
      grab.removeEventListener("pointermove", onPointerMove);
      grab.removeEventListener("pointerup", onPointerUp);
      grab.removeEventListener("pointercancel", onPointerUp);
    };
  }, [shown, dropFly, runClose, onClose]);

  if (!shown) return null;
  const { name, year, url, buttonText, description, skills } = shown;
  const number = PROJECTS.findIndex((item) => item.slug === shown.slug) + 1;

  return (
    <div className="bn-sheet">
      <div ref={backdropRef} className="bn-sheet-backdrop" onClick={requestClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className="bn-sheet-panel"
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby="bn-sheet-title"
        aria-describedby="bn-sheet-desc"
      >
        <div className="bn-sheet-top" data-drag-zone="">
          <span className="bn-sheet-grab" aria-hidden="true" />
          <p className="bn-sheet-count">
            Work <span aria-hidden="true">·</span> {pad(number)} / {pad(PROJECTS.length)}
          </p>
          <button type="button" className="bn-sheet-close" onClick={requestClose} aria-label="Close">
            <X size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </div>
        <div ref={scrollRef} className="bn-sheet-scroll" data-lenis-prevent="">
          <Strip key={shown.slug} project={shown} reduce={reduce} />
          <div className="bn-sheet-info">
            <div className="bn-sheet-head">
              <h2 id="bn-sheet-title" className="bn-sheet-title">{name}</h2>
              <p className="bn-sheet-meta">
                <ProjectCredit project={shown} />
                <time dateTime={year}>{year}</time>
              </p>
            </div>
            <div className="bn-sheet-body">
              <p id="bn-sheet-desc" className="bn-sheet-desc">{description}</p>
              <ul className="bn-sheet-skills" aria-label="Skills">
                {skills.map((skill) => {
                  const tool = chipFor(skill);
                  return (
                    <li key={skill} style={tool ? { "--chip": tool.chip, color: tool.ink } : undefined}>
                      {skill}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
        <div className="bn-sheet-foot">
          <Button variant="black" href={url} className="bn-sheet-cta">
            {buttonText}
            {isExternal(url) ? <ArrowUpRight className="bn-arrow" /> : <ArrowRight size={18} aria-hidden="true" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
