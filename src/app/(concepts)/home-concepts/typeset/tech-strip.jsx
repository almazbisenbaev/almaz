"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

import IconFigma from "@/assets/images/icon-figma.svg";
import IconFramer from "@/assets/images/icon-framer.svg";
import IconJs from "@/assets/images/icon-js.svg";
import IconNext from "@/assets/images/icon-next.svg";
import IconReact from "@/assets/images/icon-react.svg";
import IconSupabase from "@/assets/images/icon-supabase.svg";
import IconWebflow from "@/assets/images/icon-webflow.svg";
import IconWp from "@/assets/images/icon-wp.svg";

// The live strip's chips, colours and contrast-checked label colours, as they are.
const TECHNOLOGIES = [
  { name: "WordPress", icon: IconWp, chipColor: "#0671BE22", textColor: "#1E6A8C" },
  { name: "JavaScript", icon: IconJs, chipColor: "#EFD81C33", textColor: "#000" },
  { name: "React", icon: IconReact, chipColor: "#5ED3F333", textColor: "#056C89" },
  { name: "Webflow", icon: IconWebflow, chipColor: "#146EF522", textColor: "#0F55BF" },
  { name: "Next.js", icon: IconNext, chipColor: "#00000011", textColor: "#000" },
  { name: "Supabase", icon: IconSupabase, chipColor: "#3CC88B33", textColor: "#167350" },
  { name: "Figma", icon: IconFigma, chipColor: "#EB4C1C33", textColor: "#000" },
  { name: "Framer", icon: IconFramer, chipColor: "#00000011", textColor: "#000" },
];

function Group({ duplicate = false }) {
  return (
    <ul className="ts-tech-group" aria-hidden={duplicate || undefined} aria-label={duplicate ? undefined : "Technologies I work with"}>
      {TECHNOLOGIES.map(({ name, icon: Icon, chipColor, textColor }) => (
        <li key={name} className="ts-chip" style={{ backgroundColor: chipColor, color: textColor }}>
          <Icon className="ts-chip-icon" />
          <span>{name}</span>
        </li>
      ))}
    </ul>
  );
}

/** One row of chips that drifts left; scrolling pushes it faster and it eases back. */
export default function TechStrip() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const track = root.querySelector(".ts-tech-track");
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const BASE = 64; // px per second at rest
      let loop = 0;
      let x = 0;
      let speed = 1;
      let hovered = false;
      let visible = true;
      let lastY = window.scrollY;

      const measure = () => {
        const [first, second] = track.children;
        loop = second.offsetLeft - first.offsetLeft;
      };
      measure();
      const resize = new ResizeObserver(measure);
      resize.observe(track);
      const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
      seen.observe(root);

      const tick = (time, deltaMs) => {
        // GSAP already shortens long stalls (a hidden tab); this only keeps slow frames honest.
        const dt = Math.min(deltaMs, 100) / 1000;
        const y = window.scrollY;
        const velocity = Math.abs(y - lastY) / Math.max(dt, 1 / 240);
        lastY = y;
        const target = (hovered ? 0.25 : 1) + Math.min(velocity / 240, 8);
        // Quick to pick up speed, slow to settle back.
        const rate = target > speed ? 0.22 : 0.035;
        speed += (target - speed) * (1 - Math.pow(1 - rate, dt * 60));
        if (!visible || !loop) return;
        x -= BASE * speed * dt;
        if (x <= -loop) x += loop;
        track.style.transform = `translate3d(${x}px, 0, 0)`;
      };
      gsap.ticker.add(tick);

      const enter = (event) => { if (event.pointerType !== "touch") hovered = true; };
      const leave = () => { hovered = false; };
      root.addEventListener("pointerenter", enter);
      root.addEventListener("pointerleave", leave);

      return () => {
        gsap.ticker.remove(tick);
        resize.disconnect();
        seen.disconnect();
        root.removeEventListener("pointerenter", enter);
        root.removeEventListener("pointerleave", leave);
        track.style.transform = "";
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <div ref={rootRef} className="ts-tech">
      <div className="ts-tech-track">
        <Group />
        <Group duplicate />
      </div>
    </div>
  );
}
