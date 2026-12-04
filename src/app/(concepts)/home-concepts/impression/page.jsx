import { Archivo } from "next/font/google";
import Impression from "./impression";
import "../_shared/cards.css";
import "./impression.css";

const sans = Archivo({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800", "900"], variable: "--im-sans" });

export const metadata = {
  title: "Concept G — Impression",
  description: "Home page concept: a pin screen that every section is pressed into.",
  alternates: { canonical: "/home-concepts/impression" },
};

export default function ImpressionPage() {
  return <Impression fontClassName={sans.variable} />;
}
