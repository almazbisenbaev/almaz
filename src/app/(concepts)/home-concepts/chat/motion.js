/**
 * The conversation arriving as you read it.
 *
 *   Prompts   the visitor's questions slide in from the right as they enter.
 *   Groups    Almaz's avatar pops in with a typing indicator; ~600 ms later
 *             the indicator gives way and his messages spring in one after
 *             another. Messages further down a long turn arrive as they
 *             reach the screen. Each group plays once.
 *   Years     the year markers in the work section pop in.
 *
 * Every message is in the server HTML. Hiding waits for scripts: CSS keeps
 * `.ch-pending` invisible only while scripting is on and motion is allowed,
 * with a 5 s safety reveal; `ch-armed` (added here, before paint) cancels
 * that reveal and hands each element to its trigger. Reduced motion never
 * arms, so everything is simply there.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const MOTION = "(prefers-reduced-motion: no-preference)";

/** How long the three dots hold before the first message replaces them. */
const TYPING_HOLD = 0.5;
/** A prompt gets this long to land before the reply starts typing. */
const PROMPT_LEAD = 0.32;
/** Gentle overshoot: springy, never bouncy. */
const SPRING = "back.out(1.45)";

/** Hand an element back to its stylesheet once it has arrived. */
function settle(element) {
  element.classList.remove("ch-pending");
  gsap.set(element, { clearProps: "opacity,visibility,transform" });
}

const isAbove = (element) => element.getBoundingClientRect().bottom < 0;

export function createThreadMotion(root) {
  const mm = gsap.matchMedia();

  mm.add(MOTION, () => {
    const pending = root.querySelector(".ch-pending");
    // Hidden from the first paint (scripting media query), so anything already
    // on screen can still make its entrance. If not (an older browser, or the
    // safety reveal already ran), leave what the visitor can see alone.
    const hiddenEarly = pending ? getComputedStyle(pending).opacity === "0" : true;
    root.classList.add("ch-armed");

    const now = () => gsap.ticker.time;
    // Let the hero's own entrance finish before the thread starts talking.
    const quietUntil = now() + 0.55;
    const promptTimes = new WeakMap();

    const skip = (element) => {
      if (hiddenEarly || element.getBoundingClientRect().top > window.innerHeight) return false;
      settle(element);
      return true;
    };

    /* Prompts and year markers */
    root.querySelectorAll(".ch-prompt, .ch-day-pill").forEach((element) => {
      if (skip(element)) return;
      const isPrompt = element.classList.contains("ch-prompt");

      ScrollTrigger.create({
        trigger: element,
        start: "top 86%",
        end: "max",
        once: true,
        onEnter: () => {
          if (isAbove(element)) return settle(element);
          const delay = Math.max(0, quietUntil - now());
          if (isPrompt) promptTimes.set(element.closest("section"), now() + delay);

          gsap.fromTo(
            element,
            isPrompt
              ? { x: 64, scale: 0.94, autoAlpha: 0, transformOrigin: "100% 100%" }
              : { scale: 0.7, autoAlpha: 0 },
            {
              x: 0,
              scale: 1,
              autoAlpha: 1,
              delay,
              duration: isPrompt ? 0.7 : 0.45,
              ease: isPrompt ? "back.out(1.25)" : "back.out(2)",
              onComplete: () => settle(element),
            },
          );
        },
      });
    });

    /* Almaz's turns */
    root.querySelectorAll(".ch-group").forEach((group) => {
      const avatar = group.querySelector(".ch-group-avatar");
      const typing = group.querySelector(".ch-typing");
      const messages = [...group.querySelectorAll(":scope > .ch-group-body > .ch-msg")];

      if (skip(group)) {
        [avatar, ...messages].forEach(settle);
        return;
      }

      let ready = false;
      let flushCall = null;
      const queue = [];

      // The avatar arrives with the first message, beside it, not with the dots.
      const showAvatar = () => {
        if (!avatar.classList.contains("ch-pending") || gsap.isTweening(avatar)) return;
        gsap.fromTo(
          avatar,
          { scale: 0.4, autoAlpha: 0 },
          { scale: 1, autoAlpha: 1, duration: 0.5, ease: "back.out(2)", onComplete: () => settle(avatar) },
        );
      };

      const reveal = (elements) => {
        showAvatar();
        gsap.fromTo(
          elements,
          { y: 18, scale: 0.94, autoAlpha: 0, transformOrigin: "0% 100%" },
          {
            y: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.62,
            ease: SPRING,
            stagger: {
              each: 0.13,
              onComplete() {
                settle(this.targets()[0]);
              },
            },
          },
        );
      };

      // Messages that reach the screen in the same moment arrive together, in order.
      const flush = () => {
        flushCall = null;
        if (!queue.length) return;
        const batch = queue.splice(0).sort((a, b) => messages.indexOf(a) - messages.indexOf(b));
        const passed = batch.filter(isAbove);
        passed.forEach(settle);
        const onScreen = batch.filter((element) => !passed.includes(element));
        if (onScreen.length) reveal(onScreen);
        else if (avatar.classList.contains("ch-pending") && !gsap.isTweening(avatar)) settle(avatar);
      };

      const enqueue = (message) => {
        queue.push(message);
        if (ready && !flushCall) flushCall = gsap.delayedCall(0.03, flush);
      };

      messages.forEach((message) => {
        ScrollTrigger.create({ trigger: message, start: "top 88%", end: "max", once: true, onEnter: () => enqueue(message) });
      });

      ScrollTrigger.create({
        trigger: group,
        start: "top 84%",
        end: "max",
        once: true,
        onEnter: () => {
          // Jumped past it: no point typing for nobody.
          if (isAbove(group)) {
            settle(avatar);
            ready = true;
            flush();
            return;
          }

          const promptAt = promptTimes.get(group.closest("section"));
          const delay = Math.max(0, quietUntil - now(), promptAt === undefined ? 0 : promptAt + PROMPT_LEAD - now());

          gsap
            .timeline({ delay })
            .fromTo(
              typing,
              { scale: 0.5, autoAlpha: 0, transformOrigin: "0% 100%" },
              { scale: 1, autoAlpha: 1, duration: 0.32, ease: "back.out(2.2)" },
            )
            .to(typing, { scale: 0.85, autoAlpha: 0, duration: 0.16, ease: "power2.in" }, `+=${TYPING_HOLD}`)
            .add(() => {
              ready = true;
              flush();
            }, "-=0.1");
        },
      });
    });

    // Fonts arriving, reviews folding once the page is live, a review opening:
    // whenever the thread changes height, measure the triggers again.
    let refreshCall = null;
    const resizeObserver = new ResizeObserver(() => {
      refreshCall?.kill();
      refreshCall = gsap.delayedCall(0.12, () => ScrollTrigger.refresh());
    });
    resizeObserver.observe(root.querySelector(".ch-thread"));

    return () => {
      resizeObserver.disconnect();
      refreshCall?.kill();
      root.classList.remove("ch-armed");
    };
  });

  return () => mm.revert();
}
