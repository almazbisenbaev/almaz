"use client";

import { useEffect, useRef, useState } from "react";
import ArrowUpRight from "@/components/icons/arrow-up-right";

const pad = (n) => String(n).padStart(2, "0");
/* Exactly two quote sizes: short quotes (up to 200 characters) and normal. */
const isShort = (review) => review.quote.length <= 200;

const STACK_EDGE = 24; // minimum space above and below the whole pile, in px

/* position: sticky does the piling; this effect only adds what CSS cannot:
   equal card heights, a vertically centred pile, depth on covered cards, and
   the counter. Without JavaScript the cards are a plain readable list. */
export default function ReviewsStack({ reviews }) {
  const sectionRef = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const list = section.querySelector(".reviews-stack-cards");
    const cards = [...list.children];
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let height = 0;
    let peek = 14; // how much of each covered card stays visible; set in CSS
    let viewport = { width: 0, height: 0 };
    let top = STACK_EDGE;
    let stacking = false;
    let frame = 0;
    let width = 0;

    const update = () => {
      frame = 0;
      if (!stacking) return;
      // Walk from the newest card down: each card that has landed adds one
      // level of depth to every card beneath it.
      let depth = 0;
      let current = -1;
      for (let i = cards.length - 1; i >= 0; i -= 1) {
        cards[i].style.setProperty("--depth", motion.matches ? depth.toFixed(3) : "0");
        const landed = top + i * peek;
        const arrival = Math.min(Math.max(1 - (cards[i].getBoundingClientRect().top - landed) / height, 0), 1);
        depth += arrival;
        if (current < 0 && arrival > 0.5) current = i;
      }
      setActive(Math.max(current, 0));
    };

    const measure = () => {
      // Drop the equalised height first so each card reports its natural one.
      delete section.dataset.stacking;
      height = Math.max(...cards.map((card) => card.offsetHeight));
      peek = parseFloat(getComputedStyle(section).getPropertyValue("--stack-peek")) || 14;
      viewport = { width: window.innerWidth, height: window.innerHeight };
      const pile = height + (cards.length - 1) * peek;
      // Pile up only when the whole pile fits on screen; otherwise a long quote
      // would stick with its link cut off.
      stacking = pile + STACK_EDGE * 2 <= window.innerHeight;
      if (stacking) {
        top = Math.max(STACK_EDGE, (window.innerHeight - pile) / 2);
        section.style.setProperty("--stack-height", `${height}px`);
        section.style.setProperty("--stack-top", `${top}px`);
        section.dataset.stacking = "true";
      } else {
        cards.forEach((card) => card.style.removeProperty("--depth"));
      }
      update();
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    // Equalising the heights resizes the list, so only a width change re-measures.
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === width) return;
      width = entry.contentRect.width;
      measure();
    });

    observer.observe(list);
    document.fonts?.ready.then(measure);
    // A phone's address bar sliding away resizes the window by a little on every
    // scroll; re-measuring then would make the pile jump. Only a real resize counts.
    const resize = () => {
      const turned = window.innerWidth !== viewport.width;
      if (turned || Math.abs(window.innerHeight - viewport.height) > 150) measure();
    };
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", schedule, { passive: true });
    motion.addEventListener("change", update);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", schedule);
      motion.removeEventListener("change", update);
    };
  }, []);

  return (
    <section ref={sectionRef} className="section reviews-stack" aria-labelledby="reviews-stack-title">
      <div className="site-container reviews-stack-layout">
        <div className="reviews-stack-copy">
          <h2 id="reviews-stack-title">What people say</h2>
          <div className="reviews-stack-progress" aria-hidden="true">
            <p className="reviews-stack-count"><strong>{pad(active + 1)}</strong> / {pad(reviews.length)}</p>
            <div className="reviews-stack-bar"><span style={{ transform: `scaleX(${(active + 1) / reviews.length})` }} /></div>
          </div>
        </div>
        <div className="reviews-stack-cards" style={{ "--count": reviews.length }}>
          {reviews.map((review, i) => (
            <figure key={review.id} className="reviews-stack-card" style={{ "--i": i }}>
              <span className="reviews-stack-number">{pad(i + 1)}</span>
              <blockquote className={isShort(review) ? "is-short" : undefined}>{review.quote}</blockquote>
              <figcaption>
                {/* Each review links to where it was left, so sources can be mixed. */}
                <a className="reviews-stack-link" href={review.url} target="_blank" rel="noopener noreferrer">
                  View on {review.source.name} <ArrowUpRight />
                </a>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
