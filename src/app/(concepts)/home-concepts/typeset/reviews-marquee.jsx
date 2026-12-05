"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

import ArrowUpRight from "@/components/icons/arrow-up-right";
import { reviews } from "@/data/reviews";
import { PROFILES } from "@/lib/site";

/** Quotes longer than this are clamped to eight lines and link to the original. */
const LONG_QUOTE = 300;

// Two rows of even length on wide screens: the longer quotes in one, the
// shorter in the other, so the cards in each row are about the same height.
const byLength = [...reviews].sort((a, b) => b.quote.length - a.quote.length);
const ROWS = [
  { id: "long", items: byLength.slice(0, 5), direction: 1 },
  { id: "short", items: byLength.slice(5), direction: -1 },
];
// Phones get one row with every quote, in the order they are kept.
const ONE_ROW = { id: "all", items: reviews, direction: 1 };

function Stars() {
  return (
    <span className="ts-stars" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20"><path d="M10 1.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L1.4 7.8l6-.8z" /></svg>
      ))}
    </span>
  );
}

function Card({ review, duplicate }) {
  const long = review.quote.length > LONG_QUOTE;
  return (
    <li className="ts-rv-item">
      <figure className="ts-rv-card">
        <svg className="ts-rv-mark" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M12 12a1 1 0 0 0 1-1V8.558a1 1 0 0 0-1-1h-1.388q0-.527.062-1.054.093-.558.31-.992t.559-.683q.34-.279.868-.279V3q-.868 0-1.52.372a3.3 3.3 0 0 0-1.085.992 4.9 4.9 0 0 0-.62 1.458A7.7 7.7 0 0 0 9 7.558V11a1 1 0 0 0 1 1zm-6 0a1 1 0 0 0 1-1V8.558a1 1 0 0 0-1-1H4.612q0-.527.062-1.054.094-.558.31-.992.217-.434.559-.683.34-.279.868-.279V3q-.868 0-1.52.372a3.3 3.3 0 0 0-1.085.992 4.9 4.9 0 0 0-.62 1.458A7.7 7.7 0 0 0 3 7.558V11a1 1 0 0 0 1 1z" />
        </svg>
        <blockquote className={long ? "ts-rv-quote is-long" : "ts-rv-quote"}>{review.quote}</blockquote>
        <figcaption className="ts-rv-foot">
          <span className="ts-rv-source">{review.source.name}</span>
          {long && (
            <a
              className="ts-rv-more"
              href={review.url}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={duplicate ? -1 : undefined}
            >
              Read on {review.source.name} <ArrowUpRight />
            </a>
          )}
        </figcaption>
      </figure>
    </li>
  );
}

function Row({ row }) {
  return (
    <div className={`ts-rv-row ts-rv-row--${row.id}`} data-direction={row.direction}>
      <div className="ts-rv-track">
        {/* One real group and two copies, so the loop never shows a gap on wide screens. */}
        {[0, 1, 2].map((copy) => (
          <ul key={copy} className="ts-rv-group" aria-hidden={copy > 0 || undefined}>
            {row.items.map((review) => <Card key={review.id} review={review} duplicate={copy > 0} />)}
          </ul>
        ))}
      </div>
    </div>
  );
}

export default function ReviewsMarquee() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const mm = gsap.matchMedia();

    mm.add({
      wide: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
      narrow: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
    }, (context) => {
      const { wide } = context.conditions;
      const rows = [...root.querySelectorAll(wide ? ".ts-rv-row--long, .ts-rv-row--short" : ".ts-rv-row--all")];
      const SPEED = wide ? 34 : 26; // px per second
      const cleanups = rows.map((row) => {
        const track = row.querySelector(".ts-rv-track");
        const direction = Number(row.dataset.direction);
        let loop = 0;
        let tween;
        let resume;

        const build = () => {
          const [first, second] = track.children;
          const next = second.offsetLeft - first.offsetLeft;
          if (!next || next === loop) return;
          const progress = tween ? tween.progress() : 0;
          tween?.kill();
          loop = next;
          tween = gsap.fromTo(track,
            { x: direction > 0 ? 0 : -loop },
            { x: direction > 0 ? -loop : 0, duration: loop / SPEED, ease: "none", repeat: -1 });
          tween.progress(progress);
        };
        build();
        const resize = new ResizeObserver(build);
        resize.observe(track);

        const ease = (timeScale, duration) => {
          clearTimeout(resume);
          gsap.to(tween, { timeScale, duration, ease: "power2.out", overwrite: true });
        };
        const onEnter = (event) => { if (event.pointerType === "mouse") ease(0, 0.6); };
        const onLeave = (event) => {
          if (event.pointerType === "mouse" && !row.contains(document.activeElement)) ease(1, 0.9);
        };
        // Held while a finger is on it, even during a vertical swipe.
        const onTouchStart = () => ease(0, 0.25);
        const onTouchEnd = () => {
          clearTimeout(resume);
          resume = setTimeout(() => ease(1, 0.9), 1200);
        };
        // A focused link stops the row and is brought fully into view.
        const onFocusIn = (event) => {
          ease(0, 0.3);
          const card = event.target.closest(".ts-rv-item");
          const box = row.getBoundingClientRect();
          const rect = card.getBoundingClientRect();
          if (rect.left >= box.left + 24 && rect.right <= box.right - 24) return;
          const inset = Math.max(24, (box.width - rect.width) / 2);
          const x = inset - card.offsetLeft; // the track is the cards' offset parent
          const raw = direction > 0 ? -x / loop : (x + loop) / loop;
          gsap.to(tween, { progress: gsap.utils.wrap(0, 1, raw), duration: 0.6, ease: "power3.out" });
        };
        const onFocusOut = (event) => { if (!row.contains(event.relatedTarget)) ease(1, 0.9); };

        row.addEventListener("pointerenter", onEnter);
        row.addEventListener("pointerleave", onLeave);
        row.addEventListener("touchstart", onTouchStart, { passive: true });
        row.addEventListener("touchend", onTouchEnd, { passive: true });
        row.addEventListener("touchcancel", onTouchEnd, { passive: true });
        row.addEventListener("focusin", onFocusIn);
        row.addEventListener("focusout", onFocusOut);

        return () => {
          clearTimeout(resume);
          resize.disconnect();
          tween?.kill();
          gsap.set(track, { clearProps: "transform" });
          row.removeEventListener("pointerenter", onEnter);
          row.removeEventListener("pointerleave", onLeave);
          row.removeEventListener("touchstart", onTouchStart);
          row.removeEventListener("touchend", onTouchEnd);
          row.removeEventListener("touchcancel", onTouchEnd);
          row.removeEventListener("focusin", onFocusIn);
          row.removeEventListener("focusout", onFocusOut);
        };
      });
      return () => cleanups.forEach((cleanup) => cleanup());
    });

    return () => mm.revert();
  }, []);

  return (
    <section ref={rootRef} className="ts-reviews" aria-labelledby="ts-reviews-title">
      <div className="site-container ts-reviews-head">
        <div>
          <p className="ts-eyebrow">Reviews</p>
          <h2 id="ts-reviews-title" className="ts-h2 ts-reveal">What people say</h2>
        </div>
        <a className="ts-rating" href={PROFILES.upwork} target="_blank" rel="noopener noreferrer">
          <Stars />
          <span>5.0 on Upwork</span>
          <ArrowUpRight className="ts-rating-arrow" />
        </a>
      </div>
      <div className="ts-rv-rows">
        {ROWS.map((row) => <Row key={row.id} row={row} />)}
        <Row row={ONE_ROW} />
      </div>
    </section>
  );
}
