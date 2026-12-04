import { LIGHTS } from "./effects";

/**
 * What the stone reflects, painted flat: the canvas wraps all the way round
 * it (left edge to right edge is one turn, the top row is straight up). The
 * stone sits in front of the page, so straight behind it (a quarter of the
 * way across) is the page's own warm white, and straight in front of it
 * (three quarters across) is the dark room the visitor is in.
 */
const toCanvas = ([x, y, z], W, H) => [(Math.atan2(z, x) / (Math.PI * 2) + 0.5) * W, (0.5 - Math.asin(y) / Math.PI) * H];

function softRect(ctx, x, y, w, h, colour, blur) {
  ctx.save();
  ctx.filter = `blur(${blur}px)`;
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// Draws a rectangle on the strip, wrapping round the seam.
function wrapped(ctx, W, x, draw) {
  draw(x);
  if (x < 0) draw(x + W);
  draw(x - W);
}

/** A photographer's set: grey walls, softboxes where the lights are, black flags between them. */
export function paintStudio(ctx, W, H) {
  ctx.save();
  ctx.filter = "none";
  const wall = ctx.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, "#ffffff");
  wall.addColorStop(0.16, "#ece9e4");
  wall.addColorStop(0.46, "#a8a49e");
  wall.addColorStop(0.6, "#605d59");
  wall.addColorStop(1, "#191817");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);

  // The page, behind the stone.
  softRect(ctx, W * 0.14, H * 0.26, W * 0.22, H * 0.46, "#f4eee5", 18);
  // The visitor's side of the room, in front of it.
  softRect(ctx, W * 0.66, H * 0.36, W * 0.18, H * 0.6, "#151413", 22);

  // Flags: the black cards a photographer sets round a stone for contrast.
  [0.04, 0.2, 0.33, 0.43, 0.6, 0.77, 0.93].forEach((u, i) => {
    const w = W * (i % 2 ? 0.022 : 0.034);
    wrapped(ctx, W, u * W - w / 2, (x) => softRect(ctx, x, H * 0.1, w, H * 0.74, "#040404", 2));
  });

  // Softboxes, exactly where the lights are.
  LIGHTS.forEach((light) => {
    const [x, y] = toCanvas(light, W, H);
    wrapped(ctx, W, x - W * 0.05, (left) => softRect(ctx, left, y - H * 0.07, W * 0.1, H * 0.14, "#ffffff", 3));
  });
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H * 0.06);
  ctx.restore();
}
