import HeroSection from "../../components/home/HeroSection.jsx";
import IntroductionSection from "../../components/home/IntroductionSection.jsx";
import ModulesSection from "../../components/home/ModulesSection.jsx";
import FeaturesSection from "../../components/home/FeaturesSection.jsx";
import WhyChooseUs from "../../components/home/WhyChooseUs.jsx";
import CallToAction from "../../components/home/CallToAction.jsx";

export default function Home() {
  return (
    <main className="overflow-hidden" id="main-content">
      <HeroSection />
      <IntroductionSection />
      <ModulesSection />
      <FeaturesSection />
      <WhyChooseUs />
      <CallToAction />
    </main>
  );
}
