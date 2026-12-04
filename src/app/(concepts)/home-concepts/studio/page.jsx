import { Bricolage_Grotesque } from "next/font/google";
import Studio from "./studio";
import "./studio.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz", "wdth"], variable: "--st-display" });

export const metadata = {
  title: "Concept C — Studio",
  description: "Home page concept: a 3D tour of a developer's desk, from day into night.",
  alternates: { canonical: "/home-concepts/studio" },
};

export default function StudioPage() {
  return <Studio fontClassName={display.variable} />;
}
