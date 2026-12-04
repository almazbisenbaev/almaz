import { Barlow, Barlow_Condensed } from "next/font/google";
import Departures from "./departures";
import "./departures.css";

const flap = Barlow_Condensed({ subsets: ["latin"], weight: ["600"], variable: "--dp-flap" });
const sans = Barlow({ subsets: ["latin"], weight: ["500", "600", "800"], variable: "--dp-sans" });

export const metadata = {
  title: "Concept E — Departures",
  description: "Home page concept: the whole site on one 3D split-flap board.",
  alternates: { canonical: "/home-concepts/departures" },
};

export default function DeparturesPage() {
  return <Departures fontClassName={`${flap.variable} ${sans.variable}`} />;
}
