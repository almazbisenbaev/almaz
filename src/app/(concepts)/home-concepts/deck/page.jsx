import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import Channels from "@/components/channels/channels";
import Deck from "./deck";
import "./deck.css";

export const metadata = {
  title: "Concept L — Deck",
  description: "Home page concept: the projects start as a hand of cards and are dealt onto the table as the portfolio.",
  alternates: { canonical: "/home-concepts/deck" },
};

export default function DeckPage() {
  return (
    <div className="dk-page">
      <Header />
      <Deck />
      <Channels />
      <Footer />
    </div>
  );
}
