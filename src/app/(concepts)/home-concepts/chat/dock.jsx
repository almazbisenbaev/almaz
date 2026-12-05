"use client";

import { useEffect, useState } from "react";
import { SendHorizontal } from "lucide-react";

import { PROFILES } from "@/lib/site";
import { external } from "../_shared/content";
import { QUICK_REPLIES } from "./data";
import { useHydrated, WhatsAppGlyph } from "./messages";

/**
 * The phone's bottom bar: quick replies that jump to a section (the one you
 * are reading is filled in), and a message field that is really a link to
 * Telegram. It stays out of the way while the hero's buttons or the closing
 * message are on screen, so the same actions never show twice, and it is
 * gone once the conversation has ended. Desktop uses the profile panel.
 */
export default function Dock() {
  const hydrated = useHydrated();
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const heroActions = document.getElementById("ch-hero-actions");
    const cta = document.getElementById("ch-cta");
    const sections = QUICK_REPLIES.map((reply) => document.getElementById(`ch-${reply.id}`));
    if (!heroActions || !cta || sections.some((section) => !section)) return undefined;

    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      const heroBox = heroActions.getBoundingClientRect();
      const heroGone = heroBox.height > 0 && heroBox.bottom < 0;
      const ctaAhead = cta.getBoundingClientRect().top > height;
      setVisible(heroGone && ctaAhead);

      // The section whose top has passed 40% of the screen is the one being read.
      let current = null;
      sections.forEach((section, index) => {
        if (section.getBoundingClientRect().top < height * 0.4) current = QUICK_REPLIES[index].id;
      });
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className="ch-dock" data-visible={visible} inert={hydrated && !visible ? true : undefined}>
      <div className="ch-dock-inner">
        <nav className="ch-replies" aria-label="Jump to">
          {QUICK_REPLIES.map((reply) => (
            <a
              key={reply.id}
              href={`#ch-${reply.id}`}
              className="ch-reply"
              aria-current={active === reply.id ? "true" : undefined}
            >
              {reply.label}
            </a>
          ))}
        </nav>
        <div className="ch-compose">
          <a className="ch-composer" href={PROFILES.telegram} {...external()}>
            <span className="ch-composer-text">Message me on Telegram</span>
            <span className="ch-send" aria-hidden="true">
              <SendHorizontal />
            </span>
          </a>
          <a className="ch-wa" href={PROFILES.whatsapp} aria-label="Message me on WhatsApp" {...external()}>
            <WhatsAppGlyph className="ch-wa-icon" />
          </a>
        </div>
      </div>
    </div>
  );
}
