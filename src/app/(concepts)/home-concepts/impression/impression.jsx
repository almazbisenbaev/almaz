"use client";

import { useEffect, useRef, useState } from "react";
import ConceptCards, { ConceptNav, ConceptTabs, SECTIONS, useStepNav } from "../_shared/cards";
import { pickReviews, projects, stack } from "../_shared/content";

const quotes = pickReviews("ux-and-business-oriented", "frontend-requirements", "quick-javascript-help");
// The pile of tools, bottom sheet first; Figma's orange ends up on top.
const pile = [...stack.filter((tool) => tool.name !== "Figma").reverse(), stack.find((tool) => tool.name === "Figma")];
const LAST = SECTIONS.length - 1;
const bound = (i) => Math.min(LAST, Math.max(0, i));

export default function Impression({ fontClassName }) {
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
      // The reliefs are set in the page's own typeface, so wait for it.
      const font = getComputedStyle(root).getPropertyValue("--im-sans").trim() || "sans-serif";
      await document.fonts.load(`900 100px ${font.split(",")[0]}`).catch(() => {});
      const { createImpression } = await import("./engine");
      if (cancelled) return;
      try {
        engineRef.current = createImpression({
          canvas: canvasRef.current,
          root,
          projects,
          stack: pile,
          font,
          reducedMotion,
          onReady: () => setReady(true),
        });
        setEngine(engineRef.current);
      } catch (error) {
        console.warn("Impression: WebGL unavailable, showing the flat version.", error);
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
    <div ref={rootRef} className={`cc im ${fontClassName}${ready ? " is-ready" : ""}${noGl ? " im-nogl" : ""}`}>
      <canvas ref={canvasRef} className="im-canvas" aria-hidden="true" />
      <div className="im-stage" data-stage aria-hidden="true" />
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
        eyebrow="First impression"
      />
      {!noGl && <p className="im-hint" aria-hidden="true">Run your cursor over the pins</p>}
    </div>
  );
}
