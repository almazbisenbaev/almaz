"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ArrowRight, Forward, Pause, Play } from "lucide-react";

import ArrowUpRight from "@/components/icons/arrow-up-right";
import IconFigma from "@/assets/images/icon-figma.svg";
import IconFramer from "@/assets/images/icon-framer.svg";
import IconJs from "@/assets/images/icon-js.svg";
import IconNext from "@/assets/images/icon-next.svg";
import IconReact from "@/assets/images/icon-react.svg";
import IconSupabase from "@/assets/images/icon-supabase.svg";
import IconWebflow from "@/assets/images/icon-webflow.svg";
import IconWp from "@/assets/images/icon-wp.svg";
import { external } from "../_shared/content";
import { FOLD_QUOTE, SHORT_QUOTE } from "./data";

const noop = () => () => {};

/** False on the server and during hydration, true once the page is live. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

/** The live marquee's chips: same colours, same contrast-checked text. */
const TECHNOLOGIES = [
  { name: "WordPress", icon: IconWp, chipColor: "#0671BE22", textColor: "#1E6A8C" },
  { name: "JavaScript", icon: IconJs, chipColor: "#EFD81C33", textColor: "#000" },
  { name: "React", icon: IconReact, chipColor: "#5ED3F333", textColor: "#056C89" },
  { name: "Webflow", icon: IconWebflow, chipColor: "#146EF522", textColor: "#0F55BF" },
  { name: "Next.js", icon: IconNext, chipColor: "#00000011", textColor: "#000" },
  { name: "Supabase", icon: IconSupabase, chipColor: "#3CC88B33", textColor: "#167350" },
  { name: "Figma", icon: IconFigma, chipColor: "#EB4C1C33", textColor: "#000" },
  { name: "Framer", icon: IconFramer, chipColor: "#00000011", textColor: "#000" },
];

/* ------------------------------------------------------------ structure */

/**
 * One turn from Almaz: his avatar rides along the bottom of the turn, and a
 * typing indicator stands in for the first message until it arrives.
 */
export function Group({ children, className = "" }) {
  return (
    <div className={`ch-group ${className}`.trim()}>
      <div className="ch-group-side" aria-hidden="true">
        <span className="ch-group-avatar ch-pending">
          <Image src="/me.jpg" width={64} height={64} sizes="32px" alt="" />
        </span>
      </div>
      <div className="ch-group-body">{children}</div>
      <div className="ch-typing" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

/** The visitor's question: a black bubble on the right, and the section's heading. */
export function Prompt({ id, children }) {
  return (
    <div className="ch-out">
      <h2 id={id} className="ch-prompt ch-pending">
        {children}
      </h2>
    </div>
  );
}

export function Bubble({ children, className = "" }) {
  return <div className={`ch-msg ch-bubble ch-pending ${className}`.trim()}>{children}</div>;
}

/** Floating year marker, like the date in a chat; sticks while its projects pass. */
export function YearPill({ year }) {
  return (
    <p className="ch-day">
      <span className="ch-day-pill ch-pending">{year}</span>
    </p>
  );
}

/* --------------------------------------------------------------- about */

export function StatsMessage({ stats }) {
  return (
    <ul className="ch-msg ch-tiles ch-pending" aria-label="In numbers">
      {stats.map((stat) => (
        <li key={stat.value} className="ch-tile">
          <strong>{stat.value}</strong>
          <span>{stat.label}</span>
        </li>
      ))}
    </ul>
  );
}

export function ToolsMessage() {
  return (
    <div className="ch-msg ch-bubble ch-tools ch-pending">
      <ul className="ch-chips" aria-label="Tools">
        {TECHNOLOGIES.map(({ name, icon: Icon, chipColor, textColor }) => (
          <li key={name} className="ch-chip" style={{ backgroundColor: chipColor, color: textColor }}>
            <Icon className="ch-chip-icon" aria-hidden="true" />
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- work */

const CARD_SIZES = "(max-width: 639px) 86vw, 600px";
const THUMB_SIZES = "(max-width: 639px) 30vw, 200px";

/** Recordings that may run at once; the oldest stops when a third starts. */
const MAX_PLAYING = 2;
const playing = new Set();

function claim(video) {
  playing.delete(video);
  playing.add(video);
  while (playing.size > MAX_PLAYING) {
    const oldest = playing.values().next().value;
    playing.delete(oldest);
    oldest.pause();
  }
}

/**
 * A recording sent as a video message. It downloads nothing until it is
 * mostly on screen, plays muted while it stays there, and can be paused.
 * Reduced motion and data saver leave it still until it is asked to play.
 */
function VideoMedia({ project }) {
  const videoRef = useRef(null);
  const heldRef = useRef(false);
  const [state, setState] = useState("idle");
  const isPlaying = state === "playing";

  useEffect(() => {
    const video = videoRef.current;
    const still =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData === true;
    let ratio = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        ratio = entry.intersectionRatio;
        if (ratio >= 0.6 && !still && !heldRef.current) {
          video.play().catch(() => {});
        } else if (ratio < 0.2 && !video.paused) {
          video.pause();
        }
      },
      { threshold: [0, 0.2, 0.6] },
    );
    observer.observe(video);

    // Phones pause media in background tabs; pick up again on return.
    const resume = () => {
      if (!document.hidden && ratio >= 0.6 && !still && !heldRef.current) video.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", resume);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", resume);
      playing.delete(video);
      video.pause();
    };
  }, []);

  const toggle = () => {
    const video = videoRef.current;
    if (video.paused) {
      heldRef.current = false;
      video.play().catch(() => {});
    } else {
      heldRef.current = true;
      video.pause();
    }
  };

  // The button sits beside the media box, not inside it: the box isolates
  // its stacking, which would put the button under the card's link.
  return (
    <div className="ch-card-frame">
      <div className="ch-card-media" style={{ backgroundColor: project.tone }}>
        <div className="ch-video" data-ready={state !== "idle" || undefined}>
          <Image
            src={project.image}
            width={project.width}
            height={project.height}
            sizes={CARD_SIZES}
            alt=""
            className="ch-media-img"
          />
          <video
            ref={videoRef}
            src={project.video.src}
            aria-label={project.video.alt}
            muted
            loop
            playsInline
            preload="none"
            onPlay={(event) => claim(event.currentTarget)}
            onPlaying={() => setState("playing")}
            onPause={(event) => {
              playing.delete(event.currentTarget);
              setState((current) => (current === "idle" ? current : "paused"));
            }}
          />
        </div>
      </div>
      <button
        type="button"
        className="ch-video-toggle"
        aria-label={isPlaying ? `Pause the ${project.name} recording` : `Play the ${project.name} recording`}
        onClick={toggle}
      >
        {isPlaying ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </button>
    </div>
  );
}

/** One big screenshot and three small ones, like a photo album message. */
function AlbumMedia({ project }) {
  return (
    <div className="ch-album">
      <Image
        src={project.image}
        width={project.width}
        height={project.height}
        sizes={CARD_SIZES}
        alt={project.coverAlt}
        className="ch-album-main ch-media-img"
      />
      {project.album.map((shot) => (
        <Image
          key={shot.src}
          src={shot.src}
          width={shot.width}
          height={shot.height}
          sizes={THUMB_SIZES}
          alt={shot.alt}
          className="ch-album-thumb ch-media-img"
        />
      ))}
    </div>
  );
}

/** A project sent as a rich link preview. The whole card opens the project. */
export function ProjectMessage({ project }) {
  const Arrow = project.isExternal ? ArrowUpRight : ArrowRight;
  const linkProps = {
    className: "ch-card-link",
    "aria-label": `${project.buttonText} — ${project.name}`,
  };
  const label = (
    <>
      <span>{project.buttonText}</span>
      <Arrow className="ch-card-arrow" aria-hidden="true" />
    </>
  );

  return (
    <article className={`ch-msg ch-card ch-card--${project.kind} ch-pending`}>
      {project.kind === "video" ? (
        <VideoMedia project={project} />
      ) : (
        <div className="ch-card-frame">
          <div className="ch-card-media" style={{ backgroundColor: project.tone }}>
            {project.kind === "album" ? (
              <AlbumMedia project={project} />
            ) : (
              <Image
                src={project.image}
                width={project.width}
                height={project.height}
                sizes={CARD_SIZES}
                alt={project.coverAlt}
                className="ch-media-img"
              />
            )}
          </div>
        </div>
      )}
      <div className="ch-card-body">
        {project.label && <p className="ch-card-label">{project.label}</p>}
        <h3 className="ch-card-name">{project.name}</h3>
        <p className="ch-card-skills">{project.skills.join(" · ")}</p>
        <p className="ch-card-meta">
          {project.client && (
            <>
              <span>
                For{" "}
                {project.clientUrl ? (
                  <a className="ch-card-credit" href={project.clientUrl} {...external()}>
                    {project.client}
                  </a>
                ) : (
                  project.client
                )}
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <time dateTime={project.year}>{project.year}</time>
        </p>
      </div>
      {project.isExternal ? (
        <a href={project.url} {...external()} {...linkProps}>
          {label}
        </a>
      ) : (
        <Link href={project.url} {...linkProps}>
          {label}
        </Link>
      )}
    </article>
  );
}

/* ------------------------------------------------------------- reviews */

/**
 * A review forwarded from the platform it was left on, word for word. Long
 * ones are folded to a few lines once the page is live, and open in place.
 */
export function ReviewMessage({ review }) {
  const id = useId();
  const hydrated = useHydrated();
  const textRef = useRef(null);
  const fromRef = useRef(null);
  const [open, setOpen] = useState(false);

  const isShort = review.quote.length <= SHORT_QUOTE;
  const foldable = review.quote.length > FOLD_QUOTE;
  const folded = hydrated && foldable && !open;

  // Grow (or shrink) in place from the height it had before the toggle. The
  // thread notices the new height and re-measures its triggers.
  useLayoutEffect(() => {
    const text = textRef.current;
    const from = fromRef.current;
    if (from === null || !text) return undefined;
    fromRef.current = null;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const tween = gsap.fromTo(
      text,
      { height: from },
      { height: text.offsetHeight, duration: 0.5, ease: "power3.out", clearProps: "height" },
    );
    return () => tween.kill();
  }, [open]);

  const toggle = () => {
    fromRef.current = textRef.current.offsetHeight;
    setOpen((value) => !value);
  };

  return (
    <div className="ch-msg ch-bubble ch-fwd-msg ch-pending">
      <p className="ch-fwd">
        <Forward className="ch-fwd-icon" aria-hidden="true" />
        <span>
          Forwarded from <strong>{review.source}</strong>
        </span>
      </p>
      <blockquote className={`ch-quote${isShort ? " ch-quote--big" : ""}`}>
        <p id={id} ref={textRef} data-folded={folded || undefined}>
          {review.quote}
        </p>
      </blockquote>
      <div className="ch-fwd-foot">
        {foldable && hydrated && (
          <button type="button" className="ch-more" aria-expanded={open} aria-controls={id} onClick={toggle}>
            {open ? "Show less" : "Read more"}
          </button>
        )}
        <a className="ch-fwd-link" href={review.url} {...external()}>
          View on {review.source}
          <ArrowUpRight className="ch-fwd-arrow" />
        </a>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- icons */

/** A speech bubble with a handset: reads as WhatsApp without copying its mark. */
export function WhatsAppGlyph({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        transform="translate(7.2 7.2) scale(0.4)"
        fill="currentColor"
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
      />
    </svg>
  );
}
