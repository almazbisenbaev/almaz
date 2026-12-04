import { DM_Sans, Young_Serif } from "next/font/google";
import PopUp from "./pop-up";
import "./pop-up.css";

const display = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--pu-display" });
const sans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--pu-sans" });

export const metadata = {
  title: "Concept F — Pop-Up",
  description: "Home page concept: a paper pop-up book with real fold mechanics.",
  alternates: { canonical: "/home-concepts/pop-up" },
};

export default function PopUpPage() {
  return <PopUp fontClassName={`${display.variable} ${sans.variable}`} />;
}
