"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import IconFigma from "@/assets/images/icon-figma.svg";
import IconFramer from "@/assets/images/icon-framer.svg";
import IconJs from "@/assets/images/icon-js.svg";
import IconNext from "@/assets/images/icon-next.svg";
import IconReact from "@/assets/images/icon-react.svg";
import IconSupabase from "@/assets/images/icon-supabase.svg";
import IconWebflow from "@/assets/images/icon-webflow.svg";
import IconWp from "@/assets/images/icon-wp.svg";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import { HIRE_URL, channels, external, intro, pickReviews, projects } from "../_shared/content";

const pad = (n) => String(n).padStart(2, "0");

/** Bottom layer first: the order the stack is built in. */
const STEPS = [
  {
    title: "Data",
    text: "Where your pages, products and orders live. WordPress and WooCommerce for most sites, Supabase when it’s an app.",
    tools: "WordPress · WooCommerce · Supabase",
  },
  {
    title: "Logic",
    text: "The parts that calculate, filter, check out or talk to an API. AI goes in here too, when it earns its keep.",
    tools: "JavaScript · React · Next.js",
  },
  {
    title: "Structure",
    text: "Semantic HTML on a grid that holds up on every screen, from a 4K monitor to a phone with a cracked corner.",
    tools: "HTML · CSS Grid · Accessibility",
  },
  {
    title: "Style",
    text: "Your brand as a system: type, colour, spacing, motion. Drawn in Figma first, so the build has no surprises.",
    tools: "Figma · CSS · GSAP",
  },
  {
    title: "Content",
    text: "Your words and pictures on top, editable without calling me. This one is Funky Ramen, a WordPress site for an anime café.",
    tools: "funky-ramen.de · 2026",
  },
];

/** Tower of real tool icons: [x, y, z] in cube units, in drop order; WordPress crowns it. */
const CUBES = [
  { name: "Framer", Icon: IconFramer, color: "#111111", at: [0, 0, 0] },
  { name: "Figma", Icon: IconFigma, color: "#d3401a", at: [1, 0, 0] },
  { name: "JavaScript", Icon: IconJs, color: "#c9a800", at: [0, 1, 0] },
  { name: "Next.js", Icon: IconNext, color: "#111111", at: [1, 1, 0] },
  { name: "Webflow", Icon: IconWebflow, color: "#0F55BF", at: [0, 0, 1] },
  { name: "Supabase", Icon: IconSupabase, color: "#167350", at: [1, 0, 1] },
  { name: "React", Icon: IconReact, color: "#056C89", at: [0, 1, 1] },
  { name: "WordPress", Icon: IconWp, color: "#1E6A8C", at: [0, 0, 2] },
];

const BOM = [
  ["WordPress", "Business sites, blogs, editable pages"],
  ["WooCommerce", "Online stores and checkouts"],
  ["Next.js + React", "Web apps and fast front ends"],
  ["Supabase", "Databases, sign-in, storage"],
  ["JavaScript + GSAP", "Interaction and motion"],
  ["Figma", "Layouts before code"],
  ["Webflow + Framer", "Sites you edit visually"],
];

const tickets = pickReviews("ux-and-business-oriented", "repeat-client", "frontend-requirements");

function Window({ url = "funky-ramen.de", children, className = "" }) {
  return (
    <div className={`bp-window ${className}`}>
      <div className="bp-window-bar">
        <i /><i /><i />
        <span>{url}</span>
      </div>
      <div className="bp-window-body">{children}</div>
    </div>
  );
}

function Layers() {
  return (
    <>
      <div className="bp-layer" style={{ "--z": "0px" }}>
        <Window className="bp-w-data" url="db · schema">
          <svg viewBox="0 0 520 300" className="bp-schema" aria-hidden="true">
            <path d="M178 70 H250 V150 H300 M178 210 H250 V150" />
            <g transform="translate(24 24)">
              <rect width="154" height="96" rx="6" />
              <text x="12" y="22" className="t">pages</text>
              <text x="12" y="46">id · uuid</text><text x="12" y="64">title · text</text><text x="12" y="82">body · blocks</text>
            </g>
            <g transform="translate(24 164)">
              <rect width="154" height="96" rx="6" />
              <text x="12" y="22" className="t">products</text>
              <text x="12" y="46">id · uuid</text><text x="12" y="64">price · numeric</text><text x="12" y="82">stock · int</text>
            </g>
            <g transform="translate(300 98)">
              <rect width="190" height="104" rx="6" />
              <text x="12" y="22" className="t">orders</text>
              <text x="12" y="46">id · uuid</text><text x="12" y="64">product_id → products</text><text x="12" y="82">total · numeric</text>
            </g>
          </svg>
        </Window>
        <p className="bp-tag"><b>01</b> Data</p>
      </div>

      <div className="bp-layer" style={{ "--z": "var(--g1)" }}>
        <Window className="bp-w-logic" url="src/menu.js">
          <pre aria-hidden="true">
            <code>
              <span className="k">const</span> menu = <span className="k">await</span> <span className="f">getMenu</span>();{"\n"}
              {"\n"}
              <span className="f">gsap</span>.<span className="f">from</span>(<span className="s">&apos;.dish&apos;</span>, {"{"}{"\n"}
              {"  "}y: <span className="n">40</span>, stagger: <span className="n">0.08</span>,{"\n"}
              {"}"});{"\n"}
              {"\n"}
              cart.<span className="f">add</span>(item){"\n"}
              {"  "}.<span className="f">then</span>(updateTotals);{"\n"}
              <span className="c">{"// ship it"}</span>
            </code>
          </pre>
        </Window>
        <p className="bp-tag"><b>02</b> Logic</p>
      </div>

      <div className="bp-layer" style={{ "--z": "calc(var(--g1) + var(--g2))" }}>
        <Window className="bp-w-structure" url="index.html">
          <div className="bp-wire">
            <div className="bp-wire-nav"><span>header</span></div>
            <div className="bp-wire-hero"><span>hero · img</span></div>
            <div className="bp-wire-cols"><div /><div /><div /></div>
            <div className="bp-wire-foot"><span>footer</span></div>
          </div>
        </Window>
        <p className="bp-tag"><b>03</b> Structure</p>
      </div>

      <div className="bp-layer" style={{ "--z": "calc(var(--g1) + var(--g2) + var(--g3))" }}>
        <Window className="bp-w-style" url="tokens.css">
          <div className="bp-spec">
            <div className="bp-spec-type"><span>Aa</span><small>Display 96 / Body 16</small></div>
            <ul className="bp-spec-swatches" aria-hidden="true">
              <li style={{ background: "#1b1311" }} /><li style={{ background: "#c8102e" }} />
              <li style={{ background: "#f1c9e8" }} /><li style={{ background: "#f6efe4" }} />
            </ul>
            <div className="bp-spec-buttons"><span>Reserve</span><span>Menu</span></div>
            <div className="bp-spec-scale"><i /><i /><i /><i /><i /></div>
          </div>
        </Window>
        <p className="bp-tag"><b>04</b> Style</p>
      </div>

      <div className="bp-layer" style={{ "--z": "calc(var(--g1) + var(--g2) + var(--g3) + var(--g4))" }}>
        <Window className="bp-w-content">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/portfolio/funky-ramen-1.jpg" alt="Funky Ramen homepage, the finished site on top of the stack" width="960" height="540" />
        </Window>
        <p className="bp-tag"><b>05</b> Content</p>
      </div>
    </>
  );
}

function Cube({ name, Icon, color, at }) {
  const [x, y, z] = at;
  return (
    <div className="bp-cube" style={{ "--x": x, "--y": y, "--z": z, "--c": color }} data-cube>
      <div className="bp-cube-face bp-cube-top"><Icon className="bp-cube-icon" /></div>
      <div className="bp-cube-face bp-cube-south"><span>{name}</span></div>
      <div className="bp-cube-face bp-cube-east" />
    </div>
  );
}

export default function Blueprint({ fontClassName }) {
  const rootRef = useRef(null);
  const crossRef = useRef(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = rootRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      root.classList.add("bp-rm");
      return undefined;
    }

    const ctx = gsap.context(() => {
      /* ---------- 1. the stack assembles, then turns to face you ---------- */
      const iso = root.querySelector(".bp-iso");
      const windows = gsap.utils.toArray(".bp-layer .bp-window");
      const tags = gsap.utils.toArray(".bp-tag");
      const steps = gsap.utils.toArray(".bp-step");
      const ticks = gsap.utils.toArray(".bp-tick");

      const build = gsap.timeline({
        defaults: { ease: "power2.inOut", duration: 1 },
        scrollTrigger: {
          trigger: ".bp-build",
          start: "top top",
          end: "+=520%",
          pin: ".bp-build-pin",
          scrub: 0.8,
          anticipatePin: 1,
        },
      });

      const focus = (index) => windows.map((w, i) => gsap.to(w, { opacity: i === index ? 1 : i < index ? 0.9 : 0.32, duration: 0.6 }));

      build
        .to(".bp-hero-copy", { autoAlpha: 0, y: -50, duration: 0.6 }, 0.2)
        .to(".bp-scroll", { autoAlpha: 0, duration: 0.3 }, 0.2)
        .fromTo(steps[0], { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 0.6)
        .add(focus(0), 0.6)
        .to(ticks[0], { scaleX: 1, duration: 0.6 }, 0.6);

      for (let k = 1; k < STEPS.length; k++) {
        const at = 0.6 + k * 1.3;
        build
          .to(steps[k - 1], { autoAlpha: 0, y: -50, duration: 0.5 }, at)
          .to(iso, { [`--g${k}`]: "6px", duration: 1, ease: "power3.inOut" }, at)
          .to(tags.slice(0, k), { autoAlpha: 0, duration: 0.4 }, at + 0.2)
          .fromTo(steps[k], { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.6 }, at + 0.4)
          .add(focus(k), at + 0.3)
          .to(ticks[k], { scaleX: 1, duration: 0.6 }, at + 0.4);
      }

      const end = 0.6 + STEPS.length * 1.3;
      build
        .to(windows, { opacity: 1, duration: 0.4 }, end)
        .to(tags, { autoAlpha: 0, duration: 0.4 }, end)
        .to(".bp-build-copy", { autoAlpha: 0, x: -60, duration: 0.8 }, end + 0.2)
        .to(iso, { "--rx": "0deg", "--rz": "0deg", "--s": () => (window.innerWidth < 760 ? 0.66 : 1.55), "--tx": () => (window.innerWidth < 760 ? "0px" : "-22vw"), "--ty": "0px", duration: 1.6, ease: "power3.inOut" }, end + 0.2)
        .fromTo(".bp-reveal", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.6 }, end + 1.3)
        .to({}, { duration: 0.6 });

      /* ---------- 2. conveyor: covers stand up as they pass the centre ---------- */
      const track = root.querySelector(".bp-track");
      const slots = gsap.utils.toArray(".bp-slot");
      const updateSlabs = () => {
        const mid = window.innerWidth / 2;
        slots.forEach((slot) => {
          const rect = slot.getBoundingClientRect();
          const d = (rect.left + rect.width / 2 - mid) / (window.innerWidth * 0.55);
          const a = Math.min(1, Math.abs(d));
          slot.style.setProperty("--lie", `${(Math.pow(a, 1.4) * 74).toFixed(2)}deg`);
          slot.style.setProperty("--turn", `${(gsap.utils.clamp(-1, 1, d) * -14).toFixed(2)}deg`);
          slot.style.setProperty("--on", (1 - Math.min(1, a * 2.2)).toFixed(3));
        });
      };
      // The tween's own onUpdate runs on every frame of the scrub's catch-up,
      // so the cards keep turning after the wheel stops.
      gsap.to(track, {
        x: () => -(track.scrollWidth - window.innerWidth),
        ease: "none",
        onUpdate: updateSlabs,
        scrollTrigger: {
          trigger: ".bp-work",
          start: "top top",
          end: () => `+=${track.scrollWidth - window.innerWidth}`,
          pin: ".bp-work-pin",
          scrub: 0.6,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onRefresh: updateSlabs,
        },
      });
      updateSlabs();

      /* ---------- 3. the tool blocks drop into a tower ---------- */
      const cubes = gsap.utils.toArray("[data-cube]");
      gsap.timeline({
        scrollTrigger: { trigger: ".bp-stack", start: "top 70%", end: "center 55%", scrub: 0.7 },
      }).from(cubes, {
        "--drop": "900px",
        "--spin": () => gsap.utils.random(-120, 120) + "deg",
        ease: "bounce.out",
        duration: 1,
        stagger: 0.18,
      });
      gsap.from(".bp-bom tbody tr", {
        autoAlpha: 0,
        x: -24,
        stagger: 0.06,
        ease: "power2.out",
        scrollTrigger: { trigger: ".bp-bom", start: "top 80%", end: "bottom 70%", scrub: 0.5 },
      });

      /* ---------- 4. QA tickets print, then get stamped ---------- */
      gsap.utils.toArray(".bp-ticket").forEach((ticket, i) => {
        gsap.timeline({
          scrollTrigger: { trigger: ticket, start: "top 92%", end: "top 45%", scrub: 0.6 },
        })
          .from(ticket, { yPercent: 40, rotate: i % 2 ? 6 : -6, autoAlpha: 0, ease: "power3.out", duration: 1 })
          .from(ticket.querySelector(".bp-stamp"), { scale: 2.6, autoAlpha: 0, rotate: -30, ease: "back.out(2.2)", duration: 0.45 }, 0.65);
      });

      /* ---------- 5. the closing drawing draws itself ---------- */
      const paths = gsap.utils.toArray(".bp-draw path");
      paths.forEach((path) => {
        const length = path.getTotalLength();
        path.style.strokeDasharray = `${length}`;
        path.style.strokeDashoffset = `${length}`;
      });
      gsap.to(paths, {
        strokeDashoffset: 0,
        ease: "none",
        stagger: 0.04,
        scrollTrigger: { trigger: ".bp-cta", start: "top 85%", end: "center 60%", scrub: 0.8 },
      });
    }, root);

    // Fonts and images change heights; re-measure once they have settled.
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);

    /* crosshair cursor with a coordinate readout */
    const cross = crossRef.current;
    const readout = cross.querySelector("[data-readout]");
    const onMove = (event) => {
      cross.style.setProperty("--cx", `${event.clientX}px`);
      cross.style.setProperty("--cy", `${event.clientY}px`);
      readout.textContent = `X ${String(Math.round(event.clientX)).padStart(4, "0")}  Y ${String(Math.round(event.clientY + window.scrollY)).padStart(5, "0")}`;
      cross.toggleAttribute("data-link", Boolean(event.target.closest("a, button")));
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      ctx.revert();
      window.removeEventListener("load", refresh);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={rootRef} className={`bp ${fontClassName}`}>
      <div className="bp-paper" aria-hidden="true" />
      <div ref={crossRef} className="bp-cross" aria-hidden="true">
        <i className="bp-cross-x" /><i className="bp-cross-y" />
        <span data-readout>X 0000  Y 00000</span>
      </div>

      <header className="bp-nav">
        <a href="#top" className="bp-logo">
          <span className="bp-logo-mark" aria-hidden="true">AB</span>
          <span>Almaz Bissenbayev<small>Web developer</small></span>
        </a>
        <p className="bp-dwg" aria-hidden="true">DWG 2026-HOME · Sheet 01 of 04</p>
        <nav aria-label="Sections">
          <a href="#process">Process</a>
          <a href="#work">Work</a>
          <a href="#stack">Stack</a>
          <a href="#reviews">Reviews</a>
        </nav>
        <a className="bp-btn bp-btn--sm" href={HIRE_URL} {...external()}>Hire me <ArrowUpRight className="h-[0.65em]" /></a>
      </header>

      <section className="bp-build" id="top">
        <div className="bp-build-pin" id="process">
          <div className="bp-build-copy">
            <div className="bp-hero-copy">
              <p className="bp-eyebrow bp-in" style={{ "--d": "0ms" }}>Spec. 001 · Freelance · Available</p>
              <h1 className="bp-h1">
                <span className="bp-h1-kicker bp-in" style={{ "--d": "80ms" }}>Hi, I’m Almaz, a full-stack web developer.</span>
                <span className="bp-in" style={{ "--d": "180ms" }}>I build websites</span>{" "}
                <span className="bp-in bp-h1-accent" style={{ "--d": "280ms" }}>layer by layer.</span>
              </h1>
              <p className="bp-lead bp-in" style={{ "--d": "420ms" }}>{intro.pitch}</p>
              <dl className="bp-stats bp-in" style={{ "--d": "520ms" }}>
                {intro.stats.map((s) => (
                  <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>
                ))}
              </dl>
              <div className="bp-actions bp-in" style={{ "--d": "620ms" }}>
                <a className="bp-btn" href={HIRE_URL} {...external()}>Work with me <ArrowUpRight className="h-[0.7em]" /></a>
                <a className="bp-btn bp-btn--line" href="#work">See the work</a>
              </div>
            </div>

            {STEPS.map((step, i) => (
              <div className="bp-step" key={step.title}>
                <p className="bp-step-no"><b>{pad(i + 1)}</b> / {pad(STEPS.length)} · Layer</p>
                <h2 className="bp-h2">{step.title}</h2>
                <p className="bp-lead">{step.text}</p>
                <p className="bp-step-tools">{step.tools}</p>
              </div>
            ))}

            <div className="bp-ticks" aria-hidden="true">
              {STEPS.map((step) => <span key={step.title}><i className="bp-tick" /></span>)}
            </div>
          </div>

          <div className="bp-stage">
            <div className="bp-iso">
              <Layers />
            </div>
            <p className="bp-reveal">
              <span>Funky Ramen · WordPress · 2026</span>
              <a href="https://funky-ramen.de" {...external()}>Visit the site <ArrowUpRight className="h-[0.65em]" /></a>
            </p>
          </div>

          <p className="bp-scroll bp-in" style={{ "--d": "900ms" }} aria-hidden="true">Scroll to assemble <i /></p>
        </div>
      </section>

      <section className="bp-work" id="work" aria-labelledby="bp-work-title">
        <div className="bp-work-pin">
          <header className="bp-work-head">
            <p className="bp-eyebrow">Sheet 02 · Portfolio · {pad(projects.length)} builds</p>
            <h2 id="bp-work-title" className="bp-h2">Off the line.</h2>
            <p className="bp-lead">Recent projects, client work first. Each one stands up for inspection as it passes.</p>
          </header>
          <div className="bp-belt" aria-hidden="true" />
          <div className="bp-track">
            {projects.map((project, i) => (
              <article className="bp-slot" key={project.name} aria-labelledby={`bp-p-${i}`}>
                <p className="bp-dim" aria-hidden="true"><i /><span>{project.width} × {project.height}</span><i /></p>
                <a className="bp-slab" href={project.url} {...external(project.isExternal)} aria-labelledby={`bp-p-${i}`}>
                  <span className="bp-slab-face">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={project.image} alt="" loading="lazy" width={project.width} height={project.height} />
                  </span>
                  <span className="bp-slab-edge" aria-hidden="true" />
                </a>
                <div className="bp-slot-spec">
                  <p className="bp-slot-no">PRJ-{pad(i + 1)} · {project.year}</p>
                  <h3 id={`bp-p-${i}`} className="bp-h3">{project.name}</h3>
                  <p className="bp-slot-skills">{project.skills.join(" · ")}</p>
                  <a className="bp-link" href={project.url} {...external(project.isExternal)}>
                    {project.buttonText} <ArrowUpRight className="h-[0.65em]" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bp-stack" id="stack" aria-labelledby="bp-stack-title">
        <div className="bp-wrap bp-stack-grid">
          <div>
            <p className="bp-eyebrow">Sheet 03 · Bill of materials</p>
            <h2 id="bp-stack-title" className="bp-h2">The parts I build with.</h2>
            <table className="bp-bom">
              <thead><tr><th scope="col">No.</th><th scope="col">Component</th><th scope="col">Used for</th></tr></thead>
              <tbody>
                {BOM.map(([name, use], i) => (
                  <tr key={name}><td>{pad(i + 1)}</td><th scope="row">{name}</th><td>{use}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bp-cubes" aria-hidden="true">
            <div className="bp-cubes-iso">
              <div className="bp-cubes-floor" />
              {CUBES.map((cube) => <Cube key={cube.name} {...cube} />)}
            </div>
          </div>
        </div>
      </section>

      <section className="bp-qa" id="reviews" aria-labelledby="bp-qa-title">
        <div className="bp-wrap">
          <p className="bp-eyebrow">Sheet 04 · Quality control · 5.0 on Upwork</p>
          <h2 id="bp-qa-title" className="bp-h2">Inspected by clients.</h2>
          <p className="bp-lead">Reviews from Upwork and Freelancer, word for word.</p>
          <div className="bp-tickets">
            {tickets.map((ticket, i) => (
              <figure className="bp-ticket" key={ticket.id}>
                <div className="bp-ticket-head">
                  <span>QA-{pad(i + 1)}</span>
                  <span>Source: {ticket.source}</span>
                </div>
                <blockquote>“{ticket.quote}”</blockquote>
                <figcaption>
                  <span>Inspected by: client</span>
                  <a href={ticket.url} {...external()}>Read on {ticket.source} <ArrowUpRight className="h-[0.65em]" /></a>
                </figcaption>
                <span className="bp-stamp" aria-hidden="true">Approved</span>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="bp-cta" id="contact" aria-labelledby="bp-cta-title">
        <svg className="bp-draw" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M600 90 L1010 300 L600 510 L190 300 Z" />
          <path d="M600 150 L1010 360 L600 570 L190 360 Z" />
          <path d="M600 210 L1010 420 L600 630 L190 420 Z" />
          <path d="M190 300 V420 M1010 300 V420 M600 510 V630" />
          <path d="M600 90 L560 70 M235 278 L640 70" />
          <path d="M270 300 L600 130 L930 300 M330 300 L600 160 L870 300" />
          <path d="M60 640 H1140 M60 625 V655 M1140 625 V655" />
          <circle cx="600" cy="300" r="34" />
        </svg>
        <div className="bp-wrap">
          <div className="bp-titleblock">
            <div className="bp-tb-main">
              <p className="bp-eyebrow">Next build</p>
              <h2 id="bp-cta-title" className="bp-h2 bp-h2--xl">Let’s draw up your next website.</h2>
              <p className="bp-lead">
                A business website, an online store, or a web app with AI built in. Tell me what you
                need and I’ll suggest a way to build it.
              </p>
              <div className="bp-actions">
                <a className="bp-btn bp-btn--red" href={HIRE_URL} {...external()}>Message me on Telegram <ArrowUpRight className="h-[0.7em]" /></a>
              </div>
            </div>
            <dl className="bp-tb-cells">
              <div><dt>Project</dt><dd>Your next website</dd></div>
              <div><dt>Drawn by</dt><dd>{intro.fullName}</dd></div>
              <div><dt>Stack</dt><dd>WordPress · Next.js · Supabase</dd></div>
              <div><dt>Scale</dt><dd>1 : 1</dd></div>
              <div><dt>Sheet</dt><dd>04 of 04</dd></div>
              <div><dt>Rev.</dt><dd>{new Date().getFullYear()}</dd></div>
            </dl>
          </div>
          <footer className="bp-footer">
            <ul>{channels.map((c) => <li key={c.label}><a href={c.href} {...external()}>{c.label}</a></li>)}</ul>
            <p>© {new Date().getFullYear()} {intro.fullName}</p>
          </footer>
        </div>
      </section>
    </div>
  );
}
