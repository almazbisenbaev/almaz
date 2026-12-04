import { Archivo, JetBrains_Mono } from "next/font/google";
import Blueprint from "./blueprint";
import "./blueprint.css";

const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--bp-display" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--bp-mono" });

export const metadata = {
  title: "Concept B — Blueprint",
  description: "Home page concept: a website assembled layer by layer as you scroll.",
  alternates: { canonical: "/home-concepts/blueprint" },
};

export default function BlueprintPage() {
  return <Blueprint fontClassName={`${display.variable} ${mono.variable}`} />;
}
