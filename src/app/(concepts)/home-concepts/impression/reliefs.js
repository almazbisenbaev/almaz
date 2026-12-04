/**
 * What is pressed into the pin screen.
 *
 * Each screen is two small pictures drawn with the 2D canvas: `h` holds the
 * heights (white is a pin pushed all the way out) and `t` the colour of the
 * pin heads (transparent leaves them bare metal). The engine reads one pixel
 * of each per pin.
 */
export const RELIEFS = ["hello", "work", "stack", "reviews", "contact"];
/** Canvas pixels per pin. */
export const SS = 4;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const grey = (v) => {
  const n = Math.round(clamp(v) * 255);
  return `rgb(${n},${n},${n})`;
};
const rr = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};
const poly = (ctx, points) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};
const circle = (ctx, x, y, r) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
};
const star = (ctx, cx, cy, R, r = R * 0.46) => {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r : R;
    ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
  }
  ctx.closePath();
};

const ACCENT = "rgba(255,74,28,0.92)";

/* ---------- the diamond, cut in low relief ---------- */
const GEM = { A: [-62, 0], B: [0, 0], C: [62, 0], D: [-115, 52], E: [-52, 52], F: [52, 52], G: [115, 52], K: [0, 194] };
const FACETS = [
  ["A", "E", "D", 0.62],
  ["A", "B", "E", 0.9],
  ["B", "F", "E", 1],
  ["B", "C", "F", 0.82],
  ["C", "G", "F", 0.55],
  ["D", "E", "K", 0.45],
  ["E", "F", "K", 0.76],
  ["F", "G", "K", 0.56],
];
function gem(h, t, cx, cy, width) {
  const s = width / 230;
  const at = (key) => [cx + GEM[key][0] * s, cy + (GEM[key][1] - 97) * s];
  FACETS.forEach(([a, b, c, level]) => {
    poly(h, [at(a), at(b), at(c)]);
    h.fillStyle = grey(level);
    h.fill();
  });
  poly(t, ["A", "C", "G", "K", "D"].map(at));
  t.fillStyle = "rgba(120,196,255,0.62)";
  t.fill();
}

function word(h, text, cx, cy, size, env, level = 1) {
  h.font = `900 ${size}px ${env.font}`;
  h.textAlign = "center";
  h.textBaseline = "alphabetic";
  h.fillStyle = grey(level);
  h.fillText(text, cx, cy + size * 0.35);
}
const widthOf = (h, text, size, env) => {
  h.font = `900 ${size}px ${env.font}`;
  return h.measureText(text).width;
};

const PAINT = {
  hello(h, t, W, H, env) {
    if (W / H > 1.5) {
      let size = H * 0.74;
      const gemW = H * 0.56;
      const gap = H * 0.16;
      const room = W * 0.9 - gemW - gap;
      const measured = widthOf(h, "ALMAZ", size, env);
      if (measured > room) size *= room / measured;
      const text = widthOf(h, "ALMAZ", size, env);
      const left = (W - (gemW + gap + text)) / 2;
      gem(h, t, left + gemW / 2, H / 2, gemW);
      word(h, "ALMAZ", left + gemW + gap + text / 2, H / 2, size, env);
    } else {
      const size = (W * 0.9) / widthOf(h, "ALMAZ", 1, env);
      gem(h, t, W / 2, H * 0.3, Math.min(W * 0.44, H * 0.4));
      word(h, "ALMAZ", W / 2, H * 0.72, size, env);
    }
  },

  // A browser window; its screen is the picked project's cover, in coloured pins.
  work(h, t, W, H, env) {
    const wide = W / H > 1.5;
    const rh = wide ? H * 0.84 : Math.min(H * 0.56, (W * 0.92) / 1.5);
    const rw = Math.min(W * 0.92, rh * 1.6);
    // The project's number stands beside the window, or above it on a tall board.
    const label = String(env.project + 1).padStart(2, "0");
    let x = (W - rw) / 2;
    let y = (H - rh) / 2;
    if (wide) {
      const size = H * 0.62;
      const text = widthOf(h, label, size, env);
      const gap = H * 0.2;
      const left = (W - (text + gap + rw)) / 2;
      word(h, label, left + text / 2, H / 2, size, env, 0.8);
      x = left + text + gap;
    } else {
      const size = H * 0.2;
      word(h, label, W / 2, H * 0.14, size, env, 0.8);
      y = H * 0.3;
    }
    const bar = rh * 0.12;
    const edge = rh * 0.035;
    rr(h, x, y, rw, rh, rh * 0.05);
    h.fillStyle = grey(0.4);
    h.fill();
    for (let i = 0; i < 3; i += 1) {
      circle(h, x + bar * 0.62 + i * bar * 0.5, y + bar * 0.52, bar * 0.16);
      h.fillStyle = grey(0.95);
      h.fill();
    }
    const s = { x: x + edge, y: y + bar, w: rw - edge * 2, h: rh - bar - edge };
    const image = env.covers[env.project];
    h.save();
    h.beginPath();
    h.rect(s.x, s.y, s.w, s.h);
    h.clip();
    h.filter = "none";
    h.fillStyle = grey(0.62);
    h.fillRect(s.x, s.y, s.w, s.h);
    t.fillStyle = env.projects[env.project].tone;
    t.fillRect(s.x, s.y, s.w, s.h);
    if (image && image.complete && image.naturalWidth) {
      const scale = Math.max(s.w / image.naturalWidth, s.h / image.naturalHeight);
      const iw = image.naturalWidth * scale;
      const ih = image.naturalHeight * scale;
      const ix = s.x + (s.w - iw) / 2;
      // Lighter parts of the picture stand a little higher.
      h.globalCompositeOperation = "luminosity";
      h.drawImage(image, ix, s.y, iw, ih);
      h.globalCompositeOperation = "source-over";
      h.globalAlpha = 0.5;
      h.fillStyle = grey(0.62);
      h.fillRect(s.x, s.y, s.w, s.h);
      h.globalAlpha = 1;
      t.save();
      t.beginPath();
      t.rect(s.x, s.y, s.w, s.h);
      t.clip();
      t.drawImage(image, ix, s.y, iw, ih);
      t.restore();
    }
    h.restore();
  },

  // The tools as a pile of sheets, each in its own colour.
  stack(h, t, W, H, env) {
    const tools = env.stack;
    const last = tools.length - 1;
    const wide = W / H > 1.5;
    const b = wide ? H * 0.2 : W * 0.19;
    const a = b * (wide ? 2.7 : 2.3);
    const total = wide ? H * 0.9 : Math.min(H * 0.84, b * 2 + last * b * 0.3);
    const gap = (total - b * 2) / last;
    const cx = W / 2;
    const top = (H - total) / 2 + b;
    tools.forEach((tool, i) => {
      const y = top + (last - i) * gap;
      const sheet = [[cx - a, y], [cx, y - b], [cx + a, y], [cx, y + b]];
      poly(h, sheet);
      h.strokeStyle = "#000";
      h.lineWidth = SS * 0.9;
      h.lineJoin = "round";
      h.stroke();
      h.fillStyle = grey(0.24 + (0.76 * i) / last);
      h.fill();
      poly(t, sheet);
      t.fillStyle = tool.color;
      t.fill();
    });
  },

  reviews(h, t, W, H, env) {
    const stars = (cx, cy, r) => {
      for (let i = 0; i < 5; i += 1) {
        const x = cx + (i - 2) * r * 2.3;
        star(h, x, cy, r);
        h.fillStyle = grey(0.86);
        h.fill();
        star(t, x, cy, r * 1.05);
        t.fillStyle = "rgba(255,176,32,0.95)";
        t.fill();
      }
    };
    if (W / H > 1.5) {
      const size = H * 0.72;
      const text = widthOf(h, "5.0", size, env);
      const r = H * 0.11;
      const row = r * 2.3 * 4 + r * 2;
      const gap = H * 0.18;
      const left = (W - (text + gap + row)) / 2;
      word(h, "5.0", left + text / 2, H / 2, size, env);
      stars(left + text + gap + row / 2, H / 2, r);
    } else {
      const size = (W * 0.74) / widthOf(h, "5.0", 1, env);
      word(h, "5.0", W / 2, H * 0.4, size, env);
      stars(W / 2, H * 0.74, W * 0.075);
    }
  },

  // A paper plane and the way it came.
  contact(h, t, W, H) {
    const wide = W / H > 1.5;
    const s = wide ? H * 0.82 : W * 0.66;
    const ox = (wide ? W * 0.56 : W * 0.6) - s / 2;
    const oy = H / 2 - s / 2;
    const at = (u, v) => [ox + u * s, oy + v * s];
    const wing = [at(0, 0.45), at(1, 0), at(0.42, 0.66)];
    const body = [at(1, 0), at(0.68, 1), at(0.42, 0.66)];
    const tail = [at(0.42, 0.66), at(0.45, 0.97), at(0.56, 0.8)];
    [[tail, 0.4, "rgba(22,120,190,0.9)"], [body, 0.66, "rgba(30,146,224,0.9)"], [wing, 1, "rgba(64,178,246,0.9)"]].forEach(([shape, level, colour]) => {
      poly(h, shape);
      h.fillStyle = grey(level);
      h.fill();
      poly(t, shape);
      t.fillStyle = colour;
      t.fill();
    });
    for (let k = 0; k < 7; k += 1) {
      const [x, y] = at(-0.08 - k * 0.15, 0.82 + Math.sin(k * 0.95) * 0.07 + k * 0.012);
      circle(h, x, y, s * 0.022);
      h.fillStyle = grey(0.62);
      h.fill();
    }
  },
};

/** Draw one screen into a pair of canvases of `W` by `H` pixels. */
export function paintRelief(id, h, t, W, H, env) {
  h.save();
  t.save();
  h.filter = "none";
  h.fillStyle = "#000";
  h.fillRect(0, 0, W, H);
  t.clearRect(0, 0, W, H);
  // A slight blur rounds every edge into a slope, where the browser can do it.
  h.filter = `blur(${SS * 0.55}px)`;
  PAINT[id](h, t, W, H, env);
  h.restore();
  t.restore();
}
