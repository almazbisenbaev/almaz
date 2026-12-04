import { Fraunces, Hanken_Grotesk } from "next/font/google";
import Brilliant from "./brilliant";
import "./brilliant.css";

const serif = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--br-serif" });
const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--br-sans" });

export const metadata = {
  title: "Concept D — Brilliant",
  description: "Home page concept: a cut diamond that picks the project, rendered live in WebGL.",
  alternates: { canonical: "/home-concepts/brilliant" },
};

export default function BrilliantPage() {
  return <Brilliant fontClassName={`${serif.variable} ${sans.variable}`} />;
}
