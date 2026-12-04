"use client";

import { useEffect, useRef } from "react";

/**
 * The diamond in the bottom-right corner of the footer: it rises into place
 * when the footer comes into view and turns slowly by itself. See `engine.js`.
 *
 * three.js is fetched only when the footer is getting close, and not at all
 * at sizes where the spot is hidden.
 */
export default function Diamond() {
  const spotRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const spot = spotRef.current;
    let engine = null;
    let cancelled = false;

    const start = async () => {
      try {
        const { createDiamond } = await import("./engine");
        if (cancelled) return;
        engine = createDiamond({
          canvas: canvasRef.current,
          spot,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        });
      } catch (error) {
        // No WebGL: the footer simply goes without its stone.
        console.warn("Diamond unavailable.", error);
      }
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || !spot.getBoundingClientRect().width) return;
        near.disconnect();
        start();
      },
      { rootMargin: "0px 0px 800px 0px" }
    );
    near.observe(spot);

    return () => {
      cancelled = true;
      near.disconnect();
      engine?.dispose();
    };
  }, []);

  return (
    <div ref={spotRef} className="footer-gem" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
