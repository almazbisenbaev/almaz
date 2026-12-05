/**
 * Reviews dealt onto a pile, one per scroll step. The section is a tall track
 * with a sticky stage; each quote card flies in from below, lands at its own
 * small fixed angle on top of the last, and then rests while the next step
 * scrolls by, so most of the time the top card is still and fully readable.
 */
import gsap from "gsap";

/** Fixed resting angles, so the pile looks the same on every visit. */
export const ANGLES = [-2.5, 2, -1.25, 3, -1.75];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const span = (p, a, b) => clamp01((p - a) / (b - a));
const out3 = (t) => 1 - (1 - t) ** 3;
const pad = (n) => String(n).padStart(2, "0");

export function createPile({ section, cards, counter }) {
  const last = new WeakMap();
  const set = (el, prop, value) => {
    let cache = last.get(el);
    if (!cache) last.set(el, (cache = {}));
    if (cache[prop] === value) return;
    cache[prop] = value;
    if (prop.startsWith("--")) el.style.setProperty(prop, value);
    else el.style[prop] = value;
  };
  let vh = 0;
  let step = 0;
  let previous = null;
  let count = 0;

  function measure() {
    vh = window.innerHeight;
    step = Math.round(vh * 0.55);
    // One step per card after the first, and a short hold on the full pile.
    section.style.setProperty("--dk-rev-extra", `${(cards.length - 1) * step + Math.round(vh * 0.3)}px`);
    previous = null;
  }

  function render() {
    const s = -section.getBoundingClientRect().top;
    if (s === previous) return;
    previous = s;
    const t = cards.map((_, k) => {
      if (k === 0) return span(s, -vh * 0.75, -vh * 0.1);
      const start = (k - 1) * step + step * 0.06;
      return span(s, start, start + step * 0.62);
    });
    let landed = 1;
    cards.forEach((card, k) => {
      const e = out3(t[k]);
      const side = k % 2 ? -1 : 1;
      const y = (1 - e) * vh * 0.9;
      const x = (1 - e) * side * 70;
      const angle = ANGLES[k] + (1 - e) * side * 9;
      set(card, "transform", `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${angle.toFixed(3)}deg)`);
      set(card, "visibility", t[k] > 0 ? "visible" : "hidden");
      set(card, "--dk-air", (t[k] > 0 ? 1 - e : 0).toFixed(3));
      // Cards underneath settle into a faint shade as more land on them.
      let above = 0;
      for (let j = k + 1; j < cards.length; j += 1) above += out3(t[j]);
      set(card, "--dk-shade", Math.min(above, 3).toFixed(3));
      if (k > 0 && t[k] >= 0.5) landed = k + 1;
    });
    if (landed !== count) {
      count = landed;
      counter.textContent = pad(count);
    }
  }

  let frame = 0;
  const remeasure = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      measure();
      render();
    });
  };
  window.addEventListener("resize", remeasure);
  measure();
  render();
  gsap.ticker.add(render);

  return () => {
    gsap.ticker.remove(render);
    window.removeEventListener("resize", remeasure);
    cancelAnimationFrame(frame);
    section.style.removeProperty("--dk-rev-extra");
    cards.forEach((card) => card.removeAttribute("style"));
    counter.textContent = pad(1);
  };
}
