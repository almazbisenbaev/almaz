/**
 * Everything printed or cut in the pop-up book.
 *
 * All of it is drawn with the 2D canvas, in "drawing units": 100 units are
 * one unit of the 3D scene, so a page is 300 wide and 420 deep. A pop-up piece
 * is one sheet folded down its middle: `cut` fills its outline, `art` prints
 * it. The engine turns both into textures and does the folding.
 */
import { stack } from "../_shared/content";

export const PAGE = { w: 300, d: 420 };

export const PAPER = {
  table: "#2743c4",
  cream: "#f6efe1",
  white: "#fffdf8",
  tomato: "#f0563a",
  mustard: "#f5b82e",
  mint: "#7fd6b6",
  pink: "#f9c9d8",
  sky: "#cdeaf9",
  navy: "#161b3d",
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t) => 1 - (1 - t) ** 3;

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
const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---------- paper grain ---------- */
let noise = null;
/** A little tooth over a finished sheet, in real pixels so it never scales. */
export function grain(ctx, canvas) {
  if (!noise) {
    noise = document.createElement("canvas");
    noise.width = 160;
    noise.height = 160;
    const n = noise.getContext("2d");
    const data = n.createImageData(160, 160);
    const next = random(7);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = next();
      data.data[i] = data.data[i + 1] = data.data[i + 2] = v > 0.5 ? 255 : 0;
      data.data[i + 3] = Math.abs(v - 0.5) * 22;
    }
    n.putImageData(data, 0, 0);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = ctx.createPattern(noise, "repeat");
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

/* ---------- the diamond ---------- */
const GEM = { A: [-62, 0], B: [0, 0], C: [62, 0], D: [-115, 52], E: [-52, 52], F: [52, 52], G: [115, 52], K: [0, 194] };
const FACETS = [
  ["A", "E", "D", "#63b4f4"],
  ["A", "B", "E", "#bfe2ff"],
  ["B", "F", "E", "#e8f5ff"],
  ["B", "C", "F", "#a3d6ff"],
  ["C", "G", "F", "#4f9fe6"],
  ["D", "E", "K", "#3f8fd9"],
  ["E", "F", "K", "#8cc9fb"],
  ["F", "G", "K", "#5aa9ee"],
];
const gemPoint = (key, cx, top, s) => [cx + GEM[key][0] * s, top + GEM[key][1] * s];
const gemOutline = (ctx, cx, top, s) => poly(ctx, ["A", "C", "G", "K", "D"].map((k) => gemPoint(k, cx, top, s)));
function gem(ctx, cx, top, s, line) {
  FACETS.forEach(([a, b, c, colour]) => {
    poly(ctx, [a, b, c].map((k) => gemPoint(k, cx, top, s)));
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = line;
    ctx.lineWidth = 2.4 * s;
    ctx.lineJoin = "round";
    ctx.stroke();
  });
}

/* ---------- lettering that stands on a strip ---------- */
/** "ALMAZ" with its M exactly on the fold, so the crease runs through it. */
function nameParts(ctx, cx, env) {
  ctx.font = `100px ${env.display}`;
  const m = ctx.measureText("M").width;
  return [
    ["M", cx, "center"],
    ["AL", cx - m / 2 - 6, "right"],
    ["AZ", cx + m / 2 + 6, "left"],
  ];
}
function standingText(ctx, parts, baseline, { stroke, fill }) {
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  parts.forEach(([text, x, align]) => {
    ctx.textAlign = align;
    if (stroke) {
      ctx.lineWidth = stroke;
      ctx.strokeText(text, x, baseline);
    }
    if (fill) ctx.fillText(text, x, baseline);
  });
}

/* ---------- a project's cover, with the slatted change between two ---------- */
function coverInto(ctx, env, index, r) {
  const image = env.covers[index];
  ctx.fillStyle = env.projects[index].tone;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  if (!image || !image.complete || !image.naturalWidth) return;
  const scale = Math.max(r.w / image.naturalWidth, r.h / image.naturalHeight);
  const w = image.naturalWidth * scale;
  ctx.drawImage(image, r.x + (r.w - w) / 2, r.y, w, image.naturalHeight * scale);
}
function screen(ctx, env, r) {
  const { from, to, t } = env.blend;
  ctx.save();
  rr(ctx, r.x, r.y, r.w, r.h, 5);
  ctx.clip();
  coverInto(ctx, env, t >= 1 ? to : from, r);
  if (t > 0 && t < 1) {
    // The old picture is cut into slats; the new one slides out from under each.
    const slats = 9;
    const height = r.h / slats;
    for (let i = 0; i < slats; i += 1) {
      const shown = easeOut(clamp(t * 1.7 - (i / slats) * 0.7));
      if (shown <= 0) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x, r.y + i * height, r.w, height * shown + 0.5);
      ctx.clip();
      coverInto(ctx, env, to, r);
      ctx.restore();
    }
  }
  ctx.restore();
}

/* ---------- a row of buildings, one per tool ---------- */
// `room` is how much of a building shows above the row in front of it; the
// name is set from the roof down and sized to fit there.
function skyline(tools, heights, { z, beta, half, height, room }) {
  const w = half * 2;
  const margin = 8;
  const gap = 7;
  const bw = (w - margin * 2 - gap * (tools.length - 1)) / tools.length;
  const boxes = tools.map((tool, i) => ({ tool, x: margin + i * (bw + gap), y: height - heights[i], w: bw, h: heights[i] }));
  return {
    z,
    beta,
    half,
    height,
    base: PAPER.navy,
    cut(ctx) {
      boxes.forEach((b) => {
        rr(ctx, b.x, b.y, b.w, b.h + 14, [7, 7, 0, 0]);
        ctx.fill();
      });
      ctx.fillRect(margin / 2, height - 9, w - margin, 12);
    },
    art(ctx, _w, _h, env) {
      boxes.forEach((b) => {
        ctx.fillStyle = b.tool.color;
        ctx.fillRect(b.x - 2.5, b.y - 3, b.w + 5, b.h + 6);
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.fillRect(b.x - 2.5, b.y - 3, b.w + 5, 9);
        ctx.fillStyle = luminance(b.tool.color) < 0.55 ? PAPER.white : PAPER.navy;
        ctx.textBaseline = "middle";
        const fit = (size, space) => {
          ctx.font = `700 ${size}px ${env.sans}`;
          const measured = ctx.measureText(b.tool.name).width;
          if (measured > space) ctx.font = `700 ${(size * space) / measured}px ${env.sans}`;
        };
        if (room) {
          ctx.save();
          ctx.translate(b.x + b.w / 2, b.y + 20);
          ctx.rotate(Math.PI / 2);
          fit(24, Math.min(room, b.h - 30));
          ctx.textAlign = "left";
          ctx.fillText(b.tool.name, 0, 0);
          ctx.restore();
        } else {
          fit(17, b.w - 14);
          ctx.textAlign = "center";
          ctx.fillText(b.tool.name, b.x + b.w / 2, b.y + (b.h + 9) / 2);
        }
      });
    },
  };
}

/* ---------- the paper plane ---------- */
// Its keel is the fold; the two trailing edges are glued to the pages, so the
// nose lifts off the paper as the spread opens.
const PLANE = { keel: 260, edge: 142, gamma: 64.3, beta: 60 };
const planeWing = (cx, h, side) => {
  const g = (PLANE.gamma * Math.PI) / 180;
  return [cx + side * PLANE.edge * Math.sin(g), h - PLANE.edge * Math.cos(g)];
};

/**
 * The five spreads. A piece's `z` is where its fold meets the spine (towards
 * the reader is positive), `beta` the angle between the spine and the edge it
 * is glued along, `half` and `height` its size.
 */
export const SPREADS = [
  {
    id: "hello",
    label: "Hello",
    page: PAPER.cream,
    print(ctx) {
      ctx.fillStyle = "#f9dd96";
      circle(ctx, 0, -42, 172);
      ctx.fill();
      ctx.strokeStyle = "rgba(240,86,58,0.6)";
      ctx.lineWidth = 1.7;
      ctx.setLineDash([2, 7]);
      circle(ctx, 0, -42, 190);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    pieces: [
      {
        // "Almaz" means diamond.
        z: -62,
        beta: 60,
        half: 125,
        height: 232,
        base: PAPER.cream,
        cut(ctx, w, h) {
          ctx.lineWidth = 5;
          ctx.lineJoin = "round";
          gemOutline(ctx, w / 2, 10, 1);
          ctx.fill();
          ctx.stroke();
          poly(ctx, [[w / 2 - 15, 194], [w / 2 + 15, 194], [w / 2 + 60, h + 4], [w / 2 - 60, h + 4]]);
          ctx.fill();
        },
        art(ctx, w) {
          ctx.fillStyle = "#eadfc8";
          ctx.fillRect(0, 190, w, 60);
          gem(ctx, w / 2, 10, 1, PAPER.cream);
        },
      },
      {
        z: 62,
        beta: 72,
        half: 205,
        height: 122,
        base: PAPER.cream,
        cut(ctx, w, h, env) {
          standingText(ctx, nameParts(ctx, w / 2, env), h - 22, { stroke: 15, fill: true });
          rr(ctx, 10, h - 25, w - 20, 34, 8);
          ctx.fill();
        },
        art(ctx, w, h, env) {
          ctx.fillStyle = PAPER.tomato;
          standingText(ctx, nameParts(ctx, w / 2, env), h - 22, { fill: true });
        },
      },
    ],
  },
  {
    id: "work",
    label: "Work",
    page: "#8fdcc0",
    print(ctx) {
      ctx.fillStyle = "#74cbab";
      rr(ctx, -228, -168, 456, 300, 24);
      ctx.fill();
    },
    pieces: [
      {
        // A paper browser. Its screen is the project that is picked.
        z: -66,
        beta: 76,
        half: 190,
        height: 250,
        base: PAPER.white,
        live: true,
        cut(ctx, w, h) {
          rr(ctx, 3, 3, w - 6, h + 12, 13);
          ctx.fill();
        },
        art(ctx, w, h, env) {
          [PAPER.tomato, PAPER.mustard, PAPER.mint].forEach((colour, i) => {
            ctx.fillStyle = colour;
            circle(ctx, 24 + i * 18, 24, 5.6);
            ctx.fill();
          });
          ctx.fillStyle = "#ece4d3";
          rr(ctx, 84, 13, w - 168, 22, 11);
          ctx.fill();
          screen(ctx, env, { x: 13, y: 44, w: w - 26, h: h - 54 });
        },
      },
      {
        z: 100,
        beta: 74,
        half: 128,
        height: 50,
        base: PAPER.mustard,
        live: true,
        cut(ctx, w, h) {
          rr(ctx, 3, 3, w - 6, h + 12, 10);
          ctx.fill();
        },
        art(ctx, w, h, env) {
          const name = env.projects[env.project].name;
          let size = 27;
          ctx.font = `${size}px ${env.display}`;
          const measured = ctx.measureText(name).width;
          if (measured > w - 44) {
            size *= (w - 44) / measured;
            ctx.font = `${size}px ${env.display}`;
          }
          ctx.fillStyle = PAPER.navy;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(name, w / 2, h / 2 + 3);
        },
      },
    ],
  },
  {
    id: "stack",
    label: "Stack",
    page: PAPER.pink,
    print(ctx) {
      ctx.fillStyle = "#f4856a";
      circle(ctx, 0, -92, 150);
      ctx.fill();
    },
    pieces: [
      skyline(stack.slice(0, 4), [232, 198, 216, 184], { z: -112, beta: 76, half: 176, height: 236, room: 104 }),
      skyline(stack.slice(4, 8), [148, 126, 140, 118], { z: -14, beta: 78, half: 160, height: 152, room: 86 }),
      skyline(stack.slice(8, 11), [76, 90, 68], { z: 86, beta: 80, half: 136, height: 94 }),
    ],
  },
  {
    id: "reviews",
    label: "Reviews",
    page: "#fbe5a8",
    print(ctx) {
      const next = random(41);
      const colours = [PAPER.tomato, PAPER.navy, PAPER.white, "#f5b82e"];
      for (let i = 0; i < 46; i += 1) {
        const x = (next() - 0.5) * 560;
        const y = (next() - 0.5) * 380;
        const colour = colours[Math.floor(next() * colours.length)];
        const size = 3 + next() * 5;
        if (Math.abs(x) < 185 && y > -150 && y < 140) continue;
        ctx.fillStyle = colour;
        if (next() > 0.5) star(ctx, x, y, size + 3);
        else circle(ctx, x, y, size * 0.8);
        ctx.fill();
      }
    },
    pieces: [
      {
        z: -98,
        beta: 66,
        half: 172,
        height: 206,
        base: PAPER.cream,
        cut(ctx, w, h, env) {
          ctx.font = `178px ${env.display}`;
          standingText(ctx, [["5.0", w / 2, "center"]], h - 26, { stroke: 17, fill: true });
          rr(ctx, 22, h - 28, w - 44, 40, 9);
          ctx.fill();
        },
        art(ctx, w, h, env) {
          ctx.font = `178px ${env.display}`;
          ctx.fillStyle = PAPER.mustard;
          standingText(ctx, [["5.0", w / 2, "center"]], h - 26, { fill: true });
        },
      },
      {
        // Two speech bubbles on their stalks.
        z: 22,
        beta: 72,
        half: 172,
        height: 104,
        base: PAPER.cream,
        cut(ctx, w, h) {
          rr(ctx, 8, 8, 122, 66, 16);
          ctx.fill();
          poly(ctx, [[46, 68], [78, 68], [68, h + 4], [56, h + 4]]);
          ctx.fill();
          rr(ctx, 214, 28, 122, 54, 15);
          ctx.fill();
          poly(ctx, [[262, 76], [290, 76], [282, h + 4], [270, h + 4]]);
          ctx.fill();
          ctx.fillRect(24, h - 9, w - 48, 13);
        },
        art(ctx, w, h, env) {
          ctx.fillStyle = PAPER.white;
          ctx.fillRect(0, 0, w / 2, h - 9);
          ctx.fillStyle = PAPER.tomato;
          ctx.font = `66px ${env.display}`;
          ctx.textAlign = "left";
          ctx.textBaseline = "alphabetic";
          ctx.fillText("“", 17, 72);
          ctx.fillStyle = "rgba(22,27,61,0.22)";
          [[58, 27, 60], [58, 42, 50], [58, 57, 32]].forEach(([x, y, length]) => {
            rr(ctx, x, y, length, 7, 3.5);
            ctx.fill();
          });
          ctx.fillStyle = PAPER.mint;
          ctx.fillRect(w / 2, 0, w / 2, h - 9);
          ctx.fillStyle = "rgba(22,27,61,0.26)";
          [[232, 45, 86], [232, 60, 58]].forEach(([x, y, length]) => {
            rr(ctx, x, y, length, 7, 3.5);
            ctx.fill();
          });
        },
      },
      {
        z: 104,
        beta: 76,
        half: 112,
        height: 60,
        base: PAPER.navy,
        cut(ctx, w, h) {
          rr(ctx, 3, 3, w - 6, h + 12, 10);
          ctx.fill();
        },
        art(ctx, w, h) {
          ctx.fillStyle = PAPER.mustard;
          for (let i = 0; i < 5; i += 1) {
            star(ctx, w / 2 + (i - 2) * 38, h / 2 + 2, 15);
            ctx.fill();
          }
        },
      },
    ],
  },
  {
    id: "contact",
    label: "Contact",
    page: PAPER.sky,
    print(ctx) {
      ctx.fillStyle = PAPER.white;
      [[-196, -126, 1], [182, -156, 0.8], [214, 96, 0.7], [-226, 60, 0.6]].forEach(([x, y, s]) => {
        [[0, 0, 26], [28, -10, 32], [58, 2, 24], [26, 12, 26]].forEach(([dx, dy, r]) => {
          circle(ctx, x + dx * s, y + dy * s, r * s);
          ctx.fill();
        });
      });
      // The way the plane came.
      ctx.strokeStyle = "rgba(22,27,61,0.5)";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.setLineDash([7, 8]);
      ctx.beginPath();
      ctx.moveTo(-282, 176);
      ctx.bezierCurveTo(-190, 60, -150, 215, -70, 150);
      ctx.bezierCurveTo(-40, 124, -16, 92, 0, 62);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    pieces: [
      {
        z: 53,
        beta: PLANE.beta,
        gamma: PLANE.gamma,
        half: 132,
        height: PLANE.keel,
        base: PAPER.white,
        cut(ctx, w, h) {
          poly(ctx, [[w / 2, 0], planeWing(w / 2, h, 1), [w / 2, h], planeWing(w / 2, h, -1)]);
          ctx.fill();
        },
        art(ctx, w, h) {
          // The inner folds of a paper dart.
          [-1, 1].forEach((side) => {
            const tip = planeWing(w / 2, h, side);
            const fold = [w / 2 + (tip[0] - w / 2) * 0.3, h + (tip[1] - h) * 0.3];
            ctx.fillStyle = side < 0 ? "#dfe9f4" : "#e9f1f9";
            poly(ctx, [[w / 2, -6], fold, [w / 2, h + 6]]);
            ctx.fill();
            ctx.strokeStyle = "rgba(22,27,61,0.16)";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(w / 2, 0);
            ctx.lineTo(fold[0], fold[1]);
            ctx.stroke();
          });
        },
      },
    ],
  },
];

/* ---------- pages ---------- */
/** One page of a spread: `side` is -1 for the left page, 1 for the right. */
export function paintPage(ctx, index, side, env) {
  const spread = SPREADS[index];
  const left = side < 0;
  ctx.fillStyle = spread.page;
  ctx.fillRect(0, 0, PAGE.w, PAGE.d);
  // The print is drawn across the whole spread, around the middle of the spine.
  ctx.save();
  ctx.translate(left ? PAGE.w : 0, PAGE.d / 2);
  spread.print(ctx, env);
  ctx.restore();

  ctx.fillStyle = "rgba(22,27,61,0.62)";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = left ? "left" : "right";
  ctx.font = `700 8.5px ${env.sans}`;
  ctx.fillText(String(index * 2 + (left ? 1 : 2)).padStart(2, "0"), left ? 20 : PAGE.w - 20, PAGE.d - 20);
  if (left) {
    ctx.font = `16px ${env.display}`;
    ctx.fillStyle = "rgba(22,27,61,0.78)";
    ctx.fillText(spread.label, 20, 34);
  }
  // The gutter is always a little in shade.
  const x = left ? PAGE.w : 0;
  const shade = ctx.createLinearGradient(x, 0, x + (left ? -46 : 46), 0);
  shade.addColorStop(0, "rgba(22,27,61,0.2)");
  shade.addColorStop(1, "rgba(22,27,61,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(left ? PAGE.w - 46 : 0, 0, 46, PAGE.d);
}

/** The front cover; the spine is its left edge. */
export function paintCover(ctx, env) {
  ctx.fillStyle = PAPER.tomato;
  ctx.fillRect(0, 0, PAGE.w, PAGE.d);
  ctx.fillStyle = "rgba(22,27,61,0.16)";
  ctx.fillRect(0, 0, 20, PAGE.d);
  ctx.strokeStyle = "rgba(246,239,225,0.75)";
  ctx.lineWidth = 1.6;
  rr(ctx, 34, 18, PAGE.w - 52, PAGE.d - 36, 12);
  ctx.stroke();
  gem(ctx, 160, 92, 0.55, PAPER.tomato);
  ctx.fillStyle = PAPER.cream;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `62px ${env.display}`;
  ctx.fillText("Almaz", 160, 286);
  ctx.font = `600 11.5px ${env.sans}`;
  ctx.fillText("A POP-UP PORTFOLIO", 160, 314);
  ctx.font = `500 10px ${env.sans}`;
  ctx.fillStyle = "rgba(246,239,225,0.8)";
  ctx.fillText("Full-stack web developer", 160, 376);
}

/** The inside of the back cover, which no spread ever shows. */
export function paintPlain(ctx) {
  ctx.fillStyle = PAPER.tomato;
  ctx.fillRect(0, 0, PAGE.w, PAGE.d);
}
