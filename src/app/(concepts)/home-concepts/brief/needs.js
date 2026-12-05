/**
 * Concept O — Brief: what each kind of job means.
 *
 * This is the one place that decides which projects belong to which choice.
 * It reads nothing but each project's `skills` in `@/data/works`:
 *
 *   store    anything built on WooCommerce          → Silverskin Coffee, Muafaktur
 *   website  WordPress work that is not a shop      → Funky Ramen, Prince Food, Factory SL, Monitask
 *   app      Next.js, Supabase, AI or Three.js      → Polyglossa, Planets and Stars
 *   all      every project in the live order        (Glowy Icons only shows up here)
 *
 * The same `skills` lists are what get highlighted in each card's skills line,
 * and the tools shown for a choice are the matching projects' skills that
 * appear in TOOLS. Add a project with the right skills and it lands in the
 * right place without touching anything else.
 */
import { portfolioProjects } from "@/data/works";

export const NEEDS = {
  all: {
    label: "Show everything",
    short: "All",
    heading: "Let’s build your next website.",
    tools: "The whole toolkit.",
  },
  website: {
    skills: ["WordPress"],
    without: ["WooCommerce"],
    label: "A business website",
    short: "Website",
    noun: ["business website", "business websites"],
    hint: "WordPress",
    heading: "Let’s build your next website.",
    tools: "For a business website.",
  },
  store: {
    skills: ["WooCommerce"],
    label: "An online store",
    short: "Store",
    noun: ["online store", "online stores"],
    hint: "WooCommerce",
    heading: "Let’s build your online store.",
    tools: "For an online store.",
  },
  app: {
    skills: ["Next.js", "Supabase", "AI", "Three.js"],
    label: "A web app with AI",
    short: "Web app",
    noun: ["web app", "web apps"],
    hint: "Next.js, AI",
    heading: "Let’s build your web app.",
    tools: "For a web app with AI.",
  },
};

/** The three real choices, in the order the live CTA names them. */
export const CHOICES = ["website", "store", "app"];

/** Every option of the radio group, "Show everything" last. */
export const OPTIONS = [...CHOICES, "all"];

export const isNeed = (value) => typeof value === "string" && value in NEEDS;

export const matches = (need, project) => {
  if (need === "all") return true;
  const { skills, without = [] } = NEEDS[need];
  return skills.some((skill) => project.skills.includes(skill))
    && !without.some((skill) => project.skills.includes(skill));
};

/** Skills worth highlighting on a card for the current choice. */
export const isHit = (need, skill) => need !== "all" && NEEDS[need].skills.includes(skill);

export const PROJECTS = portfolioProjects;

export const projectsFor = (need) => PROJECTS.filter((project) => matches(need, project));

/** "9 projects", "4 business websites", "2 online stores", "1 web app". */
export const countLine = (need) => {
  const n = projectsFor(need).length;
  if (need === "all") return `${n} ${n === 1 ? "project" : "projects"}`;
  const [one, many] = NEEDS[need].noun;
  return `${n} ${n === 1 ? one : many}`;
};
