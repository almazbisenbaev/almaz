"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import { HIRE_URL, channels, external, intro, projects, shortReviews, stack } from "../_shared/content";
import { SCREENS, buildScreen } from "./board";

const data = {
  intro,
  projects,
  quotes: shortReviews,
  stack,
  channels,
  hireUrl: HIRE_URL,
  year: new Date().getFullYear(),
};
const WORK = SCREENS.findIndex((s) => s.id === "work");
const REVIEWS = SCREENS.findIndex((s) => s.id === "reviews");
const timeNow = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export default function Departures({ fontClassName }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const shownRef = useRef("");
  const [screen, setScreen] = useState(0);
  const [project, setProject] = useState(0);
  const [quote, setQuote] = useState(0);
  const [clock, setClock] = useState("--:--");
  const [engine, setEngine] = useState(null);
  const [size, setSize] = useState(null);
  const [, remeasure] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [noGl, setNoGl] = useState(false);

  // The board keeps the visitor's own time, the way a station board would.
  useEffect(() => {
    const tick = () => setClock(timeNow());
    tick();
    const id = setInterval(tick, 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const root = rootRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    (async () => {
      // The flaps are printed with the page's own typeface, so wait for it.
      const fontFamily = getComputedStyle(root).getPropertyValue("--dp-flap").trim() || "sans-serif";
      await document.fonts.load(`600 100px ${fontFamily.split(",")[0]}`).catch(() => {});
      const { createDepartures } = await import("./engine");
      if (cancelled) return;
      try {
        const created = createDepartures({
          canvas: canvasRef.current,
          root,
          projects,
          fontFamily,
          reducedMotion,
          onLayout: (next) => (next ? setSize(next) : remeasure((n) => n + 1)),
          onReady: () => setReady(true),
        });
        engineRef.current = created;
        setEngine(created);
        setSize(created.size);
      } catch (error) {
        console.warn("Departures: WebGL unavailable, showing the flat version.", error);
        setNoGl(true);
        setSize(window.innerWidth / window.innerHeight < 0.85 ? { cols: 20, rows: 23 } : { cols: 46, rows: 15 });
      }
    })();
    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const grid = useMemo(
    () => (size ? buildScreen(SCREENS[screen].id, size, data, { project, quote, clock }) : null),
    [size, screen, project, quote, clock]
  );

  // A new screen or a new review ripples across the whole board; a tick of
  // the clock or a change of project only turns the flaps that differ.
  useEffect(() => {
    if (!grid || !engine) return;
    const key = `${size.cols}:${screen}:${quote}`;
    engine.show(grid, { ripple: shownRef.current !== key });
    shownRef.current = key;
  }, [grid, engine, size, screen, quote]);

  // Left alone, the work board steps through the projects and the reviews
  // board through the reviews.
  useEffect(() => {
    if (paused) return undefined;
    if (screen === WORK) {
      const id = setInterval(() => setProject((p) => (p + 1) % projects.length), 5500);
      return () => clearInterval(id);
    }
    if (screen === REVIEWS) {
      const id = setInterval(() => setQuote((q) => (q + 1) % data.quotes.length), 11000);
      return () => clearInterval(id);
    }
    return undefined;
  }, [screen, paused]);

  // Arrow keys, number keys, the wheel and a swipe all change the screen.
  useEffect(() => {
    const go = (step) => setScreen((s) => Math.min(SCREENS.length - 1, Math.max(0, s + step)));
    let travelled = 0;
    let lastTurn = 0;
    let touch = null;
    const onWheel = (event) => {
      const t = performance.now();
      if (t - lastTurn < 900) return;
      travelled += event.deltaY;
      if (Math.abs(travelled) > 70) {
        go(travelled > 0 ? 1 : -1);
        travelled = 0;
        lastTurn = t;
      }
    };
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (["ArrowRight", "ArrowDown", "PageDown"].includes(event.key)) go(1);
      else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) go(-1);
      else if (/^[1-9]$/.test(event.key) && Number(event.key) <= SCREENS.length) setScreen(Number(event.key) - 1);
    };
    const onTouchStart = (event) => {
      touch = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    };
    const onTouchEnd = (event) => {
      if (!touch) return;
      const dx = event.changedTouches[0].clientX - touch.x;
      const dy = event.changedTouches[0].clientY - touch.y;
      touch = null;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  const act = (region) => {
    if (region.screen !== undefined) setScreen(region.screen);
    if (region.step) setQuote((q) => (q + region.step + data.quotes.length) % data.quotes.length);
  };
  const hold = { onPointerEnter: () => setPaused(true), onPointerLeave: () => setPaused(false) };

  return (
    <div ref={rootRef} className={`dp ${fontClassName}${ready ? " is-ready" : ""}${noGl ? " dp-nogl" : ""}`}>
      <canvas ref={canvasRef} className="dp-canvas" aria-hidden="true" />
      <div className="dp-stage" data-stage aria-hidden="true" />

      <header className="dp-nav">
        <button type="button" className="dp-logo" onClick={() => setScreen(0)} aria-label="almaz, back to the welcome board">
          <span className="dp-sign" aria-hidden="true"><ArrowUpRight className="h-[0.62em]" /></span>
          almaz
        </button>
        <a className="dp-btn" href={HIRE_URL} {...external()}>Hire me <ArrowUpRight className="h-[0.65em]" /></a>
      </header>

      <h1 className="dp-sr">{intro.fullName}, {intro.role}</h1>
      {/* What the board is showing, as text. */}
      <p className="dp-sr" aria-live="polite">{grid?.text.filter(Boolean).join(". ")}</p>

      {noGl && grid && (
        <div className="dp-flat">
          <pre>{grid.text.join("\n")}</pre>
          <ul>
            {grid.regions.filter((r) => r.href).map((r, i) => (
              <li key={i}><a href={r.href} {...external(r.external)}>{r.label}</a></li>
            ))}
          </ul>
        </div>
      )}

      {/* The runs of flaps that are links, as real links laid over them. */}
      {!noGl && engine && grid && (
        <div className="dp-hits">
          {grid.regions.map((region, i) => {
            const style = engine.rectOf(region.col, region.row, region.length, region.span);
            const key = `${screen}-${i}`;
            if (region.href) {
              const select = region.project !== undefined ? () => setProject(region.project) : undefined;
              return (
                <a
                  key={key}
                  href={region.href}
                  {...external(region.external)}
                  aria-label={region.label}
                  style={style}
                  onMouseEnter={select}
                  onFocus={select}
                  {...hold}
                />
              );
            }
            return <button key={key} type="button" aria-label={region.label} style={style} onClick={() => act(region)} {...hold} />;
          })}
        </div>
      )}

      <nav className="dp-tabs" aria-label="Board">
        {SCREENS.map((s, i) => (
          <button key={s.id} type="button" aria-current={i === screen ? "true" : undefined} onClick={() => setScreen(i)}>
            <b>{i + 1}</b>{s.label}
          </button>
        ))}
      </nav>
      <p className="dp-hint" aria-hidden="true">Arrow keys, scroll or swipe to change the board</p>
    </div>
  );
}
