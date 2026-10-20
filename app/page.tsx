import Nav from "@/components/landing/Nav";
import Hero from "@/components/landing/Hero";
import Stats from "@/components/landing/Stats";
import HowItWorks from "@/components/landing/HowItWorks";
import RoleBrief from "@/components/landing/RoleBrief";
import BatteryCard from "@/components/landing/BatteryCard";
import HideSection from "@/components/landing/HideSection";
import Modes from "@/components/landing/Modes";
import RoleChoice from "@/components/landing/RoleChoice";
import Faq from "@/components/landing/Faq";
import Dossier from "@/components/landing/Dossier";
import FinalCall from "@/components/landing/FinalCall";
import Footer from "@/components/landing/Footer";
import MotionProvider from "@/components/motion/MotionProvider";
import Reveal from "@/components/motion/Reveal";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <MotionProvider>
          <Stats />
          <HowItWorks />
          <Reveal>
            <RoleBrief
              code="Dosar 01 / Seek"
              title="Seek"
              lead="Tu cauți, iar casa nu te ajută. Orice colț pe care nu-l luminezi e încă o ascunzătoare."
              facts={[
                { label: "Echipament", value: "O lanternă. O baterie." },
                { label: "Vizibilitate", value: "Vezi doar cât bate lanterna. Nimic mai mult." },
                { label: "Timp", value: "Până se descarcă bateria. N-ai cu ce s-o încarci." },
                { label: "Notă", value: "Ce nu luminezi nu dispare. Doar așteaptă." },
              ]}
            >
              <BatteryCard />
            </RoleBrief>
          </Reveal>
          <Reveal>
            <HideSection />
          </Reveal>
          <Modes />
          <RoleChoice />
          <Reveal>
            <Dossier />
          </Reveal>
          <Faq />
          <FinalCall />
        </MotionProvider>
      </main>
      <Footer />
    </>
  );
}
