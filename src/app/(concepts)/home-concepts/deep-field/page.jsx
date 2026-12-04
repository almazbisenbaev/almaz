import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import DeepField from "./deep-field";
import "./deep-field.css";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--df-serif" });
const sans = Geist({ subsets: ["latin"], variable: "--df-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--df-mono" });

export const metadata = {
  title: "Concept A — Deep Field",
  description: "Home page concept: a scroll-driven flight through the portfolio in WebGL.",
  alternates: { canonical: "/home-concepts/deep-field" },
};

export default function DeepFieldPage() {
  return <DeepField fontClassName={`${serif.variable} ${sans.variable} ${mono.variable}`} />;
}
