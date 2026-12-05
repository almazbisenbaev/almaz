/**
 * Every moving part of the showreel, set up in page order so each
 * ScrollTrigger is measured after the pins above it.
 *
 *   Hero      enters once on load: lines rise from masks, the photo scales
 *             in, the badge pops, the pitch follows.
 *   Reel      the opening recording grows from a framed 16:9 shot to the
 *             full screen, then the pinned stage pans through every project.
 *   Stack     two chip rows run in opposite directions; scrolling speeds
 *             them up and leans them, and they settle when you stop.
 *   Reviews   one quote at a time, its words inked in as you scroll.
 *   Contact   the black card opens to the full width; the buttons pull
 *             toward the pointer.
 *
 * Wide landscape screens get the pinned reel; phones, portrait tablets and
 * reduced motion get plain lists (see the matching media queries in the CSS).
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

const MOTION = "(prefers-reduced-motion: no-preference)";
const CINEMA = `(min-width: 768px) and (min-height: 560px) and (orientation: landscape) and ${MOTION}`;
const PINNED = `(min-width: 768px) and (min-height: 560px) and ${MOTION}`;
const FINE = "(pointer: fine)";

const INK = "#0a0a0a";
const UNREAD = "#d4d4d4"; // neutral-300

/* ---------------------------------------------------------------- hero */

function heroEntrance(root) {
  const hero = root.querySelector(".sr-hero");
  const texts = hero.querySelectorAll(".sr-hero-text");
  const avatar = hero.querySelector(".sr-hero-avatar");
  const badge = hero.querySelector(".sr-hero-badge");
  const lead = hero.querySelector(".sr-hero-lead");
  const actions = hero.querySelector(".sr-hero-actions");

  // Words, not lines: the photo sits inline in the first line, and line
  // wrappers would push it onto a line of its own. Each word gets its own
  // mask, and the words of one visual line rise together.
  const split = SplitText.create(texts, { type: "words", tag: "span", wordsClass: "sr-hw", mask: "words" });
  const lines = [];
  split.words.forEach((word) => {
    const top = word.parentElement.getBoundingClientRect().top;
    const line = lines.find((item) => Math.abs(item.top - top) < 10);
    if (line) line.words.push(word);
    else lines.push({ top, words: [word] });
  });
  lines.sort((a, b) => a.top - b.top);

  gsap.set(split.words, { yPercent: 120 });
  gsap.set(texts, { visibility: "visible" });

  const tl = gsap.timeline({ delay: 0.1, onComplete: () => split.revert() });
  lines.forEach((line, i) => {
    tl.to(line.words, { yPercent: 0, duration: 1.2, ease: "expo.out" }, i * 0.08);
  });
  tl.fromTo(avatar, { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.05, ease: "back.out(1.5)" }, 0.14)
    .fromTo(
      badge,
      { scale: 0.3, autoAlpha: 0, transformOrigin: `${badge.offsetHeight / 2}px 50%` },
      { scale: 1, autoAlpha: 1, duration: 0.6, ease: "back.out(2.6)" },
      0.72,
    )
    .fromTo(
      [lead, actions],
      { y: 28, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 1, ease: "power3.out", stagger: 0.1 },
      0.42,
    );
}

/* ------------------------------------------------------- section titles */

function titleReveal(head) {
  const eyebrow = head.querySelector(".sr-eyebrow");
  const title = head.querySelector(".sr-h2");
  const trigger = () => ({ trigger: head, start: "top 85%", once: true });

  SplitText.create(title, {
    type: "lines",
    mask: "lines",
    linesClass: "sr-tl",
    autoSplit: true,
    onSplit: (self) =>
      gsap.from(self.lines, { yPercent: 115, duration: 1.2, ease: "expo.out", stagger: 0.08, scrollTrigger: trigger() }),
  });
  gsap.from(eyebrow, { autoAlpha: 0, y: 10, duration: 0.8, ease: "power3.out", scrollTrigger: trigger() });
}

/* ---------------------------------------------------------------- reel */

function reelCinema(root) {
  const stage = root.querySelector(".sr-stage");
  const track = stage.querySelector(".sr-track");
  const slides = [...track.children];
  const count = slides.length;
  const parts = slides.map((slide) => ({
    slide,
    inner: slide.querySelector(".sr-media-in"),
    shade: slide.querySelector(".sr-shade"),
    caption: slide.querySelector(".sr-caption"),
    label: slide.querySelector(".sr-label"),
    name: slide.querySelector(".sr-name-in"),
    meta: slide.querySelector(".sr-meta"),
    video: slide.querySelector("video"),
  }));
  const hud = stage.querySelector(".sr-hud");
  const fill = stage.querySelector(".sr-progress-fill");
  const strip = stage.querySelector(".sr-count-strip");

  const first = parts[0];
  gsap.set(first.caption, { opacity: 1 });
  gsap.set(fill, { scaleX: 1 / count });

  const tl = gsap.timeline({ defaults: { ease: "none" } });
  const reveal = (part, at) => {
    tl.fromTo(part.label, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, at)
      .fromTo(part.name, { yPercent: 108 }, { yPercent: 0, duration: 0.55, ease: "power3.out" }, at + 0.02)
      .fromTo(part.meta, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, at + 0.14);
  };

  // 1. The frame opens to the full screen.
  tl.fromTo(first.slide, { "--sr-p": 0 }, { "--sr-p": 1, duration: 1, ease: "power2.inOut" }, 0)
    .fromTo(first.shade, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 0.6)
    .fromTo(hud, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, 0.9);
  reveal(first, 0.76);

  // 2. A pan to each next project, with a beat on every one.
  const HOLD = 0.5;
  const settled = [1.6];
  let at = 1.6;
  for (let i = 1; i < count; i += 1) {
    const part = parts[i];
    tl.to(track, { xPercent: (-100 * i) / count, duration: 1, ease: "power2.inOut" }, at)
      .fromTo(part.inner, { scale: 1.08, xPercent: -3.5 }, { scale: 1, xPercent: 0, duration: 1.1, ease: "power2.out" }, at)
      .to(fill, { scaleX: (i + 1) / count, duration: 1, ease: "power2.inOut" }, at)
      .to(strip, { yPercent: (-100 * i) / count, duration: 0.6, ease: "power2.inOut" }, at + 0.2);
    reveal(part, at + 0.42);
    at += 1 + HOLD;
    settled.push(at - HOLD + 0.05);
  }
  tl.set({}, {}, at);

  // Only the slide in view plays; the next one starts buffering early.
  let active = -1;
  let visible = false;
  const syncVideos = () => {
    parts.forEach(({ video }, i) => {
      if (!video) return;
      if (visible && i === active) {
        video.play().catch(() => {});
      } else if (!video.paused) {
        video.pause();
      }
    });
    const next = parts[active + 1]?.video;
    if (next && next.preload === "none") next.preload = "metadata";
  };
  const syncActive = () => {
    const x = gsap.getProperty(track, "xPercent");
    const index = gsap.utils.clamp(0, count - 1, Math.round((-x * count) / 100));
    if (index === active) return;
    active = index;
    syncVideos();
  };
  tl.eventCallback("onUpdate", syncActive);

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncVideos();
  }, { rootMargin: "120px 0px" });
  observer.observe(stage);

  const unit = () => window.innerHeight * 0.7;
  const st = ScrollTrigger.create({
    trigger: stage,
    pin: true,
    start: "top top",
    end: () => `+=${Math.round(tl.duration() * unit())}`,
    animation: tl,
    scrub: 0.6,
    anticipatePin: 1,
  });
  syncActive();

  // Tabbing to a link in a slide that is off to the side scrolls to it.
  const onFocus = (event) => {
    const index = slides.indexOf(event.target.closest(".sr-slide"));
    if (index < 0) return;
    const y = st.start + (settled[index] / tl.duration()) * (st.end - st.start);
    if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
  };
  stage.addEventListener("focusin", onFocus);

  return () => {
    stage.removeEventListener("focusin", onFocus);
    observer.disconnect();
    parts.forEach(({ video }) => video?.pause());
  };
}

function reelList(root, motion) {
  const slides = [...root.querySelectorAll(".sr-slide")];
  if (!motion) return undefined;

  slides.forEach((slide) => {
    gsap.fromTo(
      slide.querySelector(".sr-media-in"),
      { scale: 1.08 },
      { scale: 1, ease: "none", scrollTrigger: { trigger: slide, start: "top bottom", end: "top 35%", scrub: 0.4 } },
    );
  });

  const videos = slides.map((slide) => slide.querySelector("video")).filter(Boolean);
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) target.play().catch(() => {});
      else target.pause();
    });
  }, { threshold: 0.2 });
  videos.forEach((video) => observer.observe(video));

  return () => {
    observer.disconnect();
    videos.forEach((video) => video.pause());
  };
}

/* --------------------------------------------------------------- stack */

function stack(root) {
  const section = root.querySelector(".sr-stack");
  const rows = [...section.querySelectorAll(".sr-row")].map((row) => {
    const inner = row.querySelector(".sr-row-in");
    return {
      inner,
      dir: Number(row.dataset.dir),
      x: 0,
      width: 1,
      skew: gsap.quickTo(inner, "skewX", { duration: 0.7, ease: "power3.out" }),
    };
  });

  const measure = () => {
    rows.forEach((row, i) => {
      const [a, b] = row.inner.children;
      const width = b.offsetLeft - a.offsetLeft;
      // The second row starts half a loop in, so the two never line up.
      if (row.width === 1) row.x = i % 2 ? -width / 2 : 0;
      row.width = width;
    });
  };
  measure();
  ScrollTrigger.addEventListener("refreshInit", measure);

  let velocity = 0;
  let boost = 0;
  let slow = 1;
  let slowTarget = 1;
  const st = ScrollTrigger.create({
    trigger: section,
    start: "top bottom",
    end: "bottom top",
    onUpdate: (self) => { velocity = self.getVelocity(); },
  });

  const BASE = 64; // px per second
  const tick = (_time, deltaTime) => {
    if (!st.isActive) return;
    const step = Math.min(deltaTime, 50) / 1000;
    velocity *= 0.9;
    boost += (Math.min(Math.abs(velocity) / 160, 12) - boost) * 0.1;
    slow += (slowTarget - slow) * 0.08;
    const speed = BASE * (1 + boost) * slow;
    const lean = gsap.utils.clamp(0, 5, Math.abs(velocity) / 400);
    rows.forEach((row) => {
      row.x += row.dir * speed * step;
      if (row.x <= -row.width) row.x += row.width;
      else if (row.x > 0) row.x -= row.width;
      gsap.set(row.inner, { x: row.x });
      row.skew(-row.dir * lean);
    });
  };
  gsap.ticker.add(tick);

  // Like the live marquee: it slows right down under the mouse.
  const onEnter = (event) => { if (event.pointerType === "mouse") slowTarget = 0.2; };
  const onLeave = () => { slowTarget = 1; };
  section.addEventListener("pointerenter", onEnter);
  section.addEventListener("pointerleave", onLeave);

  return () => {
    gsap.ticker.remove(tick);
    ScrollTrigger.removeEventListener("refreshInit", measure);
    section.removeEventListener("pointerenter", onEnter);
    section.removeEventListener("pointerleave", onLeave);
  };
}

/* ------------------------------------------------------------- reviews */

function reviewsPinned(root) {
  const section = root.querySelector(".sr-reviews");
  const stage = section.querySelector(".sr-rstage");
  const list = stage.querySelector(".sr-quotes");
  const items = [...list.children];
  const count = items.length;
  const bars = [...stage.querySelectorAll(".sr-bar-fill")];
  const strip = stage.querySelector(".sr-count-strip");

  // The heading sits a fixed gap above the quote, whatever the screen height.
  const measure = () => section.style.setProperty("--sr-qh", `${list.offsetHeight}px`);
  measure();
  ScrollTrigger.addEventListener("refreshInit", measure);

  const tl = gsap.timeline({ defaults: { ease: "none" } });
  items.forEach((item, i) => {
    const words = item.querySelectorAll(".sr-qw");
    const source = item.querySelector(".sr-qsource");
    if (i > 0) {
      tl.to(items[i - 1], { autoAlpha: 0, y: -44, duration: 0.45, ease: "power2.in" })
        .fromTo(item, { autoAlpha: 0, y: 52 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" }, ">-0.1")
        .to(strip, { yPercent: (-100 * i) / count, duration: 0.5, ease: "power2.inOut" }, "<");
    }
    const read = (words.length - 1) * 0.05 + 0.3;
    tl.fromTo(words, { color: UNREAD }, { color: INK, duration: 0.3, stagger: 0.05 }, ">")
      .fromTo(bars[i], { scaleX: 0 }, { scaleX: 1, duration: read }, "<")
      .fromTo(source, { autoAlpha: 0.35 }, { autoAlpha: 1, duration: 0.3 }, ">-0.2")
      .set({}, {}, "+=0.6");
  });

  ScrollTrigger.create({
    trigger: stage,
    pin: true,
    start: "top top",
    end: () => `+=${Math.round(tl.duration() * window.innerHeight * 0.3)}`,
    animation: tl,
    scrub: 0.5,
    anticipatePin: 1,
  });

  return () => {
    ScrollTrigger.removeEventListener("refreshInit", measure);
    section.style.removeProperty("--sr-qh");
  };
}

function reviewsList(root) {
  root.querySelectorAll(".sr-quote").forEach((item) => {
    gsap.fromTo(
      item.querySelectorAll(".sr-qw"),
      { color: UNREAD },
      {
        color: INK,
        duration: 0.3,
        stagger: 0.05,
        ease: "none",
        scrollTrigger: { trigger: item, start: "top 80%", end: "bottom 55%", scrub: 0.4 },
      },
    );
  });
}

/* ------------------------------------------------------------- contact */

function contact(root, finePointer) {
  const section = root.querySelector(".sr-cta");
  const title = section.querySelector(".sr-cta-title");
  const trigger = () => ({ trigger: title, start: "top 80%", once: true });

  // The card opens from the container edges to the full width.
  gsap.timeline({ scrollTrigger: { trigger: section, start: "top bottom", end: "top 8%", scrub: 0.5 } })
    .fromTo(section.querySelector(".sr-cta-bg"), { "--sr-g": 0 }, { "--sr-g": 1, ease: "power1.inOut" }, 0)
    .fromTo(section.querySelector(".sr-cta-photo-in"), { scale: 1.12 }, { scale: 1, ease: "none" }, 0);

  SplitText.create(title, {
    type: "lines",
    mask: "lines",
    linesClass: "sr-cl",
    autoSplit: true,
    onSplit: (self) =>
      gsap.from(self.lines, { yPercent: 115, duration: 1.2, ease: "expo.out", stagger: 0.09, scrollTrigger: trigger() }),
  });
  gsap.from([section.querySelector(".sr-cta-desc"), section.querySelector(".sr-cta-actions")], {
    autoAlpha: 0,
    y: 24,
    duration: 1,
    delay: 0.3,
    ease: "power3.out",
    stagger: 0.1,
    scrollTrigger: trigger(),
  });

  if (!finePointer) return undefined;

  // Magnetic buttons: within 80px they lean toward the pointer, then spring back.
  const RANGE = 80;
  const magnets = [...section.querySelectorAll(".sr-magnet")].map((el) => ({ el, inside: false }));
  let frame = 0;
  let pointer = null;
  const update = () => {
    frame = 0;
    magnets.forEach((magnet) => {
      const box = magnet.el.getBoundingClientRect();
      const dx = pointer ? pointer.x - (box.left + box.width / 2) : Infinity;
      const dy = pointer ? pointer.y - (box.top + box.height / 2) : Infinity;
      const gap = Math.hypot(Math.max(0, Math.abs(dx) - box.width / 2), Math.max(0, Math.abs(dy) - box.height / 2));
      if (gap < RANGE) {
        const pull = 1 - gap / RANGE;
        magnet.inside = true;
        gsap.to(magnet.el, {
          x: gsap.utils.clamp(-10, 10, dx * 0.16 * pull),
          y: gsap.utils.clamp(-7, 7, dy * 0.28 * pull),
          duration: 0.45,
          ease: "power3.out",
          overwrite: true,
        });
      } else if (magnet.inside) {
        magnet.inside = false;
        gsap.to(magnet.el, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.4)", overwrite: true });
      }
    });
  };
  const onMove = (event) => {
    pointer = { x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(update);
  };
  const onLeave = () => {
    pointer = null;
    if (!frame) frame = requestAnimationFrame(update);
  };
  section.addEventListener("pointermove", onMove);
  section.addEventListener("pointerleave", onLeave);

  return () => {
    cancelAnimationFrame(frame);
    section.removeEventListener("pointermove", onMove);
    section.removeEventListener("pointerleave", onLeave);
  };
}

/* ---------------------------------------------------------------- all */

export function createShowreelMotion(root) {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  let disposed = false;
  const heroCtx = gsap.context(() => {}, root);
  const mm = gsap.matchMedia();

  // The hero waits for the font so the lines are measured once, correctly.
  if (window.matchMedia(MOTION).matches) {
    const fonts = document.fonts?.ready ?? Promise.resolve();
    Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 1500))]).then(() => {
      if (!disposed) heroCtx.add(() => heroEntrance(root));
    });
  }

  mm.add({ cinema: CINEMA, pinned: PINNED, motion: MOTION, fine: FINE }, ({ conditions }) => {
    const { cinema, pinned, motion, fine } = conditions;
    const cleanups = [];
    if (motion) titleReveal(root.querySelector(".sr-reel-head"));
    cleanups.push(cinema ? reelCinema(root) : reelList(root, motion));
    if (motion) cleanups.push(stack(root));
    if (motion) titleReveal(root.querySelector(".sr-reviews-head"));
    if (pinned) cleanups.push(reviewsPinned(root));
    else if (motion) reviewsList(root);
    if (motion) cleanups.push(contact(root, fine));
    return () => cleanups.forEach((cleanup) => cleanup?.());
  });

  // A late font swap changes heading heights, and with them every start.
  document.fonts?.ready.then(() => {
    if (!disposed) ScrollTrigger.refresh();
  });

  return () => {
    disposed = true;
    mm.revert();
    heroCtx.revert();
  };
}
