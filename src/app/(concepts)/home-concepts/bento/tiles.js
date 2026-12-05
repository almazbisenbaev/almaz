/**
 * What the bento grid shows and where each tile sits. Content comes from the
 * same data as the live home page; only the spans and crops are new.
 */
import IconFigma from "@/assets/images/icon-figma.svg";
import IconFramer from "@/assets/images/icon-framer.svg";
import IconJs from "@/assets/images/icon-js.svg";
import IconNext from "@/assets/images/icon-next.svg";
import IconReact from "@/assets/images/icon-react.svg";
import IconSupabase from "@/assets/images/icon-supabase.svg";
import IconWebflow from "@/assets/images/icon-webflow.svg";
import IconWp from "@/assets/images/icon-wp.svg";
import { findWork, portfolioProjects } from "@/data/works";

/**
 * Spans per breakpoint as [columns, rows]: phones have 2 columns, tablets 4,
 * desktops 6, and a row is half a column tall, so [1, 2] is a square.
 * `focus` is the object-position that keeps the cover's subject in a crop
 * (`focusWide` overrides it from tablet up, where the crop is wider).
 * Every band adds up to the full width, so the grid never has a hole. On a
 * phone a full-width cover takes its own aspect ratio instead of rows: it has
 * no neighbour to line up with, and the whole screenshot fits.
 */
const LAYOUT = {
  "Funky Ramen": { sm: [2, 3], md: [4, 4], lg: [4, 4], focus: "50% 50%" },
  "Prince Food": { sm: [1, 2], md: [2, 3], lg: [2, 4], focus: "0% 50%" },
  "Factory SL": { sm: [1, 2], md: [2, 3], lg: [2, 4], focus: "0% 50%" },
  "Silverskin Coffee": { sm: [2, 3], md: [4, 4], lg: [4, 4], focus: "50% 40%" },
  Muafaktur: { sm: [1, 2], md: [2, 3], lg: [2, 3], focus: "88% 50%", focusWide: "0% 50%" },
  Monitask: { sm: [1, 2], md: [2, 3], lg: [2, 3], focus: "18% 45%" },
  Polyglossa: { sm: [2, 3], md: [4, 4], lg: [2, 3], focus: "14% 55%" },
  "Planets and Stars": { sm: [1, 2], md: [2, 3], lg: [4, 4], focus: "60% 45%" },
  "Glowy Icons": { sm: [1, 2], md: [2, 3], lg: [2, 4], focus: "50% 50%" },
};

const FALLBACK = { sm: [2, 3], md: [2, 3], lg: [2, 3], focus: "50% 50%" };

export const slugOf = (name) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The URL fragment that opens a project's sheet, e.g. `#project-funky-ramen`. */
export const hashOf = (name) => `#project-${slugOf(name)}`;

export const isExternal = (url) => url.startsWith("http") || url.startsWith("//");

/** Every home page project, in the live order, with its sheet copy and tile spans. */
export const PROJECTS = portfolioProjects.map((project) => {
  const layout = LAYOUT[project.name] ?? FALLBACK;
  const media = project.media ?? [];
  return {
    ...project,
    slug: slugOf(project.name),
    description: findWork(project.name)?.description ?? "",
    recording: media.find((item) => item.type === "video") ?? null,
    coverAlt: media.find((item) => item.src === project.image)?.alt ?? `${project.name} website`,
    layout,
  };
});

export const projectFromHash = (hash) =>
  PROJECTS.find((project) => hashOf(project.name) === hash) ?? null;

/** CSS variables the grid reads for a tile's span at each breakpoint. */
export const spanStyle = ({ sm, md = sm, lg = md }) => ({
  "--c-sm": sm[0],
  "--r-sm": sm[1],
  "--c-md": md[0],
  "--r-md": md[1],
  "--c-lg": lg[0],
  "--r-lg": lg[1],
});

/** `sizes` for a cover that fills a tile of these spans. */
export const tileSizes = ({ sm, md = sm, lg = md }) =>
  [
    `(max-width: 639px) ${sm[0] === 2 ? "100vw" : "50vw"}`,
    `(max-width: 1023px) ${Math.round((md[0] / 4) * 100)}vw`,
    `${Math.round((lg[0] / 6) * 1232)}px`,
  ].join(", ");

/**
 * The live tech marquee's tools, with its chip colours. Several brand colours
 * carry a darkened text colour so the names keep 4.5:1 on their tint.
 */
export const STACK = [
  { name: "WordPress", icon: IconWp, chip: "#0671BE22", ink: "#1E6A8C" },
  { name: "JavaScript", icon: IconJs, chip: "#EFD81C33", ink: "#000" },
  { name: "React", icon: IconReact, chip: "#5ED3F333", ink: "#056C89" },
  { name: "Webflow", icon: IconWebflow, chip: "#146EF522", ink: "#0F55BF" },
  { name: "Next.js", icon: IconNext, chip: "#00000011", ink: "#000" },
  { name: "Supabase", icon: IconSupabase, chip: "#3CC88B33", ink: "#167350" },
  { name: "Figma", icon: IconFigma, chip: "#EB4C1C33", ink: "#000" },
  { name: "Framer", icon: IconFramer, chip: "#00000011", ink: "#000" },
];

/** Skill chips in the sheet borrow the matching tool's tint where there is one. */
export const chipFor = (skill) => STACK.find((tool) => tool.name === skill);
