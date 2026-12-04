"use client";

import { useEffect, useRef, useState } from "react";
import ConceptCards, { ConceptNav, ConceptTabs, SECTIONS, useStepNav } from "../_shared/cards";
import { pickReviews, projects, stack } from "../_shared/content";

const quotes = pickReviews("ux-and-business-oriented", "frontend-requirements", "quick-javascript-help");
const LAST = SECTIONS.length - 1;
const bound = (i) => Math.min(LAST, Math.max(0, i));

export default function DroneShow({ fontClassName }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [section, setSection] = useState(0);
  const [project, setProject] = useState(0);
  const [quote, setQuote] = useState(0);
  const [ready, setReady] = useState(false);
  const [noGl, setNoGl] = useState(false);
  const [engine, setEngine] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const root = rootRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    (async () => {
      // The swarm spells words in the page's own typeface, so wait for it.
      const font = getComputedStyle(root).getPropertyValue("--ds-sans").trim() || "sans-serif";
      await document.fonts.load(`800 100px ${font.split(",")[0]}`).catch(() => {});
      const { createDroneShow } = await import("./engine");
      if (cancelled) return;
      try {
        engineRef.current = createDroneShow({
          canvas: canvasRef.current,
          root,
          projects,
          stack,
          font,
          reducedMotion,
          onReady: () => setReady(true),
        });
        setEngine(engineRef.current);
      } catch (error) {
        console.warn("Drone Show: WebGL unavailable, showing the flat version.", error);
        setNoGl(true);
      }
    })();
    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engine?.setProject(project);
    engine?.show(section);
  }, [engine, section, project]);

  useStepNav((direction) => setSection((s) => bound(s + direction)));

  return (
    <div ref={rootRef} className={`cc ds ${fontClassName}${ready ? " is-ready" : ""}${noGl ? " ds-nogl" : ""}`}>
      <canvas ref={canvasRef} className="ds-canvas" aria-hidden="true" />
      <div className="ds-stage" data-stage aria-hidden="true" />
      <ConceptNav onHome={() => setSection(0)} />
      {!noGl && <ConceptTabs active={section} onGo={setSection} />}
      <ConceptCards
        active={section}
        all={noGl}
        project={project}
        onProject={setProject}
        quotes={quotes}
        quote={quote}
        onQuote={setQuote}
        onGo={setSection}
        eyebrow="Now showing"
        onDark
      />
      {!noGl && <p className="ds-hint" aria-hidden="true">Fly your cursor through the swarm</p>}
    </div>
  );
}
