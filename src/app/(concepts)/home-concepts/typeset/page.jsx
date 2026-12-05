import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import Channels from "@/components/channels/channels";
import Typeset from "./typeset";
import "./typeset.css";

export const metadata = {
  title: "Concept K — Typeset",
  description:
    "Home page concept: led by type and the cursor. Lines set edge to edge, the projects as an index you scan in seconds, and a preview that follows your hand.",
  alternates: { canonical: "/home-concepts/typeset" },
};

// The header, channels and footer are the live server components; everything
// between them is the concept.
export default function TypesetPage() {
  return (
    <div className="ts">
      <Header />
      <Typeset />
      <Channels />
      <Footer />
    </div>
  );
}
