import { CalendarCheck, MapPin } from "lucide-react";
import { dentistFullName, site, whatsappLink } from "@/config/site";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Photo } from "@/components/ui/photo";
import { WhatsAppIcon } from "@/components/ui/brand-icons";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden pt-6 pb-16 sm:pt-12 sm:pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -right-40 size-[36rem] rounded-full bg-brand-100/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -left-48 size-[28rem] rounded-full bg-coral-50 blur-3xl"
      />
      <Container className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div className="animate-fade-up">
          <p className="mb-5 inline-flex items-center gap-2 rounded-pill border border-brand-200 bg-white/70 px-3.5 py-1.5 text-sm font-medium text-brand-800">
            <MapPin size={16} aria-hidden="true" /> {site.address.neighborhood}, {site.address.city}
          </p>
          <h1 id="hero-title" className="text-4xl leading-[1.08] font-medium text-ink sm:text-5xl lg:text-6xl">
            Cuidar do seu sorriso começa com{" "}
            <em className="text-brand-700 not-italic sm:italic">uma boa conversa</em>.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl">
            Atendimento odontológico atento e sem pressa, com tecnologia e biossegurança. Da prevenção aos
            tratamentos mais completos, para toda a família.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="#agenda" variant="cta" size="lg">
              <CalendarCheck size={20} aria-hidden="true" /> Agendar avaliação
            </ButtonLink>
            <ButtonLink href={whatsappLink()} external variant="outline" size="lg">
              <WhatsAppIcon size={20} /> Falar no WhatsApp
            </ButtonLink>
          </div>
          <p className="mt-6 text-sm text-sage-600">
            Responsável técnico: {dentistFullName()} — {site.dentist.cro}
          </p>
        </div>

        <div className="relative animate-fade-up [animation-delay:150ms]">
          <Photo
            src="/images/hero.svg"
            alt="Ambiente do consultório da clínica [substituir por foto real]"
            ratio="6/7"
            priority
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="mx-auto max-w-md rounded-[2rem] shadow-lift lg:max-w-none"
          />
          <div className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-lift sm:left-0 lg:-left-8">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <CalendarCheck size={20} aria-hidden="true" />
            </span>
            <div className="text-sm">
              <p className="font-semibold text-ink">Agenda online</p>
              <p className="text-sage-600">Veja os horários livres</p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
