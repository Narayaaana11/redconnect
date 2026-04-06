import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ThreeDHero } from "@/components/landing/ThreeDHero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { About } from "@/components/landing/About";
import { BloodTypes } from "@/components/landing/BloodTypes";
import { Stats } from "@/components/landing/Stats";
import { UrgentRequests } from "@/components/landing/UrgentRequests";
import { Testimonials } from "@/components/landing/Testimonials";
import { CTA } from "@/components/landing/CTA";

const Index = () => {
  return (
    <div className="min-h-screen bg-background" id="root-container">
      <Header />

      <main className="relative z-10">
        <ThreeDHero />
        <Stats />
        <HowItWorks />
        <About />
        <UrgentRequests />
        <BloodTypes />
        <Testimonials />
        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
