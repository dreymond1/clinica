import { Info } from "lucide-react";
import { whatsappLink } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { supabaseConfigured } from "@/lib/env";
import { PublicAgenda } from "./public-agenda";

export function AgendaSection() {
  return (
    <Section id="agenda" labelledBy="agenda-title" className="bg-gradient-to-b from-cream to-brand-50/60">
      <SectionHeading
        id="agenda-title"
        eyebrow="Agenda online"
        title="Escolha um horário e solicite sua avaliação"
        subtitle="Os horários são atualizados em tempo real. Ao escolher um, você envia uma solicitação e nossa equipe confirma pelo WhatsApp."
      />
      {supabaseConfigured ? (
        <PublicAgenda />
      ) : (
        <div className="mx-auto max-w-xl rounded-card border border-sage-200 bg-white p-8 text-center shadow-soft">
          <Info className="mx-auto text-brand-700" aria-hidden="true" />
          <p className="mt-3 text-ink-soft">A agenda online está temporariamente indisponível.</p>
          <ButtonLink href={whatsappLink()} external className="mt-5">
            <WhatsAppIcon size={18} /> Agendar pelo WhatsApp
          </ButtonLink>
        </div>
      )}
      <p className="mt-4 text-center text-xs text-sage-600">
        Horários no fuso de Brasília. Nenhum dado de outros pacientes é exibido.
      </p>
    </Section>
  );
}
