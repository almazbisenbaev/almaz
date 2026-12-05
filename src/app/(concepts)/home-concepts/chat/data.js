/**
 * What the conversation says. Everything comes from the same data the live
 * home page uses; the only new words are the visitor's four questions and a
 * few small labels.
 */
import { findWork } from "@/data/works";
import { intro, pickReviews, projects } from "../_shared/content";

export { intro };

/** The visitor's questions. Each one is the heading of its section. */
export const PROMPTS = {
  intro: "What do you do?",
  work: "Show me your work",
  reviews: "What do clients say?",
  start: "How do we start?",
};

/** Quick replies in the phone bar: where each one scrolls to. */
export const QUICK_REPLIES = [
  { id: "work", label: "Work" },
  { id: "reviews", label: "Reviews" },
  { id: "start", label: "Start a project" },
];

export const LEAD = "From WordPress and WooCommerce to Next.js apps with AI built in.";

export const CTA = {
  title: "Let’s build your next website.",
  description:
    "A business website, an online store, or a web app with AI built in. Tell me what you need and I’ll suggest a way to build it.",
};

/**
 * A project as a message: a recording becomes a video message, three or more
 * screenshots become an album, anything else a link preview with its cover.
 */
const toMessage = (project) => {
  const work = findWork(project.name) ?? {};
  const media = work.media ?? [];
  const video = media.find((item) => item.type === "video");
  const stills = media.filter((item) => item.type !== "video" && item.src !== project.image);
  const coverAlt = media.find((item) => item.src === project.image)?.alt ?? "";

  let kind = "link";
  if (video) kind = "video";
  else if (stills.length >= 3) kind = "album";

  return {
    ...project,
    clientUrl: work.clientUrl,
    kind,
    coverAlt,
    video: video ? { src: video.src, alt: video.alt } : null,
    album: kind === "album" ? stills.slice(0, 3) : [],
  };
};

/** Projects grouped by year, newest first, in the live order within a year. */
export const workByYear = [...new Set(projects.map((project) => project.year))]
  .sort((a, b) => Number(b) - Number(a))
  .map((year) => ({
    year,
    projects: projects.filter((project) => project.year === year).map(toMessage),
  }));

/** Six forwarded reviews, verbatim, alternating short and long. */
export const forwardedReviews = pickReviews(
  "ux-and-business-oriented",
  "site-setup-with-guide",
  "frontend-requirements",
  "wordpress-portfolio-theme",
  "repeat-client",
  "real-estate-ui-design",
);

/** Quotes up to this length are set large, like a one-line reply. */
export const SHORT_QUOTE = 160;

/** Quotes longer than this are folded to a few lines behind "Read more". */
export const FOLD_QUOTE = 240;
