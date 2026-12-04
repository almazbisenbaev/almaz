/**
 * What the split-flap board says.
 *
 * Each screen is laid out on a grid of flaps (wide for a desktop, tall for a
 * phone) and returned as plain data: one glyph and one colour per flap, the
 * block of flaps that shows a project's cover, and the runs of flaps that act
 * as links. The 3D engine only ever sees this grid.
 */

/** Every card on a flap's drum, in the order it flips through them. */
export const GLYPHS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:;'\"!?&+-/()·★●▶↗←→■—";

export const SCREENS = [
  { id: "welcome", label: "Welcome" },
  { id: "work", label: "Work" },
  { id: "reviews", label: "Reviews" },
  { id: "stack", label: "Stack" },
  { id: "contact", label: "Contact" },
];

export const TINTS = {
  ink: "#f4f0e4",
  dim: "#96928a",
  amber: "#ffc832",
  green: "#46e08c",
};

const clean = (text) =>
  String(text)
    .toUpperCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–]/g, "-");

/** Break text into lines no wider than `width` flaps. */
export function wrap(text, width) {
  const lines = [];
  let line = "";
  clean(text)
    .split(/\s+/)
    .forEach((word) => {
      if (!line) line = word;
      else if (line.length + 1 + word.length <= width) line += ` ${word}`;
      else {
        lines.push(line);
        line = word;
      }
    });
  if (line) lines.push(line);
  return lines;
}

// Brand colours that would vanish on a black flap are lifted to near-white.
const visible = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const luminance = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return luminance < 0.24 ? "#e9e6dc" : hex;
};

function makeGrid(cols, rows) {
  const cells = Array.from({ length: cols * rows }, () => ({ glyph: 0, tint: TINTS.ink }));
  const grid = { cols, rows, cells, regions: [], image: null, text: [] };

  grid.put = (col, row, text, tint = "ink") => {
    const value = clean(text);
    if (row < 0 || row >= rows) return col;
    for (let i = 0; i < value.length; i += 1) {
      const c = col + i;
      if (c < 0 || c >= cols) continue;
      const glyph = GLYPHS.indexOf(value[i]);
      cells[row * cols + c] = { glyph: glyph < 0 ? 0 : glyph, tint: TINTS[tint] ?? tint };
    }
    return col + value.length;
  };
  grid.right = (row, text, tint) => grid.put(cols - clean(text).length, row, text, tint);
  /** A run of flaps that behaves as a link or a button. */
  grid.link = (col, row, length, link, span = 1) => {
    grid.regions.push({ col: Math.max(0, col), row, length: Math.min(length, cols - Math.max(0, col)), span, ...link });
  };
  /** Wrapped text from `row` downwards; returns the row after the last line. */
  grid.flow = (col, row, text, tint, width = cols - col) => {
    const lines = wrap(text, width);
    lines.forEach((line, i) => grid.put(col, row + i, line, tint));
    return row + lines.length;
  };
  return grid;
}

const pad2 = (n) => String(n).padStart(2, "0");

function header(grid, data, clock, title) {
  const phone = grid.cols < 30;
  grid.put(0, 0, phone ? data.intro.name : data.intro.fullName);
  grid.right(0, clock, "dim");
  if (title) grid.put(0, 1, title, "amber");
}

function welcome(grid, data) {
  const phone = grid.cols < 30;
  let row = 2;
  grid.put(0, row, "Hi, I'm Almaz,", "amber");
  row = grid.flow(0, row + 1, "a full-stack web developer.", "amber") + 1;
  row = grid.flow(0, row, data.intro.pitch) + 1;
  data.intro.stats.forEach((stat) => {
    grid.put(0, row, stat.value, "amber");
    row = grid.flow(6, row, stat.label);
  });
  row += 1;
  grid.put(0, row, "●", "green");
  row = grid.flow(2, row, "Available for new projects") + 1;
  const last = phone ? Math.max(row, grid.rows - 2) : grid.rows - 1;
  const end = grid.flow(0, last, "Now boarding: your next website →", "amber");
  grid.link(0, last, grid.cols, { screen: 4, label: "Go to the contact screen" }, end - last);
}

function work(grid, data, state) {
  const phone = grid.cols < 30;
  const selected = data.projects[state.project];
  const listCol = 0;
  const listRow = phone ? 10 : 3;
  const nameWidth = phone ? grid.cols - 2 : 17;

  grid.image = phone ? { col: 0, row: 2, cols: grid.cols, rows: 7 } : { col: 23, row: 3, cols: grid.cols - 23, rows: data.projects.length };
  grid.image.index = state.project;
  grid.link(grid.image.col, grid.image.row, grid.image.cols, {
    href: selected.url,
    external: selected.isExternal,
    label: `Open ${selected.name}`,
  }, grid.image.rows);

  data.projects.forEach((project, i) => {
    const row = listRow + i;
    if (i === state.project) grid.put(listCol, row, "▶", "amber");
    if (phone) {
      grid.put(2, row, project.name.slice(0, nameWidth));
    } else {
      grid.put(2, row, pad2(i + 1), "dim");
      grid.put(5, row, project.name.slice(0, nameWidth));
    }
    grid.link(listCol, row, phone ? grid.cols : 22, {
      href: project.url,
      external: project.isExternal,
      label: project.name,
      project: i,
    });
  });

  const metaRow = listRow + data.projects.length + 1;
  const about = `${selected.year} · ${selected.skills.join(" · ")}`;
  if (phone) {
    grid.flow(0, metaRow, about, "dim");
    grid.right(grid.rows - 1, "Open ↗", "amber");
    grid.link(grid.cols - 6, grid.rows - 1, 6, { href: selected.url, external: selected.isExternal, label: `Open ${selected.name}` });
  } else {
    grid.put(0, metaRow, about.slice(0, grid.cols - 9), "dim");
    grid.right(metaRow, "Open ↗", "amber");
    grid.link(grid.cols - 6, metaRow, 6, { href: selected.url, external: selected.isExternal, label: `Open ${selected.name}` });
  }
}

function reviews(grid, data, state) {
  const phone = grid.cols < 30;
  const quote = data.quotes[state.quote];
  const end = grid.flow(0, 3, `"${quote.quote}"`);
  const sourceRow = Math.min(grid.rows - 4, Math.max(end + 1, phone ? 0 : 11));
  const source = `A client on ${quote.source} ↗`;
  grid.put(0, sourceRow, source, "dim");
  grid.link(0, sourceRow, source.length, { href: quote.url, external: true, label: `Read the review on ${quote.source}` });

  const last = grid.rows - 1;
  grid.put(0, last - (phone ? 2 : 0), "★★★★★", "amber");
  grid.put(phone ? 0 : 7, last - (phone ? 1 : 0), phone ? "5.0 on Upwork" : "5.0 rating on Upwork");
  const pager = `← ${state.quote + 1}/${data.quotes.length} →`;
  const start = grid.cols - pager.length;
  grid.put(start, last, pager, "amber");
  grid.link(start - 1, last, 3, { step: -1, label: "Previous review" });
  grid.link(grid.cols - 2, last, 2, { step: 1, label: "Next review" });
}

function stack(grid, data) {
  const phone = grid.cols < 30;
  const perRow = phone ? 1 : 3;
  const width = Math.floor(grid.cols / perRow);
  data.stack.forEach((tool, i) => {
    const col = (i % perRow) * width;
    const row = 3 + Math.floor(i / perRow) * (phone ? 1 : 2);
    grid.put(col, row, "■", visible(tool.color));
    grid.put(col + 2, row, tool.name);
  });
  grid.flow(0, phone ? grid.rows - 5 : grid.rows - 3, data.intro.pitch, "dim");
}

function contact(grid, data) {
  const phone = grid.cols < 30;
  let row = grid.flow(0, 3, "Let's build your next website.", "amber") + 1;
  row = grid.flow(0, row, "A business website, an online store, or a web app with AI built in. Tell me what you need and I'll suggest a way to build it.") + 1;
  const message = "→ Message me on Telegram ↗";
  const end = grid.flow(0, row, message, "amber");
  grid.link(0, row, phone ? grid.cols : message.length, { href: data.hireUrl, external: true, label: "Message me on Telegram" }, end - row);
  row = end + 1;

  let col = 0;
  data.channels.forEach((channel) => {
    if (phone) {
      grid.put(2, row, channel.label);
      grid.put(0, row, "↗", "dim");
      grid.link(0, row, channel.label.length + 2, { href: channel.href, external: true, label: channel.label });
      row += 1;
    } else {
      grid.put(col, row, channel.label);
      grid.link(col, row, channel.label.length, { href: channel.href, external: true, label: channel.label });
      col += channel.label.length + 2;
    }
  });
  grid.put(0, grid.rows - 1, `${data.year} ${data.intro.fullName}`, "dim");
}

const BUILDERS = { welcome, work, reviews, stack, contact };
const TITLES = {
  welcome: "",
  work: "Departures · recent projects",
  reviews: "Arrivals · what clients say",
  stack: "Stack · the tools",
  contact: "Now boarding",
};

/**
 * @param {string} id       Which screen.
 * @param {{cols:number, rows:number}} size  The board's grid.
 * @param {object} data     The site's content.
 * @param {object} state    `{ project, quote, clock }`.
 */
export function buildScreen(id, size, data, state) {
  const grid = makeGrid(size.cols, size.rows);
  const phone = size.cols < 30;
  const title = phone ? TITLES[id].split(" · ")[0] : TITLES[id];
  header(grid, data, state.clock, title);
  BUILDERS[id](grid, data, state);
  // The same content as plain lines, for the version without WebGL and for screen readers.
  for (let row = 0; row < grid.rows; row += 1) {
    let line = "";
    for (let col = 0; col < grid.cols; col += 1) line += GLYPHS[grid.cells[row * grid.cols + col].glyph];
    grid.text.push(line.replace(/\s+$/, ""));
  }
  return grid;
}
