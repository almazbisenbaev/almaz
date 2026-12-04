import { Sora } from "next/font/google";
import DroneShow from "./drone-show";
import "../_shared/cards.css";
import "./drone-show.css";

const sans = Sora({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--ds-sans" });

export const metadata = {
  title: "Concept I — Drone Show",
  description: "Home page concept: a swarm of light drones flies a figure for every section.",
  alternates: { canonical: "/home-concepts/drone-show" },
};

export default function DroneShowPage() {
  return <DroneShow fontClassName={sans.variable} />;
}
