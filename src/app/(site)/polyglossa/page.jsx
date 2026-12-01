import Link from "next/link";
import { ArrowRight, ArrowUpRight, House } from "lucide-react";

import { findWork } from "@/data/works";
import { AUTHOR_NAME, OPEN_GRAPH_IMAGE, PROFILES, TWITTER_IMAGE } from "@/lib/site";
// The case-study layout and media components are shared with Silverskin.
import { ProjectImage } from "../silverskin/project-media";
import styles from "../silverskin/case-study.module.css";

const project = findWork("Polyglossa");
const liveUrl = `https://${project.title}/`;
const title = "Polyglossa — Case Study";
const description = "How I designed and built Polyglossa, a language practice app where learners chat with AI personas: Next.js, Supabase, an Android app and LLM APIs.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/polyglossa" },
  openGraph: {
    title,
    description,
    url: "/polyglossa",
    type: "website",
    images: [{ ...OPEN_GRAPH_IMAGE, alt: `${AUTHOR_NAME} — Web Developer` }],
  },
  twitter: { card: "summary_large_image", title, description, images: [TWITTER_IMAGE] },
};

function Story({ id, title, children }) {
  return (
    <div className={styles.story}>
      <h2 id={id}>{title}</h2>
      <p>{children}</p>
    </div>
  );
}

export default function PagePolyglossa() {
  return (
    <article className={`site-container ${styles.page}`} aria-labelledby="project-title">
      <header className={styles.intro}>
        <p className={styles.eyebrow}>{project.year} <span>·</span> AI product <span>·</span> Design &amp; development</p>
        <h1 id="project-title">Polyglossa</h1>
        <p className={styles.description}>
          A language practice app where learners chat with AI friends.
          Sixteen languages, on the web and on Android, currently in beta.
        </p>
        <dl className={styles.facts}>
          <div><dt>My role</dt><dd>{project.category}</dd></div>
          <div><dt>Built with</dt><dd>Next.js · Supabase · Expo · Meta AI</dd></div>
          <div><dt>Type</dt><dd>Own product</dd></div>
        </dl>
      </header>

      <section aria-labelledby="overview-title">
        <div className={styles.overview}>
          <h2 id="overview-title">Overview</h2>
          <p>
            Polyglossa is my own product. Learners pick an AI character with
            its own personality and interests, then keep a text conversation
            going in the language they are learning. I designed it and built
            the web app, the backend, the Android app and the AI features.
          </p>
        </div>
        <ProjectImage
          src="/images/portfolio/polyglossa-cover.jpg"
          alt="Polyglossa homepage with the headline Practice languages with AI friends and a live demo chat"
          width={1440}
          height={810}
          caption="The homepage, with a demo chat visitors can try before signing up."
        />
      </section>

      <section className={styles.section} aria-labelledby="chat-title">
        <Story id="chat-title" title="A messenger, not a prompt box">
          The app behaves like a chat app. A message is stored first, and the
          reply is generated on the server on its own, so a conversation
          survives a closed tab or a dropped connection. Replies arrive through
          realtime updates and push notifications, and message history is kept
          on the device.
        </Story>
        <div className={styles.pair}>
          <ProjectImage
            src="/images/portfolio/polyglossa-app.jpg"
            alt="Polyglossa chat screen where the AI friend Isabella from Bogotá greets the learner in Spanish"
            width={720}
            height={1280}
            caption="A conversation in Spanish with one of the AI friends."
            variant="portrait"
          />
          <ProjectImage
            src="/images/portfolio/polyglossa-mobile.jpg"
            alt="Polyglossa homepage on a phone screen"
            width={828}
            height={1792}
            caption="The same product on a phone."
            variant="portrait"
          />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="ai-title">
        <Story id="ai-title" title="What the AI does">
          Each character has its own prompt and remembers the conversation. The
          same models also assess a learner’s level from A1 to C2, suggest a
          reply, correct a message, and translate one on request. Responses
          follow fixed schemas, so the apps always receive data in the shape
          they expect.
        </Story>
        <ProjectImage
          src="/images/portfolio/polyglossa-features.jpg"
          alt="Polyglossa feature cards for choosing a topic, setting a level from A1 to C2, and finding friends"
          width={1440}
          height={680}
          caption="Topics, levels and characters shape each conversation."
        />
      </section>

      <section className={styles.section} aria-labelledby="providers-title">
        <Story id="providers-title" title="Models that can be swapped">
          Every AI feature goes through one configuration layer. Meta’s models
          are the default, and Groq can be switched in with a single setting.
          API keys stay on the server, and the provider calls are covered by
          automated tests that run against simulated responses.
        </Story>
      </section>

      <section className={styles.section} aria-labelledby="stack-title">
        <Story id="stack-title" title="One backend, two apps">
          A Next.js application serves both the website and the API. The
          Android app, built with Expo and React Native, talks to that same API.
          Supabase provides the database, sign-in, row-level security and
          realtime events for both.
        </Story>
      </section>

      <footer className={styles.projectFooter}>
        <div className={styles.footerSummary}>
          <span className={styles.eyebrow}>Polyglossa · {project.year}</span>
          <a href={liveUrl} target="_blank" rel="noopener noreferrer" className={styles.textLink}>
            Visit the live website <ArrowUpRight size={17} aria-hidden="true" />
          </a>
          <Link href="/posts/zero-dollar-production-stack" className={styles.textLink}>
            Related post: A $0 stack for a small web app <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link href="/silverskin" className={styles.textLink}>
            Next case study: Silverskin Coffee <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className={styles.contact}>
          <p>Have a project in mind?</p>
          <a href={PROFILES.telegram} target="_blank" rel="noopener noreferrer">
            Let’s talk <ArrowUpRight size={22} aria-hidden="true" />
          </a>
        </div>
      </footer>

      <nav className={styles.dock} aria-label="Case study navigation">
        <Link href="/" aria-label="Back to portfolio"><House size={17} aria-hidden="true" /><span>Portfolio</span></Link>
        <span className={styles.dockDivider} aria-hidden="true" />
        <a href={liveUrl} target="_blank" rel="noopener noreferrer"><span>Live site</span><ArrowUpRight size={16} aria-hidden="true" /></a>
      </nav>
    </article>
  );
}
