import { differentials } from "@/config/site";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Reveal } from "@/components/ui/reveal";

export function Differentials() {
  return (
    <section aria-label="Diferenciais" className="py-6 sm:py-10">
      <Container>
        <ul className="grid gap-4 rounded-[1.75rem] border border-sage-200 bg-white/80 p-5 shadow-soft sm:grid-cols-2 sm:p-8 lg:grid-cols-4 lg:gap-8">
          {differentials.map((d, i) => (
            <Reveal as="li" key={d.title} delay={i * 80} className="flex gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                <Icon name={d.icon} size={22} />
              </span>
              <div>
                <h3 className="font-sans text-base font-bold text-ink">{d.title}</h3>
                <p className="mt-1 text-[0.95rem] leading-relaxed text-sage-600">{d.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}
