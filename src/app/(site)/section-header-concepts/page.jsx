import ArrowUpRight from "@/components/icons/arrow-up-right";
import "./concepts.css";

export const metadata = {
  title: "Section header concepts",
  description: "Internal design exploration: alternative section headers for the homepage.",
  alternates: { canonical: "/section-header-concepts" },
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

const pad = (n) => String(n).padStart(2, "0");

/**
 * The homepage's real sections. Each demo shows the end of the first one, then
 * the next two headers in full, so the boundary between sections is what you
 * judge. Ledes and link labels are placeholder copy; the grey tiles stand in
 * for section content.
 */
const SECTIONS = [
  { number: 1, label: "Portfolio", title: "Recent projects", lede: "Websites, stores and web apps I built for clients.", action: "All projects" },
  { number: 2, label: "Reviews", title: "What people say", lede: "Client reviews, word for word, each linked to its source.", action: "All reviews" },
  { number: 3, label: "Side projects", title: "Personal projects", lede: "A few things I’ve made for myself.", action: "All side projects" },
];

const CONCEPTS = [
  { id: "rule", name: "Rule and index", note: "A full-width black rule opens every section, with a number, the title and a link on one line. The rule is the boundary." },
  { id: "panels", name: "Panels", note: "Every section is its own rounded panel with its own background. The panel edge is the boundary; the header just sits inside." },
  { id: "numeral", name: "Outline numeral", note: "A huge outlined section number with the title set against it, under a top rule." },
  { id: "folders", name: "Folder tabs", note: "Panels shaped like file folders: the section name sits on a tab that sticks up from the panel’s corner." },
  { id: "cutout", name: "Corner cut-out", note: "A plain white panel with one corner scooped out to hold the section’s link. The scoop is the only decoration." },
  { id: "marks", name: "Crop marks", note: "No fill and no border: four corner marks frame each section, like a viewfinder, with a small technical label." },
  { id: "steps", name: "Step rule", note: "Rule and index, but the rule is cut into one segment per section and fills up as you go down the page." },
  { id: "glow", name: "Aurora rule", note: "A single thick bar in the footer’s colours opens each section, a different mix each time. Everything else stays black and white." },
  { id: "shapes", name: "Shape marker", note: "Each section gets its own simple shape next to the title: a circle, a square, a triangle. One accent colour, nothing else." },
  { id: "aurora", name: "Aurora panel", note: "A white panel whose top is washed in the footer’s grainy colours, so every section opens with a glow." },
];

function Action({ children }) {
  return <span className="sh-action">{children} <ArrowUpRight /></span>;
}

const HEADERS = {
  rule: ({ number, title, action }) => (
    <header className="site-container">
      <div className="sh-rule">
        <span className="sh-rule-number">{pad(number)}</span>
        <h3>{title}</h3>
        <Action>{action}</Action>
      </div>
    </header>
  ),



  panels: ({ number, label, title, lede }) => (
    <header className="site-container sh-panel-head">
      <p className="sh-chip">{pad(number)} <span>{label}</span></p>
      <h3>{title}</h3>
      <p className="sh-lede">{lede}</p>
    </header>
  ),



  numeral: ({ number, title, lede, action }) => (
    <header className="site-container">
      <div className="sh-numeral">
        <span className="sh-numeral-number" aria-hidden="true">{pad(number)}</span>
        <div className="sh-numeral-copy">
          <h3>{title}</h3>
          <p className="sh-lede">{lede}</p>
        </div>
        <Action>{action}</Action>
      </div>
    </header>
  ),

  folders: ({ number, label, title, lede }) => (
    <header className="site-container sh-folder-head">
      <p className="sh-folder-tab"><span>{pad(number)}</span> {label}</p>
      <h3>{title}</h3>
      <p className="sh-lede">{lede}</p>
    </header>
  ),




  cutout: ({ number, label, title, lede, action }) => (
    <header className="site-container sh-cutout-head">
      <div className="sh-cutout"><span className="sh-cutout-link">{action} <ArrowUpRight /></span></div>
      <p className="sh-cutout-label"><span>{pad(number)}</span> {label}</p>
      <h3 className="sh-panel-title">{title}</h3>
      <p className="sh-lede">{lede}</p>
    </header>
  ),

  marks: ({ number, label, title, lede }) => (
    <header className="site-container sh-marks-head">
      <p className="sh-mono">{pad(number)} / {label}</p>
      <h3 className="sh-panel-title">{title}</h3>
      <p className="sh-lede">{lede}</p>
    </header>
  ),

  steps: ({ number, title, action, total }) => (
    <header className="site-container">
      <div className="sh-steps">
        <div className="sh-steps-rule" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => <span key={i} data-done={i < number} />)}
        </div>
        <span className="sh-mono">{pad(number)} / {pad(total)}</span>
        <h3>{title}</h3>
        <Action>{action}</Action>
      </div>
    </header>
  ),

  glow: ({ number, title, lede }) => (
    <header className="site-container">
      <div className="sh-glow">
        <div className="sh-glow-bar" aria-hidden="true" />
        <h3><span>{pad(number)}</span>{title}</h3>
        <p className="sh-lede">{lede}</p>
      </div>
    </header>
  ),

  shapes: ({ number, title, action }) => (
    <header className="site-container">
      <div className="sh-shapes">
        <span className={`sh-shape sh-shape--${number}`} aria-hidden="true" />
        <h3>{title}</h3>
        <Action>{action}</Action>
      </div>
    </header>
  ),

  aurora: ({ label, title, lede }) => (
    <header className="sh-aurora-head">
      <div className="sh-aurora-wash" aria-hidden="true" />
      <div className="site-container">
        <p className="sh-eyebrow">{label}</p>
        <h3>{title}</h3>
        <p className="sh-lede">{lede}</p>
      </div>
    </header>
  ),

};

/** Grey blocks standing in for a section's content. */
function Tiles({ rows = 1, fade }) {
  return (
    <div className="site-container">
      <div className={`sh-tiles${fade ? ` sh-tiles--fade-${fade}` : ""}`} aria-hidden="true">
        {Array.from({ length: rows * 3 }, (_, i) => <span key={i} />)}
      </div>
    </div>
  );
}

function Demo({ id }) {
  const Header = HEADERS[id];
  const [previous, ...rest] = SECTIONS;
  return (
    <div className={`sh-demo sh-demo--${id}`}>
      <div className="sh-section sh-section--tail" aria-label={`End of “${previous.title}”`}>
        <Tiles fade="top" />
      </div>
      {rest.map((section, i) => (
        <section key={section.title} className="sh-section">
          <Header {...section} total={SECTIONS.length} />
          <Tiles rows={i === rest.length - 1 ? 1 : 2} fade={i === rest.length - 1 ? "bottom" : undefined} />
        </section>
      ))}
    </div>
  );
}

export default function SectionHeaderConcepts() {
  return (
    <div className="sh-page">
      <header className="site-container sh-intro">
        <p className="sh-intro-label">Design exploration</p>
        <h1>Section header concepts</h1>
        <p className="sh-intro-lead">
          {CONCEPTS.length} ways to open a homepage section. Each demo shows the end of one
          section and the start of the next two, so you can judge how clearly one stops and
          the next begins. Grey tiles stand in for content.
        </p>
        <nav aria-label="Concepts" className="sh-intro-nav">
          {CONCEPTS.map((concept, i) => (
            <a key={concept.id} href={`#${concept.id}`}><span>{pad(i + 1)}</span> {concept.name}</a>
          ))}
        </nav>
      </header>

      {CONCEPTS.map((concept, i) => (
        <article key={concept.id} id={concept.id} className="sh-concept">
          <header className="site-container sh-concept-head">
            <span className="sh-concept-number">Concept {pad(i + 1)}</span>
            <h2>{concept.name}</h2>
            <p>{concept.note}</p>
          </header>
          <Demo id={concept.id} />
        </article>
      ))}
    </div>
  );
}
