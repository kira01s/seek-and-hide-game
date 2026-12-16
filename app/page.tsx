import Nav from "@/components/landing/Nav";
import Hero from "@/components/landing/Hero";
import HomeTop from "@/components/landing/PlayerHome";
import Features from "@/components/landing/Features";
import Trailer from "@/components/landing/Trailer";
import Gameplay from "@/components/landing/Gameplay";
import Locations from "@/components/landing/Locations";
import Villain from "@/components/landing/Villain";
import Rule from "@/components/landing/Rule";
import Gallery from "@/components/landing/Gallery";
import Faq from "@/components/landing/Faq";
import FinalCall from "@/components/landing/FinalCall";
import Footer from "@/components/landing/Footer";
import MotionProvider from "@/components/motion/MotionProvider";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

// date structurate pentru motoarele de cautare: ce fel de joc e, unde se joaca, ca e gratuit
const gameJsonLd = {
  "@context": "https://schema.org",
  "@type": "VideoGame",
  name: SITE_NAME,
  description: SITE_DESCRIPTION,
  url: SITE_URL,
  image: `${SITE_URL}/opengraph-image`,
  genre: ["Horror", "Hide and seek", "Survival"],
  gamePlatform: "Web browser",
  applicationCategory: "Game",
  operatingSystem: "Any",
  playMode: ["SinglePlayer"],
  numberOfPlayers: { "@type": "QuantitativeValue", minValue: 1, maxValue: 4 },
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock" },
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(gameJsonLd) }} />
      <Nav />
      <main>
        {/* logat: pagina ta (numele, personajul, progresul, locurile); altfel prezentarea jocului */}
        <HomeTop
          guest={
            <>
              <Hero />
              {/* 9 ecrane in loc de 19: Sirens a intrat la Paznic, solo/prieteni si dosarul in intrebari */}
              <MotionProvider>
                <Trailer />
                <Gameplay />
                <Features />
                <Rule />
                <Locations />
                <Villain />
                <Gallery />
                <Faq />
                <FinalCall />
              </MotionProvider>
            </>
          }
          member={
            <MotionProvider>
              <Trailer member />
              <Gameplay member />
            </MotionProvider>
          }
        />
      </main>
      <Footer />
    </>
  );
}
