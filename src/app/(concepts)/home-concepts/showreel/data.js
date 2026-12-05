/**
 * What the showreel shows, all from the live site's data: the projects in the
 * live home page order (Prince Food moved to the front, because its recording
 * opens the reel), the short review quotes, and the marquee chips.
 */
import { findWork, portfolioProjects } from "@/data/works";
import { pickReviews } from "../_shared/content";

import IconFigma from "@/assets/images/icon-figma.svg";
import IconFramer from "@/assets/images/icon-framer.svg";
import IconJs from "@/assets/images/icon-js.svg";
import IconNext from "@/assets/images/icon-next.svg";
import IconReact from "@/assets/images/icon-react.svg";
import IconSupabase from "@/assets/images/icon-supabase.svg";
import IconWebflow from "@/assets/images/icon-webflow.svg";
import IconWp from "@/assets/images/icon-wp.svg";

const OPENER = "Prince Food";

const isExternal = (url) => /^(https?:)?\/\//.test(url);

export const reel = [
  ...portfolioProjects.filter((project) => project.name === OPENER),
  ...portfolioProjects.filter((project) => project.name !== OPENER),
].map((project) => {
  const spotlight = findWork(project.name)?.spotlight ?? {};
  const media = project.media ?? [];
  const recording = media.find((item) => item.type === "video");
  const still = media.find((item) => item.src === project.image);
  return {
    ...project,
    tone: spotlight.tone ?? "#d9d9d9",
    label: spotlight.label ?? "",
    recording,
    alt: recording ? "" : still?.alt ?? `${project.name} website`,
    external: isExternal(project.url),
  };
});

/** The five short quotes (`shortReviews`), verbatim, each with the platform it
 *  was left on. Ordered to open on the strongest line. */
export const quotes = pickReviews(
  "ux-and-business-oriented",
  "quick-javascript-help",
  "repeat-client",
  "frontend-requirements",
  "responsive-communication",
).map((review) => ({
  ...review,
  words: review.quote.split(" "),
}));

/* The live marquee's chips. Labels are 20px/600 on mobile and 36px/600 on
   desktop, so each keeps the live page's darkened text colour for 4.5:1. */
export const chips = [
  { name: "WordPress", icon: IconWp, chipColor: "#0671BE22", textColor: "#1E6A8C" },
  { name: "JavaScript", icon: IconJs, chipColor: "#EFD81C33", textColor: "#000" },
  { name: "React", icon: IconReact, chipColor: "#5ED3F333", textColor: "#056C89" },
  { name: "Webflow", icon: IconWebflow, chipColor: "#146EF522", textColor: "#0F55BF" },
  { name: "Next.js", icon: IconNext, chipColor: "#00000011", textColor: "#000" },
  { name: "Supabase", icon: IconSupabase, chipColor: "#3CC88B33", textColor: "#167350" },
  { name: "Figma", icon: IconFigma, chipColor: "#EB4C1C33", textColor: "#000" },
  { name: "Framer", icon: IconFramer, chipColor: "#00000011", textColor: "#000" },
];

/** The second row starts halfway through the list, so the rows never mirror. */
export const chipsAlt = [...chips.slice(4), ...chips.slice(0, 4)];

export const pad = (n) => String(n).padStart(2, "0");
