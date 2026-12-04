import Link from "next/link";

export const metadata = {
  title: "Home page concepts",
  description: "Eight redesign concepts for the home page.",
  alternates: { canonical: "/home-concepts" },
};

const ROUNDS = [
  {
    title: "Third round",
    note: "Two so far, both on one screen. A third, Small World, is not built yet.",
    concepts: [
      {
        href: "/home-concepts/impression",
        letter: "G",
        name: "Impression",
        line: "A pin screen. Every section is pressed into thousands of metal pins, project covers show in coloured pins, and the cursor pushes them like a hand.",
        tech: "three.js · instanced pins",
        fit: "One screen",
        swatch: "radial-gradient(circle at 50% 50%, #b9bcc2 0 1.6px, transparent 2px) 0 0 / 7px 7px, #e8e6e1",
        ink: "#151515",
      },
      {
        href: "/home-concepts/drone-show",
        letter: "I",
        name: "Drone Show",
        line: "A night sky and two thousand light drones. They take off and fly a figure for every section, and scatter around the cursor.",
        tech: "three.js · spring swarm",
        fit: "One screen",
        swatch: "radial-gradient(circle at 50% 50%, #f2f4ff 0 1.2px, transparent 1.8px) 0 0 / 9px 9px, linear-gradient(#03040c, #1b2350)",
        ink: "#f2f4ff",
      },
    ],
  },
  {
    title: "Second round",
    note: "Three more, each built around one idea. Two of them fit on one screen and never scroll.",
    concepts: [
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
      {
        href: "/home-concepts/departures",
        letter: "E",
        name: "Departures",
        line: "The whole site on one split-flap board. Every screen flips in, and project covers are cut across the flaps.",
        tech: "three.js · instanced flaps",
        fit: "One screen",
        swatch: "linear-gradient(#141414, #141414) 50% 30% / 80% 44% no-repeat, #f0b90f",
        ink: "#141414",
      },
      {
        href: "/home-concepts/pop-up",
        letter: "F",
        name: "Pop-Up",
        line: "A paper pop-up book. Turn or drag a page and the folds are solved like real paper, down to a paper plane at the end.",
        tech: "three.js · fold solver",
        fit: "One screen",
        swatch: "radial-gradient(circle at 70% 35%, #3f60ea 0%, #2743c4 60%, #1d349f 100%)",
        ink: "#f6efe1",
      },
    ],
  },
  {
    title: "First round",
    note: "Scroll-driven. Scroll slowly.",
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
        href: "/home-concepts/blueprint",
        letter: "B",
        name: "Blueprint",
        line: "A technical drawing that builds itself. Layers fall into a site, cubes stack, tickets get stamped.",
        tech: "CSS 3D · GSAP ScrollTrigger",
        fit: "Scroll",
        swatch:
          "repeating-linear-gradient(0deg, rgba(29,78,216,.16) 0 1px, transparent 1px 24px), repeating-linear-gradient(90deg, rgba(29,78,216,.16) 0 1px, transparent 1px 24px), #eee9df",
        ink: "#1d3a8a",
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
    ],
  },
];

export default function ConceptsIndex() {
  return (
    <div className="min-h-dvh bg-[#f4f2ee] px-5 py-14 text-[#16140f] sm:px-10 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm text-[#16140f]/55">helloalmaz.com · not indexed</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">Home page concepts</h1>
        <p className="mt-4 max-w-xl text-lg text-[#16140f]/70">
          Eight directions for the home page. Same content, eight different worlds.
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
                    <div className="relative flex aspect-[4/3] items-end p-6" style={{ background: c.swatch, color: c.ink }}>
                      <span className="absolute top-5 left-6 text-sm font-medium opacity-70">Concept {c.letter}</span>
                      <span className="text-4xl font-semibold tracking-tight transition-transform duration-500 group-hover:translate-x-1">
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
