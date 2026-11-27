import { Hero } from "@/components/landing/hero";
import { Differentials } from "@/components/landing/differentials";
import { Services } from "@/components/landing/services";
import { About } from "@/components/landing/about";
import { Gallery } from "@/components/landing/gallery";
import { Testimonials } from "@/components/landing/testimonials";
import { Faq } from "@/components/landing/faq";
import { Location } from "@/components/landing/location";
import { DentistJsonLd } from "@/components/landing/json-ld";
import { AgendaSection } from "@/components/agenda/agenda-section";

export default function HomePage() {
  return (
    <>
      <DentistJsonLd />
      <Hero />
      <Differentials />
      <Services />
      <About />
      <Gallery />
      <Testimonials />
      <AgendaSection />
      <Faq />
      <Location />
    </>
  );
}
