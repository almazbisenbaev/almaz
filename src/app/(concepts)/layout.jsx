import SiteDocument from "@/components/layout/site-document";
import { AUTHOR_NAME } from "@/lib/site";

// Internal design explorations for the home page. Each concept draws its own
// navigation and closing block, so the shared header and footer are left out.
export const metadata = {
  title: { default: "Home page concepts", template: `%s | ${AUTHOR_NAME}` },
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function ConceptsLayout({ children }) {
  return (
    <SiteDocument showHeader={false} showFooter={false}>
      {children}
    </SiteDocument>
  );
}
