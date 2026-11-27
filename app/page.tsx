import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import Hero from "@/components/sections/Hero";
import HowItWorks from "@/components/sections/HowItWorks";
import LiveDemo from "@/components/sections/LiveDemo";
import Pricing from "@/components/sections/Pricing";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <LiveDemo />
        <HowItWorks />
        <Pricing />
      </main>
      <Footer />
    </>
  );
}
