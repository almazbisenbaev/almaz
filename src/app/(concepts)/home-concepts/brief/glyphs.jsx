/** Small line glyphs for the three kinds of job, drawn on a 24px grid. */
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
};

/** A browser window with a heading and a line of copy. */
export function WebsiteGlyph(props) {
  return (
    <svg {...base} {...props}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.8" />
      <path d="M3 9h18" />
      <circle cx="6" cy="6.8" r=".55" fill="currentColor" stroke="none" />
      <circle cx="8" cy="6.8" r=".55" fill="currentColor" stroke="none" />
      <path d="M7 13h7M7 16h10" />
    </svg>
  );
}

/** A shopping bag. */
export function StoreGlyph(props) {
  return (
    <svg {...base} {...props}>
      <path d="M5.2 8.2h13.6l-1.1 10.6a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8L5.2 8.2Z" />
      <path d="M9 10.5V7.4a3 3 0 0 1 6 0v3.1" />
    </svg>
  );
}

/** A chat bubble with a spark: an app with AI built in. */
export function AppGlyph(props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 7a2.6 2.6 0 0 1 2.6-2.6h10.8A2.6 2.6 0 0 1 20 7v6.8a2.6 2.6 0 0 1-2.6 2.6H11l-4.3 3.4v-3.4h-.1A2.6 2.6 0 0 1 4 13.8V7Z" />
      <path d="M12 7.3l.85 1.85 1.85.85-1.85.85L12 12.7l-.85-1.85L9.3 10l1.85-.85L12 7.3Z" fill="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** Four tiles: everything. */
export function AllGlyph(props) {
  return (
    <svg {...base} {...props}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.8" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" />
    </svg>
  );
}

export function CheckGlyph(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
      <path d="M3.5 8.4l2.9 2.9 6.1-6.6" />
    </svg>
  );
}

export const GLYPHS = { website: WebsiteGlyph, store: StoreGlyph, app: AppGlyph, all: AllGlyph };
