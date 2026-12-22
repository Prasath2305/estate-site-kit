import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Marcellus } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import Smooth from "@/components/Smooth";
import Titles from "@/components/Titles";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import VisitDialog from "@/components/VisitDialog";
import SearchDialog from "@/components/SearchDialog";
import CompareTray from "@/components/CompareTray";
import { brand } from "@/data/brand";
import { site } from "@/data/site";
import { base } from "@/lib/base";

const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-hanken", display: "swap" });
const marcellus = Marcellus({ subsets: ["latin"], weight: "400", variable: "--font-marcellus", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  // Belt and braces with robots.ts and next.config.ts: a preview must never be found instead of the real site.
  ...(site.status === "preview" && { robots: { index: false, follow: false } }),
  openGraph: { type: "website", siteName: site.name, locale: "en_IN", images: [{ url: "/img/home/share.jpg", width: 1200, height: 630, alt: "An example street at dusk, modelled in 3D, with houses, trees and street lights" }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: brand.night };

const org = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  name: site.legal,
  url: site.url,
  telephone: site.tel,
  email: site.email,
  ...(site.founded && { foundingDate: site.founded }),
  image: `${base}/img/home/share.jpg`,
  address: { "@type": "PostalAddress", streetAddress: site.postal.street, addressLocality: site.postal.locality, postalCode: site.postal.code, addressRegion: site.postal.region, addressCountry: site.postal.country },
  sameAs: site.social.map(([, u]) => u),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${hanken.variable} ${marcellus.variable}`}>
      <body>
        <a href="#main" className="btn btn-light fixed left-4 top-4 z-[100] -translate-y-24 focus:translate-y-0">
          Skip to content
        </a>
        <StoreProvider>
          <Smooth />
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <CompareTray />
          <VisitDialog />
          <SearchDialog />
          <Titles />
        </StoreProvider>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      </body>
    </html>
  );
}
