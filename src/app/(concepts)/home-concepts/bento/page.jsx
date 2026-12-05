import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import Bento from "./bento";
import "./bento.css";

export const metadata = {
  title: "Concept N — Bento",
  description:
    "Home page concept: the whole page as one tidy grid of rounded tiles. Everything at a glance on a phone, and any project opens its screenshots and details in a bottom sheet.",
  alternates: { canonical: "/home-concepts/bento" },
};

// The header and footer are the live server components; the grid between them
// is the concept. The live channels block is left out: channels are tiles here.
export default function BentoPage() {
  return (
    <div className="bn">
      <Header />
      <Bento />
      <Footer />
    </div>
  );
}
