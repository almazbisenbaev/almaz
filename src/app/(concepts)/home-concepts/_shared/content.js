/**
 * Everything the home page concepts say, pulled from the same data the live
 * home page uses so the three explorations stay comparable and nothing in
 * them is invented.
 */
import { findWork, portfolioProjects } from "@/data/works";
import { reviews } from "@/data/reviews";
import { PROFILES } from "@/lib/site";

export const HIRE_URL = PROFILES.telegram;

export const intro = {
  name: "Almaz",
  fullName: "Almaz Bissenbayev",
  role: "Full-Stack Web Developer",
  pitch:
    "From WordPress and WooCommerce to Next.js apps with AI built in.",
  stats: [
    { value: "8+", label: "years building for the web" },
    { value: "100+", label: "sites shipped" },
    { value: "5.0", label: "rating on Upwork" },
  ],
};

/** Covers in the order the live home page shows them: client work first. */
export const projects = portfolioProjects.map((project) => ({
  name: project.name,
  url: project.url,
  buttonText: project.buttonText,
  year: project.year,
  image: project.image,
  width: project.width,
  height: project.height,
  skills: project.skills,
  client: project.client,
  own: project.own,
  isExternal: project.url.startsWith("http") || project.url.startsWith("//"),
  // The cover's dominant colour and the one-line label the live page uses.
  tone: findWork(project.name)?.spotlight?.tone ?? "#d9d9d9",
  label: findWork(project.name)?.spotlight?.label ?? "",
  note: findWork(project.name)?.spotlight?.note ?? "",
}));

/** Short featured quotes, verbatim from `data/reviews.js`. */
export const featuredReviews = reviews
  .filter((review) => review.featured)
  .map((review) => ({ id: review.id, quote: review.quote, source: review.source.name, url: review.url }));


const toQuote = (review) => ({ id: review.id, quote: review.quote, source: review.source.name, url: review.url });

/** The shorter quotes, which can be set large. */
export const shortReviews = reviews.filter((review) => review.quote.length < 260).map(toQuote);

/** Specific quotes by id, in the order asked for. */
export const pickReviews = (...ids) =>
  ids.map((id) => reviews.find((review) => review.id === id)).filter(Boolean).map(toQuote);

export const stack = [
  { name: "WordPress", color: "#21759B" },
  { name: "WooCommerce", color: "#7F54B3" },
  { name: "JavaScript", color: "#EFD81C" },
  { name: "React", color: "#5ED3F3" },
  { name: "Next.js", color: "#111111" },
  { name: "Supabase", color: "#3ECF8E" },
  { name: "Webflow", color: "#146EF5" },
  { name: "Framer", color: "#0055FF" },
  { name: "Figma", color: "#F24E1E" },
  { name: "GSAP", color: "#88CE02" },
  { name: "Three.js", color: "#222222" },
];

export const channels = [
  { label: "Telegram", href: PROFILES.telegram },
  { label: "WhatsApp", href: PROFILES.whatsapp },
  { label: "YouTube", href: PROFILES.youtube },
  { label: "LinkedIn", href: PROFILES.linkedin },
  { label: "Upwork", href: PROFILES.upwork },
];

/** `target`/`rel` for links that leave the site. */
export const external = (isExternal = true) =>
  isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {};
