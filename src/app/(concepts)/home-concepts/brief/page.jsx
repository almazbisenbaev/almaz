import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import Channels from "@/components/channels/channels";
import Brief from "./brief";
import { isNeed } from "./needs";
import "./brief.css";

export const metadata = {
  title: "Concept O — Brief",
  description: "Home page concept: the page asks what you are building and rearranges its work, tools and contact card around the answer.",
  alternates: { canonical: "/home-concepts/brief" },
};

export default async function BriefPage({ searchParams }) {
  // A shared link (?need=store) renders already filtered, with no flash of the full list.
  const { need } = await searchParams;
  return (
    <div className="bf-page">
      <Header />
      <Brief initialNeed={isNeed(need) ? need : "all"} />
      <Channels />
      <Footer />
    </div>
  );
}
