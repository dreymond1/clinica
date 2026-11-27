import { ChevronDown } from "lucide-react";
import { faq } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/container";

/** Accordion acessível com <details>/<summary> nativos (teclado e leitores de tela). */
export function Faq() {
  return (
    <Section id="faq" labelledBy="faq-title">
      <SectionHeading id="faq-title" eyebrow="Dúvidas" title="Perguntas frequentes" />
      <div className="mx-auto max-w-3xl space-y-3">
        {faq.map((item) => (
          <details
            key={item.q}
            className="group rounded-2xl border border-sage-200 bg-white shadow-soft open:border-brand-200"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left font-semibold text-ink sm:px-6 [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown
                size={20}
                aria-hidden="true"
                className="shrink-0 text-brand-700 transition-transform duration-300 group-open:rotate-180"
              />
            </summary>
            <p className="px-5 pb-5 leading-relaxed text-sage-600 sm:px-6">{item.a}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
