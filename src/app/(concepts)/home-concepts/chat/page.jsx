import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import Channels from "@/components/channels/channels";
import Chat from "./chat";
import "./chat.css";

export const metadata = {
  title: "Concept M — Chat",
  description:
    "Home page concept: the home page as a conversation with Almaz. Your questions are the sections, his answers type in as you scroll, and it ends in the real Telegram chat.",
  alternates: { canonical: "/home-concepts/chat" },
};

export default function ChatPage() {
  return (
    <div className="ch-page">
      <Header />
      <Chat />
      <Channels />
      <Footer />
    </div>
  );
}
