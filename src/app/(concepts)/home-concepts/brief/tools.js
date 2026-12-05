/**
 * The live tech-marquee chips (same icons, tints and text colours), plus the
 * three tools from the shared `stack` list that the projects name but that
 * have no icon file: WooCommerce, GSAP and Three.js. Those carry a dot in
 * their brand colour instead of an invented logo.
 *
 * Every text colour clears 4.5:1 on its chip over the cream page, as the
 * live marquee requires (WooCommerce 6.0, GSAP 5.8).
 */
import IconFigma from "@/assets/images/icon-figma.svg";
import IconFramer from "@/assets/images/icon-framer.svg";
import IconJs from "@/assets/images/icon-js.svg";
import IconNext from "@/assets/images/icon-next.svg";
import IconReact from "@/assets/images/icon-react.svg";
import IconSupabase from "@/assets/images/icon-supabase.svg";
import IconWebflow from "@/assets/images/icon-webflow.svg";
import IconWp from "@/assets/images/icon-wp.svg";
import { projectsFor } from "./needs";

export const TOOLS = [
  { name: "WordPress", icon: IconWp, chip: "#0671BE22", ink: "#1E6A8C" },
  { name: "WooCommerce", dot: "#7F54B3", chip: "#7F54B31F", ink: "#6B3FA0" },
  { name: "JavaScript", icon: IconJs, chip: "#EFD81C33", ink: "#000" },
  { name: "GSAP", dot: "#88CE02", chip: "#88CE0233", ink: "#3B6600" },
  { name: "React", icon: IconReact, chip: "#5ED3F333", ink: "#056C89" },
  { name: "Next.js", icon: IconNext, chip: "#00000011", ink: "#000" },
  { name: "Supabase", icon: IconSupabase, chip: "#3CC88B33", ink: "#167350" },
  { name: "Three.js", dot: "#222", chip: "#00000011", ink: "#000" },
  { name: "Webflow", icon: IconWebflow, chip: "#146EF522", ink: "#0F55BF" },
  { name: "Figma", icon: IconFigma, chip: "#EB4C1C33", ink: "#000" },
  { name: "Framer", icon: IconFramer, chip: "#00000011", ink: "#000" },
];

/** The tools the matching projects were built with; everything for "all". */
export const toolsFor = (need) => {
  if (need === "all") return new Set(TOOLS.map((tool) => tool.name));
  const used = new Set(projectsFor(need).flatMap((project) => project.skills));
  return new Set(TOOLS.filter((tool) => used.has(tool.name)).map((tool) => tool.name));
};
