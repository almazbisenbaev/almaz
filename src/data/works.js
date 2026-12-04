/**
 * Client projects for the portfolio and service pages.
 *
 * Shape of an entry:
 *   name        Project name shown as the heading.
 *   title       Domain shown in the portfolio list; also the React key.
 *   url         Where the CTA points: an external site, or an internal case
 *               study such as `/silverskin`.
 *   buttonText  CTA label, which differs for case studies vs. live sites.
 *   year        Delivery year.
 *   description One line under the heading.
 *   category    Disciplines involved.
 *   client      Agency the work was delivered through; absent for direct
 *               clients, and the attribution line is then omitted.
 *   clientUrl   The agency's site.
 *   own         True for my own products rather than client work. No credit
 *               line is shown; the entry sorts after client work on the home
 *               page and is left out of the WordPress landing page.
 *   skills      Tags listed beside the description.
 *   homepage    Include in the curated set on the home and WordPress pages.
 *   spotlight   A single cover image, color, label, and short line for Spotlight.
 *               `hoverPreview: false` keeps the home page cover still on hover
 *               instead of swapping to the first gallery item.
 *   media       Screenshots and screen recordings for the gallery. `width`
 *               and `height` are the file's real pixel dimensions — they size
 *               the slide and reserve its box, so they must stay accurate.
 *               `type: "video"` marks a clip; a `poster` still frame is
 *               optional but makes a clip appear instantly while it streams.
 */
export const works = [
  {
    name: "Funky Ramen",
    title: "funky-ramen.de",
    url: "https://funky-ramen.de",
    buttonText: "Visit Website",
    year: "2026",
    description: "A WordPress website for an anime café.",
    category: "Development",
    client: "Mindlind",
    clientUrl: "//mindlind.de",
    skills: ["JavaScript", "GSAP", "WordPress"],
    homepage: true,
    spotlight: { image: '/images/portfolio/funky-ramen-1.jpg', width: 3840, height: 2160, tone: '#e5c6f0', label: 'Hospitality', note: 'A little anime. A lot of character.' },
    media: [
      { src: "/images/portfolio/funky-ramen-1.jpg", width: 960, height: 540, alt: "Funky Ramen homepage hero with the restaurant's anime-styled artwork" },
      { src: "/images/portfolio/funky-ramen-2.jpg", width: 960, height: 540, alt: "Funky Ramen menu section listing dishes with prices" },
      { src: "/images/portfolio/funky-ramen-3.jpg", width: 960, height: 540, alt: "Funky Ramen about section describing the café" },
      { src: "/images/portfolio/funky-ramen-4.jpg", width: 258, height: 540, alt: "Funky Ramen website shown on a mobile screen" },
    ],
  },
  {
    name: "Polyglossa",
    title: "polyglossa-beta.vercel.app",
    url: "/polyglossa",
    buttonText: "View Details",
    year: "2026",
    description: "A language practice app where learners chat with AI personas. Web and Android apps on one Next.js and Supabase backend.",
    category: "Product design, Full-stack development",
    own: true,
    skills: ["Next.js", "Supabase", "AI"],
    homepage: true,
    spotlight: { hoverPreview: false, image: '/images/portfolio/polyglossa-cover.jpg', width: 1440, height: 810, tone: '#dfe3fb', label: 'AI product', note: 'Language practice with AI friends.' },
    media: [
      { src: "/images/portfolio/polyglossa-cover.jpg", width: 1440, height: 810, alt: "Polyglossa homepage with a live demo chat with an AI friend" },
      { src: "/images/portfolio/polyglossa-features.jpg", width: 1440, height: 680, alt: "Polyglossa feature cards for choosing a topic, setting a level from A1 to C2, and finding friends" },
    ],
  },
  {
    name: "Prince Food",
    title: "prince-food.de",
    url: "https://prince-food.de",
    buttonText: "Visit Website",
    year: "2025",
    description: "B2B website that sells frozen fruits and vegetables. WordPress.",
    category: "Development",
    client: "Mindlind",
    clientUrl: "//mindlind.de",
    skills: ["JavaScript", "GSAP", "WordPress"],
    homepage: true,
    spotlight: { image: '/images/portfolio/prince-food-cover.jpg', width: 1440, height: 800, tone: '#cad9b5', label: 'Food & beverage', note: 'Fresh thinking for frozen food.' },
    media: [
      { src: "/portfolio/prince-food-1.mp4", width: 2880, height: 1600, type: "video", alt: "Screen recording of the Prince Food B2B site scrolling through its frozen fruit and vegetable catalogue" },
    ],
  },
  {
    name: "Factory SL",
    title: "factorysl.de",
    url: "https://factorysl.de/",
    buttonText: "Visit Website",
    year: "2025",
    description: "An automotive workshop specializing in high-end vehicle detailing, maintenance, and performance tuning",
    category: "Frontend, Backend Development",
    client: "Mindlind",
    clientUrl: "//mindlind.de",
    skills: ["WordPress", "Frontend"],
    homepage: true,
    spotlight: { hoverPreview: false, image: '/images/portfolio/factory-sl-cover.jpg', width: 1440, height: 816, tone: '#cbd2da', label: 'Automotive', note: 'Precision, down to the last detail.' },
    media: [
      { src: "/portfolio/factorysl-1.mp4", width: 2880, height: 1632, type: "video", alt: "Screen recording of the Factory SL site showing its vehicle detailing and tuning services" },
    ],
  },
  {
    name: "Planets and Stars",
    title: "planets-and-stars.vercel.app",
    url: "https://planets-and-stars.vercel.app/",
    buttonText: "Visit Website",
    year: "2026",
    description: "Compare the sizes of planets, moons, stars, and black holes in interactive 3D.",
    category: "Design, Frontend Development",
    own: true,
    skills: ["Next.js", "Three.js"],
    homepage: true,
    spotlight: { image: '/images/portfolio/planets-and-stars-cover.jpg', width: 1440, height: 810, tone: '#1b1f1c', label: 'Interactive 3D', note: 'The solar system, to scale.' },
    media: [
      { src: "/images/portfolio/planets-and-stars-cover.jpg", width: 1440, height: 810, alt: "Planets and Stars comparing Earth, Jupiter and Saturn side by side in 3D" },
    ],
  },
  {
    name: "Glowy Icons",
    title: "figma.com",
    url: "https://www.figma.com/community/file/1452663046127877131/glowy-icons-v1-2",
    buttonText: "View on Figma",
    year: "2025",
    description: "Bright vector icons with soft, glowing shadows. Free on Figma Community.",
    category: "Icon design",
    own: true,
    skills: ["Figma", "Icon design"],
    homepage: true,
    spotlight: { image: '/images/project-glowy.jpg', width: 800, height: 600, tone: '#ffffff', label: 'Design resource', note: 'Icons with a little glow.' },
    media: [
      { src: "/images/project-glowy.jpg", width: 800, height: 600, alt: "Glowy vector icons, including a heart, star, bell and chat bubble, each with a soft colored shadow" },
    ],
  },
  {
    name: "M Javed Aslam",
    title: "mjavedaslam.com",
    url: "https://mjavedaslam.com",
    buttonText: "Visit Website",
    year: "2025",
    description: "A personal website for a freelance digital marketer and copywriter",
    category: "UX Design, Frontend, Backend Development",
    skills: ["UX Design", "WordPress", "Frontend", "Backend"],
  },
  {
    name: "Silverskin Coffee",
    title: "silverskincoffee.ie",
    url: "/silverskin",
    buttonText: "View Details",
    year: "2024",
    description: "E-Commerce website that sells coffee beans. WordPress, Woocommerce.",
    category: "Development",
    skills: ["WordPress", "WooCommerce"],
    homepage: true,
    spotlight: { image: '/images/portfolio/silverskin-cover.jpg', width: 1440, height: 810, tone: '#ddd9ce', label: 'E-commerce', note: 'Dublin-born. Beautifully brewed.' },
    media: [
      { src: "/videos/silverskin-home.webm", width: 1920, height: 1080, type: "video", alt: "Screen recording of the Silverskin Coffee homepage and its coffee bean shop" },
      { src: "/videos/silverskin-hamburger.webm", width: 3420, height: 1942, type: "video", alt: "Screen recording of the Silverskin Coffee full-screen navigation menu opening" },
    ],
  },
  {
    name: "Muafaktur",
    title: "muafaktur.de",
    url: "//muafaktur.de",
    buttonText: "Visit Website",
    year: "2023",
    description: "WooCommerce website for a company offering beauty products and training courses",
    category: "UX Design, Development",
    client: "Mindlind",
    clientUrl: "//mindlind.de",
    skills: ["WooCommerce", "UX Design"],
    homepage: true,
    spotlight: { hoverPreview: false, image: '/portfolio/mua-1.jpg', width: 1560, height: 800, tone: '#e7c8c0', label: 'Beauty & education', note: 'A considered space for beauty.' },
    media: [
      { src: "/portfolio/mua-1.jpg", width: 1560, height: 800, alt: "Muafaktur storefront homepage with its beauty product range" },
      { src: "/portfolio/mua-1-1.jpg", width: 828, height: 1792, alt: "Muafaktur homepage shown on a mobile screen" },
      { src: "/portfolio/mua-2.jpg", width: 1560, height: 1099, alt: "Muafaktur WooCommerce product listing page" },
      { src: "/portfolio/mua-3.jpg", width: 828, height: 1792, alt: "Muafaktur training course page shown on a mobile screen" },
    ],
  },
  {
    name: "Monitask",
    title: "monitask.com",
    url: "//monitask.com",
    buttonText: "Visit Website",
    year: "2021",
    description: "Multilingual WordPress website with hundreds of pages all generated and updated automatically",
    category: "Development",
    skills: ["WordPress", "Automation"],
    homepage: true,
    spotlight: { image: '/portfolio/monitask.jpg', width: 1560, height: 781, tone: '#cddbea', label: 'Software', note: 'One system. Hundreds of pages.' },
    media: [
      { src: "/portfolio/monitask.jpg", width: 1560, height: 781, alt: "Monitask marketing site homepage, one of its hundreds of auto-generated multilingual pages" },
    ],
  },
];

/** The curated subset shown on the home page and the WordPress landing page. */
export const homepageWorks = works.filter((work) => work.homepage);

/** Client WordPress work only, for the WordPress landing page. */
export const wordpressWorks = homepageWorks.filter((work) => !work.own);

/** Home page covers: client work first, then my own products. */
const clientFirst = [
  ...homepageWorks.filter((work) => !work.own),
  ...homepageWorks.filter((work) => work.own),
];

export const portfolioProjects = clientFirst.filter((work) => work.spotlight).map((work) => ({
  name: work.name,
  url: work.url,
  buttonText: work.buttonText,
  year: work.year,
  client: work.client,
  clientUrl: work.clientUrl,
  own: work.own,
  skills: work.skills,
  media: work.media,
  image: work.spotlight.image,
  hoverPreview: work.spotlight.hoverPreview,
  width: work.spotlight.width,
  height: work.spotlight.height,
}));

/** Look up a project by `name`, which is how localized pages reference them. */
export const findWork = (name) => works.find((work) => work.name === name);
