"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ExternalLink } from "lucide-react";

import Button from "@/components/button/button";
import { PROFILES } from "@/lib/site";

gsap.registerPlugin(ScrollTrigger);

const ACTIONS = [
  { href: PROFILES.telegram, variant: "telegram", label: "Telegram" },
  { href: PROFILES.whatsapp, variant: "whatsapp", label: "WhatsApp" },
  { href: PROFILES.upwork, variant: "outline-white", label: "Hire me on Upwork" },
];

/** Buttons lean toward a pointer within this many px of their edge, by up to MAX px. */
const RANGE = 80;
const PULL = 0.3;
const MAX = 7;

export default function Contact() {
  const cardRef = useRef(null);

  useEffect(() => {
    const card = cardRef.current;
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(card.querySelectorAll(".ts-cta-desc, .ts-cta-actions"), {
        y: 24,
        autoAlpha: 0,
        duration: 1,
        ease: "expo.out",
        stagger: 0.08,
        delay: 0.25,
        scrollTrigger: { trigger: card, start: "top 75%", once: true },
      });
      gsap.from(card.querySelector(".ts-cta-photo"), {
        clipPath: "inset(100% 0% 0% 0% round 24px)",
        duration: 1.3,
        ease: "expo.out",
        scrollTrigger: { trigger: card, start: "top 70%", once: true },
      });
      gsap.from(card.querySelector(".ts-cta-photo img"), {
        scale: 1.18,
        duration: 1.6,
        ease: "expo.out",
        scrollTrigger: { trigger: card, start: "top 70%", once: true },
      });
    });

    // The light and the magnets need a real pointer; elsewhere the light rests in the middle.
    mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const light = { x: 0, y: 0 };
      const paint = () => {
        card.style.setProperty("--ts-mx", `${light.x}px`);
        card.style.setProperty("--ts-my", `${light.y}px`);
      };
      const centre = () => {
        light.x = card.offsetWidth / 2;
        light.y = card.offsetHeight / 2;
      };
      centre();
      const xTo = gsap.quickTo(light, "x", { duration: 0.8, ease: "power3", onUpdate: paint });
      const yTo = gsap.quickTo(light, "y", { duration: 0.8, ease: "power3", onUpdate: paint });

      const magnets = [...card.querySelectorAll(".ts-mag")].map((el) => ({ el, engaged: false }));
      const release = (magnet) => {
        if (!magnet.engaged) return;
        magnet.engaged = false;
        gsap.to(magnet.el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)", overwrite: true });
      };

      const onMove = (event) => {
        const box = card.getBoundingClientRect();
        xTo(event.clientX - box.left);
        yTo(event.clientY - box.top);
        card.dataset.lit = "true";
        magnets.forEach((magnet) => {
          const rect = magnet.el.getBoundingClientRect();
          // Measure from where the button sits at rest, not where it has been pulled to.
          const cx = rect.left + rect.width / 2 - gsap.getProperty(magnet.el, "x");
          const cy = rect.top + rect.height / 2 - gsap.getProperty(magnet.el, "y");
          const dx = event.clientX - cx;
          const dy = event.clientY - cy;
          const gap = Math.hypot(Math.max(Math.abs(dx) - rect.width / 2, 0), Math.max(Math.abs(dy) - rect.height / 2, 0));
          if (gap >= RANGE) { release(magnet); return; }
          const strength = 1 - gap / RANGE;
          magnet.engaged = true;
          gsap.to(magnet.el, {
            x: gsap.utils.clamp(-MAX, MAX, dx * PULL * strength),
            y: gsap.utils.clamp(-MAX, MAX, dy * PULL * strength),
            duration: 0.45,
            ease: "power3.out",
            overwrite: true,
          });
        });
      };
      const onLeave = () => {
        xTo(card.offsetWidth / 2);
        yTo(card.offsetHeight / 2);
        delete card.dataset.lit;
        magnets.forEach(release);
      };

      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerleave", onLeave);
      return () => {
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerleave", onLeave);
        xTo.tween.kill();
        yTo.tween.kill();
        card.style.removeProperty("--ts-mx");
        card.style.removeProperty("--ts-my");
        delete card.dataset.lit;
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <section className="ts-contact" aria-labelledby="ts-cta-title">
      <div className="site-container">
        <div ref={cardRef} className="ts-cta">
          <span className="ts-cta-dots" aria-hidden="true" />
          <span className="ts-cta-light" aria-hidden="true" />
          <div className="ts-cta-grid">
            <div className="ts-cta-copy">
              <h2 id="ts-cta-title" className="ts-cta-title ts-reveal">Let’s build your next website.</h2>
              <p className="ts-cta-desc">
                A business website, an online store, or a web app with AI built in. Tell me what you need and I’ll suggest a way to build it.
              </p>
              <div className="ts-cta-actions">
                {ACTIONS.map((action) => (
                  <span key={action.label} className="ts-mag">
                    <Button href={action.href} variant={action.variant} className="ts-cta-btn">
                      {action.label}
                      <ExternalLink size={18} aria-hidden="true" />
                    </Button>
                  </span>
                ))}
              </div>
            </div>
            <div className="ts-cta-photo">
              <Image
                src="/images/me-2.jpg"
                alt="Almaz Bissenbayev - Web Developer"
                fill
                sizes="(max-width: 1023px) 100vw, 40vw"
              />
              <span className="ts-cta-shade" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
