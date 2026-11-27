import { services } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Reveal } from "@/components/ui/reveal";

export function Services() {
  return (
    <Section id="servicos" labelledBy="servicos-title">
      <SectionHeading
        id="servicos-title"
        eyebrow="Serviços"
        title="Tratamentos para cada fase da vida"
        subtitle="Cada tratamento é indicado somente após avaliação clínica individual."
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {services.map((s, i) => (
          <Reveal
            as="li"
            key={s.slug}
            delay={(i % 3) * 80}
            className="group rounded-card border border-sage-200 bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
          >
            <span className="mb-5 grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-700 group-hover:text-white">
              <Icon name={s.icon} size={22} />
            </span>
            <h3 className="text-xl font-medium text-ink">{s.name}</h3>
            <p className="mt-2 leading-relaxed text-sage-600">{s.description}</p>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
