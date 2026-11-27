import { MessageSquareQuote, Quote } from "lucide-react";
import { testimonials } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";

/**
 * Depoimentos reais são cadastrados em src/config/site.ts (lista `testimonials`).
 * Use apenas depoimentos verdadeiros e com autorização do paciente.
 */
export function Testimonials() {
  return (
    <Section id="depoimentos" labelledBy="depoimentos-title" className="bg-white">
      <SectionHeading id="depoimentos-title" eyebrow="Depoimentos" title="O que dizem nossos pacientes" />
      {testimonials.length === 0 ? (
        <div className="mx-auto flex max-w-2xl flex-col items-center rounded-card border-2 border-dashed border-sage-300 bg-sage-50 p-8 text-center">
          <MessageSquareQuote size={36} className="text-sage-500" aria-hidden="true" />
          <p className="mt-4 font-semibold text-ink">Adicione aqui depoimentos reais de pacientes.</p>
          <p className="mt-2 text-sm text-sage-600">
            Edite a lista <code className="rounded bg-white px-1.5 py-0.5">testimonials</code> em{" "}
            <code className="rounded bg-white px-1.5 py-0.5">src/config/site.ts</code>. Publique apenas relatos
            verdadeiros, com autorização por escrito, sem promessas de resultado.
          </p>
        </div>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((t, i) => (
            <Reveal as="li" key={i} delay={(i % 3) * 80}>
              <figure className="h-full rounded-card border border-sage-200 bg-cream p-6 shadow-soft">
                <Quote size={28} className="text-brand-400" aria-hidden="true" />
                <blockquote className="mt-3 leading-relaxed text-ink-soft">{t.text}</blockquote>
                <figcaption className="mt-4 text-sm">
                  <span className="font-semibold text-ink">{t.author}</span>
                  {t.context && <span className="text-sage-600"> · {t.context}</span>}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </ul>
      )}
    </Section>
  );
}
