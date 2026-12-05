import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import Channels from "@/components/channels/channels";
import Showreel from "./showreel";
import "./showreel.css";

export const metadata = {
  title: "Concept J — Showreel",
  description:
    "Home page concept: the live home page directed like a film. The work plays full screen, the quotes are read one at a time, and the call to action takes the whole screen.",
  alternates: { canonical: "/home-concepts/showreel" },
};

export default function ShowreelPage() {
  return (
    <div className="sr-page">
      <Header />
      <Showreel />
      <Channels />
      <Footer />
    </div>
  );
}
