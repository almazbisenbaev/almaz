/**
 * The hand of project cards in the hero and the deal that lays them onto the
 * portfolio grid.
 *
 * Every card is posed from a few numbers each frame: where it sits in the fan
 * (spread, breathing, hover), how far its entrance has run, and how far the
 * deal has carried it towards its tile. The fan and the grid live in the same
 * sticky stage, so a tile's offset from the fan never changes while the stage
 * is pinned: a card that reaches its tile is exactly on it, and the swap to
 * the real grid happens with every card at rest on its own tile.
 */
import gsap from "gsap";

export const HAND = 5;

const DEG = Math.PI / 180;
const LIFT = 24; // px a hovered card rises out of the fan
const RADIUS = 18; // px, the visual corner radius of a card in the hand
const TILE_RADIUS = 16; // px, the corner radius of a grid cover

/* The deal, in pinned-scroll progress. Card k leaves the hand at FIRST + k *
   STAGGER and is on its tile WINDOW later; the grid takes over at SWAP, when
   every card has landed and none overlaps another. */
const FIRST = 0.05;
const STAGGER = 0.075;
const WINDOW = 0.48;
const LAST = FIRST + (HAND - 1) * STAGGER + WINDOW;
export const SWAP = LAST + 0.035;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const span = (p, a, b) => clamp01((p - a) / (b - a));
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out3 = (t) => 1 - (1 - t) ** 3;

/** Writes a style only when it changed, so idle frames touch nothing. */
function writer() {
  const last = new WeakMap();
  return (el, prop, value) => {
    let cache = last.get(el);
    if (!cache) last.set(el, (cache = {}));
    if (cache[prop] === value) return;
    cache[prop] = value;
    if (prop.startsWith("--")) el.style.setProperty(prop, value);
    else el.style[prop] = value;
  };
}

/**
 * @param {Object} o
 * @param {'deal' | 'phone' | 'still'} o.mode
 * @param {HTMLElement} o.wrapper   The deal track (its padding is the pin length).
 * @param {HTMLElement} o.fanbox    The box the hand is drawn in.
 * @param {HTMLElement[]} o.cards   The five hand cards.
 * @param {HTMLElement[]} o.frames  Every grid cover frame, in grid order.
 * @param {HTMLElement[]} o.covers  The cover images of the first five tiles.
 * @param {HTMLElement[]} o.captions The captions of the first five tiles.
 * @param {HTMLElement[]} o.risers  The remaining tiles, which rise in.
 * @param {HTMLElement} o.eyebrow
 * @param {HTMLElement} o.title     The h2's inner line.
 * @param {HTMLElement} o.copy      The hero copy.
 * @param {boolean} o.hover         Whether a fine pointer can hover.
 */
export function createHand(o) {
  const { mode, wrapper, fanbox, cards, frames, covers, captions, risers, eyebrow, title, copy } = o;
  const deal = mode === "deal";
  const still = mode === "still";
  const set = writer();

  const geo = { W: 0, H: 0, fw: 0, s: 1, R: 0, cx: 0, cy: 0, startY: 0, D: 1, tiles: [] };
  const spread = { step: 9, breath: 0.75 }; // degrees; breath is per step, so the outer cards move ±1.5°
  // A hand rebuilt after a resize across breakpoints is not dealt in again.
  const ent = cards.map(() => ({ v: still || o.entered ? 1 : 0 }));
  const hov = cards.map(() => 0);
  const hovTarget = cards.map(() => 0);
  const breath = { amp: 0 };
  let time = 0;
  let p = deal ? -1 : 0;
  let dirty = true;
  let entering = !still && !o.entered;
  let measured = false;

  function measure() {
    const vh = window.innerHeight;
    if (deal) {
      // The pin lasts about one screen; the hero fills what the header leaves.
      geo.D = Math.round(vh);
      wrapper.style.setProperty("--dk-pin", `${geo.D}px`);
      const head = Math.round(wrapper.getBoundingClientRect().top + window.scrollY);
      wrapper.style.setProperty("--dk-head", `${head}px`);
    }
    const box = fanbox.getBoundingClientRect();
    const first = frames[0].getBoundingClientRect();
    geo.W = first.width;
    geo.H = first.height;
    geo.tiles = frames.slice(0, HAND).map((frame) => {
      const r = frame.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    });

    const narrow = box.width < 560;
    spread.step = narrow ? 6.5 : 9;
    spread.breath = narrow ? 0 : 0.75;
    // Fit the whole fan, the hover lift included, inside the box.
    const fw = Math.min(box.width * (narrow ? 0.58 : 0.55), 1.18 * (box.height - LIFT), geo.W);
    const fh = fw / 1.6;
    geo.fw = fw;
    geo.s = fw / geo.W;
    geo.R = fh * 2.2;
    geo.cx = box.width * 0.5;
    geo.cy = box.height / 2 - fh * 0.16 + LIFT / 2;
    geo.startY = vh - box.top + fh * 1.4;

    cards.forEach((card) => {
      card.style.left = "0px";
      card.style.top = "0px";
      card.style.width = `${geo.W}px`;
      card.style.height = `${geo.H}px`;
    });
    measured = true;
    dirty = true;
  }

  const pose = { x: 0, y: 0, a: 0, s: 1, e: 0, t: 0 };

  function poseCard(k) {
    // In the hand.
    const b = still ? 0 : spread.breath * breath.amp * Math.sin((time * Math.PI * 2) / 7);
    let angle = (k - 2) * (spread.step + b);
    if (!still) {
      for (let j = 0; j < HAND; j += 1) {
        if (j === k || hov[j] < 0.001) continue;
        const d = k - j;
        angle += hov[j] * 3.2 * Math.sign(d) * (Math.abs(d) === 1 ? 1 : 0.5);
      }
    }
    const r = angle * DEG;
    const reach = geo.R + (still ? 0 : LIFT * hov[k]);
    let x = geo.cx + reach * Math.sin(r);
    let y = geo.cy + geo.R - reach * Math.cos(r);
    let a = angle;
    let s = geo.s;

    // Dealt in from below on load.
    const e0 = ent[k].v;
    if (e0 < 1) {
      const sx = geo.cx + (k - 2) * geo.fw * 0.12;
      x = sx + (x - sx) * e0;
      y = geo.startY + (y - geo.startY) * e0;
      a = (k - 2) * -4 * (1 - e0) + a * e0;
    }

    // Dealt onto the table on scroll.
    const t = deal ? span(p, FIRST + k * STAGGER, FIRST + k * STAGGER + WINDOW) : 0;
    let e = 0;
    if (t >= 1) {
      x = geo.tiles[k].x;
      y = geo.tiles[k].y;
      a = 0;
      s = 1;
      e = 1;
    } else if (t > 0) {
      e = inOut(t);
      const { x: tx, y: ty } = geo.tiles[k];
      const dx = tx - x;
      const dy = ty - y;
      const len = Math.hypot(dx, dy) || 1;
      // A gentle arc: the control point sits off the straight line, always above it.
      let nx = dy / len;
      let ny = -dx / len;
      if (ny > 0) { nx = -nx; ny = -ny; }
      const mx = (x + tx) / 2 + nx * len * 0.16;
      const my = (y + ty) / 2 + ny * len * 0.16;
      const u = 1 - e;
      const arc = Math.sin(Math.PI * e);
      x = u * u * x + 2 * u * e * mx + e * e * tx;
      y = u * u * y + 2 * u * e * my + e * e * ty;
      a = a * u - Math.sign(dx) * 3.5 * arc;
      s = (s + (1 - s) * e) * (1 + 0.04 * arc);
    }
    pose.x = x;
    pose.y = y;
    pose.a = a;
    pose.s = s;
    pose.e = e;
    pose.t = t;
  }

  function render() {
    if (!measured) return;
    const swapped = deal && p >= SWAP;
    // Once every card lies on its tile the cards fade away over the real
    // covers, already shown beneath them, so no edge or focus change shows.
    const fade = deal ? span(p, LAST, SWAP) : 0;

    cards.forEach((card, k) => {
      poseCard(k);
      const { x, y, a, s, e } = pose;
      // A 2D transform without will-change, so the cover is redrawn sharp at
      // every scale instead of stretched from the size it had in the hand.
      set(card, "transform", `translate(${(x - geo.W / 2).toFixed(2)}px, ${(y - geo.H / 2).toFixed(2)}px) rotate(${a.toFixed(3)}deg) scale(${s.toFixed(4)})`);
      // The corners stay the same size on screen whatever the scale, easing
      // from the card's radius to the cover's as it lands.
      const radius = (RADIUS + (TILE_RADIUS - RADIUS) * e) / s;
      set(card, "--dk-r", `${radius.toFixed(2)}px`);
      set(card, "--dk-inv", (1 / s).toFixed(4));
      // Resting shadow while in the hand, a longer one while in the air, none on the table.
      const air = Math.sin(Math.PI * e);
      set(card, "--dk-rest", (1 - e).toFixed(3));
      set(card, "--dk-air", (still ? 0 : Math.max(air, hov[k] * 0.6 * (1 - e))).toFixed(3));
      set(card, "--dk-chip", (hov[k] * (1 - e)).toFixed(3));
      set(card, "opacity", ent[k].v > 0 || still ? (1 - fade).toFixed(3) : "0");
      set(card, "visibility", swapped ? "hidden" : "visible");
      set(card, "pointerEvents", e > 0 ? "none" : "auto");
    });

    if (!deal) return;

    // The grid answers the pointer only once it is the real thing.
    set(wrapper, "--dk-live", swapped ? "auto" : "none");
    covers.forEach((cover, k) => {
      const landed = p >= FIRST + k * STAGGER + WINDOW;
      set(cover, "opacity", landed ? "1" : "0");
    });
    captions.forEach((caption, k) => {
      const land = FIRST + k * STAGGER + WINDOW;
      const c = out3(span(p, land - 0.05, land + 0.05));
      set(caption, "opacity", c.toFixed(3));
      set(caption, "transform", c >= 1 ? "none" : `translate3d(0, ${((1 - c) * 14).toFixed(2)}px, 0)`);
    });
    risers.forEach((tile, i) => {
      const r = out3(span(p, 0.5 + i * 0.05, 0.84 + i * 0.03));
      set(tile, "opacity", r.toFixed(3));
      set(tile, "transform", r >= 1 ? "none" : `translate3d(0, ${((1 - r) * 120).toFixed(2)}px, 0)`);
    });
    const h = out3(span(p, 0.27, 0.56));
    set(title, "transform", h >= 1 ? "none" : `translate3d(0, ${((1 - h) * 130).toFixed(2)}%, 0)`);
    set(eyebrow, "opacity", h.toFixed(3));
    set(eyebrow, "transform", h >= 1 ? "none" : `translate3d(0, ${((1 - h) * 12).toFixed(2)}px, 0)`);

    // The copy makes way first, so the two headings never share the screen.
    const c = span(p, 0, 0.24);
    set(copy, "transform", c <= 0 ? "none" : `translate3d(0, ${(-c * c * 140 - c * 30).toFixed(2)}px, 0)`);
    set(copy, "opacity", ((1 - c) ** 1.4).toFixed(3));
    set(copy, "visibility", c >= 1 ? "hidden" : "visible");
  }

  function progress() {
    if (!deal) return 0;
    return clamp01(-wrapper.getBoundingClientRect().top / geo.D);
  }

  function tick(t, dt) {
    time = t;
    let moving = false;
    const k = 1 - Math.exp(-(dt / 1000) / 0.09);
    for (let i = 0; i < HAND; i += 1) {
      const target = p > 0.002 ? 0 : hovTarget[i];
      if (Math.abs(target - hov[i]) > 0.001) {
        hov[i] = still ? target : hov[i] + (target - hov[i]) * k;
        moving = true;
      } else if (hov[i] !== target) {
        hov[i] = target;
        moving = true;
      }
    }
    const next = progress();
    if (next !== p) {
      p = next;
      moving = true;
    }
    const breathing = breath.amp > 0 && p < SWAP;
    if (moving || breathing || entering || dirty) {
      dirty = false;
      render();
    }
  }

  // Entrance: dealt in one by one from below, then the fan starts to breathe.
  const tweens = [];
  if (entering) {
    ent.forEach((value, k) => {
      tweens.push(gsap.to(value, { v: 1, duration: 1.15, ease: "expo.out", delay: 0.45 + k * 0.1 }));
    });
    tweens.push(gsap.delayedCall(0.45 + HAND * 0.1 + 1.15, () => {
      entering = false;
      o.onEntered?.();
      dirty = true;
      if (deal) tweens.push(gsap.to(breath, { amp: 1, duration: 2.5, ease: "sine.inOut" }));
    }));
  } else if (deal) {
    tweens.push(gsap.to(breath, { amp: 1, duration: 2.5, ease: "sine.inOut" }));
  }

  // Hover: the card rises, its neighbours ease apart, its name shows.
  const handlers = cards.map((card, k) => {
    const enter = (event) => {
      if (event.pointerType !== "mouse" || !o.hover || ent[k].v < 0.98) return;
      hovTarget.fill(0);
      hovTarget[k] = 1;
    };
    const leave = (event) => {
      if (event.pointerType !== "mouse") return;
      hovTarget[k] = 0;
    };
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    return () => {
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", leave);
    };
  });

  // A keyboard user who tabs into the grid before the deal is done is taken
  // to where the grid is complete.
  const grid = frames[0].closest("ul");
  const onFocus = () => {
    if (!deal || p >= SWAP) return;
    const top = wrapper.getBoundingClientRect().top + window.scrollY + geo.D;
    window.scrollTo({ top, behavior: "instant" });
  };
  grid?.addEventListener("focusin", onFocus);

  // Fonts and resizes move the tiles; measure again whenever the stage changes size.
  let frame = 0;
  const remeasure = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      measure();
      render();
    });
  };
  const observer = new ResizeObserver(remeasure);
  observer.observe(fanbox);
  observer.observe(frames[0].closest("section"));
  window.addEventListener("resize", remeasure);
  document.fonts?.ready.then(remeasure);

  measure();
  p = progress();
  render();
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    tweens.forEach((tween) => tween.kill());
    handlers.forEach((off) => off());
    grid?.removeEventListener("focusin", onFocus);
    observer.disconnect();
    window.removeEventListener("resize", remeasure);
    cancelAnimationFrame(frame);
    wrapper.style.removeProperty("--dk-pin");
    wrapper.style.removeProperty("--dk-head");
    wrapper.style.removeProperty("--dk-live");
    const clear = (el) => el?.removeAttribute("style");
    [...cards, ...covers, ...captions, ...risers, eyebrow, title, copy].forEach(clear);
  };
}
