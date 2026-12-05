import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "Home page concepts",
  description: "Home page redesign concepts.",
  alternates: { canonical: "/home-concepts" },
};

const ROUNDS = [
  {
    title: "Fifth round",
    note: "Phone first, in the live colours, with ordinary scrolling and navigation.",
    concepts: [
      {
        href: "/home-concepts/chat",
        letter: "M",
        name: "Chat",
        line: "The home page as a conversation. Your questions are the sections, answers type in as you scroll, and it ends in the real Telegram chat.",
        tech: "GSAP · sticky quick replies",
        fit: "Phone first",
        swatch: "#fffaf5",
        art: "chat",
        ink: "#0a0a0a",
      },
      {
        href: "/home-concepts/bento",
        letter: "N",
        name: "Bento",
        line: "Everything at a glance in one tidy grid of tiles. Tap a project and its screens slide up in a sheet you can swipe away.",
        tech: "GSAP Flip · bottom sheet",
        fit: "Phone first",
        swatch: "#fffaf5",
        art: "bento",
        ink: "#0a0a0a",
      },
      {
        href: "/home-concepts/brief",
        letter: "O",
        name: "Brief",
        line: "The page asks what you are building: a business website, an online store or a web app. Then it rearranges its work, tools and pitch around your answer.",
        tech: "GSAP Flip · shareable filter",
        fit: "Phone first",
        swatch: "#fffaf5",
        art: "brief",
        ink: "#0a0a0a",
      },
    ],
  },
  {
    title: "Fourth round",
    note: "The live home page, same look and same words, with the motion turned up.",
    concepts: [
      {
        href: "/home-concepts/showreel",
        letter: "J",
        name: "Showreel",
        line: "Directed like a film. The first recording grows to full screen and becomes a reel of every project, quotes are read one at a time, and the contact card takes the whole screen.",
        tech: "GSAP ScrollTrigger · SplitText",
        fit: "Scroll",
        swatch: "linear-gradient(90deg, #fffaf5 0 38%, rgba(255,250,245,.22) 38%) 24px 76px / calc(100% - 48px) 2px no-repeat, radial-gradient(120% 90% at 72% 18%, #2b2b2b 0%, #0a0a0a 62%)",
        ink: "#fffaf5",
      },
      {
        href: "/home-concepts/typeset",
        letter: "K",
        name: "Typeset",
        line: "Led by type and the cursor. Lines set edge to edge, projects as an index you scan in seconds, and a preview that follows your hand.",
        tech: "GSAP · SplitText · quickTo",
        fit: "Scroll",
        swatch: "#fffaf5",
        art: "index",
        ink: "#0a0a0a",
      },
      {
        href: "/home-concepts/deck",
        letter: "L",
        name: "Deck",
        line: "Made tactile. The projects start as a hand of cards in the hero and are dealt onto the table as the portfolio grid, and the quotes land on a pile.",
        tech: "GSAP ScrollTrigger · Flip",
        fit: "Scroll",
        swatch: "linear-gradient(165deg, #fffaf5 30%, #ffeedd 100%)",
        art: "hand",
        ink: "#0a0a0a",
      },
    ],
  },
  {
    title: "Earlier rounds",
    note: "The 3D directions that made the cut. Scroll slowly.",
    concepts: [
      {
        href: "/home-concepts/deep-field",
        letter: "A",
        name: "Deep Field",
        line: "A dark WebGL flight. A chrome blob, then a tunnel of project screens, then a portal at the end.",
        tech: "three.js · custom shaders",
        fit: "Scroll",
        swatch: "radial-gradient(circle at 30% 30%, #c9d6ff 0%, #6d5cff 18%, #0b0d1a 55%, #04050b 100%)",
        ink: "#e9ecff",
      },
      {
        href: "/home-concepts/studio",
        letter: "C",
        name: "Studio",
        line: "A clay 3D desk you walk around: the monitor, the shelf, the wall. It turns to night at the end.",
        tech: "three.js · soft shadows",
        fit: "Scroll",
        swatch: "linear-gradient(160deg, #ffe3cf 0%, #f8c9ab 45%, #f2a07f 100%)",
        ink: "#3a1d12",
      },
      {
        href: "/home-concepts/brilliant",
        letter: "D",
        name: "Brilliant",
        line: "Almaz means diamond. A cut stone is the logo and the project picker: turn it and it takes each project’s colour.",
        tech: "three.js · refraction shader",
        fit: "Normal page",
        swatch: "linear-gradient(135deg, #f4f3ef 0%, #f4f3ef 52%, #ffd6e0 66%, #cfe6ff 80%, #d9ffe0 100%)",
        ink: "#17161a",
      },
    ],
  },
];

const HAND = [
  "/images/portfolio/polyglossa-cover.jpg",
  "/images/portfolio/silverskin-cover.jpg",
  "/images/portfolio/factory-sl-cover.jpg",
  "/images/portfolio/prince-food-cover.jpg",
  "/images/portfolio/funky-ramen-1.jpg",
];

const INDEX_ROWS = ["Funky Ramen", "Prince Food", "Factory SL"];

/** Small drawings for the swatches that a CSS background cannot carry. */
function SwatchArt({ kind }) {
  if (kind === "hand") {
    return (
      <div className="absolute inset-0" aria-hidden="true">
        {HAND.map((src, i) => (
          <div
            key={src}
            className="absolute top-[17%] right-[24%] aspect-[4/3] w-[40%] overflow-hidden rounded-lg shadow-[0_1px_2px_rgba(0,0,0,.12),0_10px_24px_-12px_rgba(0,0,0,.45)] transition-transform duration-500 group-hover:rotate-[var(--r2)]"
            style={{
              transformOrigin: "50% 240%",
              transform: `rotate(${(i - 2) * 6}deg)`,
              "--r2": `${(i - 2) * 8}deg`,
            }}
          >
            <Image src={src} alt="" fill sizes="200px" className="object-cover" />
          </div>
        ))}
      </div>
    );
  }
  if (kind === "chat") {
    return (
      <div className="absolute inset-x-6 top-14 flex flex-col gap-2 text-[13px] leading-snug" aria-hidden="true">
        <span className="max-w-[62%] self-end rounded-2xl rounded-br-md bg-[#0a0a0a] px-3.5 py-2 text-white transition-transform duration-500 group-hover:-translate-y-0.5">
          Show me your work
        </span>
        <span className="max-w-[70%] rounded-2xl rounded-bl-md bg-white px-3.5 py-2 text-[#0a0a0a] shadow-[0_1px_2px_rgba(0,0,0,.08)]">
          Here are a few recent ones
        </span>
        <span className="hidden w-fit gap-1 rounded-2xl rounded-bl-md bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,.08)] sm:flex">
          {[0, 1, 2].map((dot) => (
            <i key={dot} className="h-1.5 w-1.5 rounded-full bg-black/35" />
          ))}
        </span>
      </div>
    );
  }
  if (kind === "bento") {
    return (
      <div className="absolute inset-x-6 top-12 grid h-[46%] grid-cols-4 grid-rows-2 gap-2" aria-hidden="true">
        <i className="col-span-2 row-span-2 rounded-xl bg-white shadow-[0_1px_2px_rgba(0,0,0,.08)]" />
        <i className="rounded-xl bg-[#5ED3F333]" />
        <i className="rounded-xl bg-[#0a0a0a] transition-transform duration-500 group-hover:-translate-y-0.5" />
        <i className="col-span-2 rounded-xl bg-[linear-gradient(110deg,#ffb574,#ff9fb6_40%,#b9a0ff_70%,#9bf2d7)] opacity-80" />
      </div>
    );
  }
  if (kind === "brief") {
    return (
      <div className="absolute inset-x-6 top-14 flex flex-wrap gap-2 text-[13px] font-medium" aria-hidden="true">
        <span className="rounded-full border border-black/12 bg-white px-3.5 py-2 text-[#0a0a0a]">A business website</span>
        <span className="rounded-full bg-[#0a0a0a] px-3.5 py-2 text-white transition-transform duration-500 group-hover:-translate-y-0.5">An online store</span>
        <span className="rounded-full border border-black/12 bg-white px-3.5 py-2 text-[#0a0a0a]">A web app with AI</span>
      </div>
    );
  }
  if (kind === "index") {
    return (
      <ol className="absolute inset-x-6 top-16 text-[#0a0a0a]" aria-hidden="true">
        {INDEX_ROWS.map((name, i) => (
          <li
            key={name}
            className="flex items-baseline gap-3 border-b border-black/10 py-1.5 text-[19px] font-extrabold tracking-[-0.04em] first:border-t group-hover:[&:not(:nth-child(2))]:opacity-25 transition-opacity duration-300"
          >
            <span className="font-mono text-[10px] font-normal tracking-normal text-black/40">0{i + 1}</span>
            {name}
          </li>
        ))}
      </ol>
    );
  }
  return null;
}

export default function ConceptsIndex() {
  return (
    <div className="min-h-dvh bg-[#f4f2ee] px-5 py-14 text-[#16140f] sm:px-10 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm text-[#16140f]/55">helloalmaz.com · not indexed</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">Home page concepts</h1>
        <p className="mt-4 max-w-xl text-lg text-[#16140f]/70">
          Directions for the home page. Same content throughout; the newest rounds stay close to the live page.
        </p>

        {ROUNDS.map((round) => (
          <section key={round.title} className="mt-14">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h2 className="text-2xl font-semibold tracking-tight">{round.title}</h2>
              <p className="text-[15px] text-[#16140f]/60">{round.note}</p>
            </div>
            <ul className="mt-6 grid gap-5 md:grid-cols-3">
              {round.concepts.map((c) => (
                <li key={c.href}>
                  <Link
                    href={c.href}
                    className="group block h-full overflow-hidden rounded-3xl bg-white shadow-[0_1px_0_rgba(0,0,0,.04),0_12px_40px_-20px_rgba(0,0,0,.25)] transition-transform duration-300 hover:-translate-y-0.5"
                  >
                    <div className="relative flex aspect-[4/3] items-end overflow-hidden p-6" style={{ background: c.swatch, color: c.ink }}>
                      {c.art && <SwatchArt kind={c.art} />}
                      <span className="absolute top-5 left-6 text-sm font-medium opacity-70">Concept {c.letter}</span>
                      <span className="relative text-4xl font-semibold tracking-tight transition-transform duration-500 group-hover:translate-x-1">
                        {c.name}
                      </span>
                    </div>
                    <div className="p-6">
                      <p className="text-[15px] leading-relaxed text-[#16140f]/75">{c.line}</p>
                      <p className="mt-4 font-mono text-xs text-[#16140f]/45">
                        {c.tech} · {c.fit.toLowerCase()}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
