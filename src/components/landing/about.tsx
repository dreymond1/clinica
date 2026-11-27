import { Award, GraduationCap } from "lucide-react";
import { dentistFullName, site } from "@/config/site";
import { Section } from "@/components/ui/container";
import { Photo } from "@/components/ui/photo";
import { Reveal } from "@/components/ui/reveal";

export function About() {
  const d = site.dentist;
  return (
    <Section id="sobre" labelledBy="sobre-title" className="bg-white">
      <div className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <Reveal className="relative">
          <Photo
            src={d.photo}
            alt={d.photoAlt}
            ratio="9/11"
            sizes="(min-width: 1024px) 35vw, 100vw"
            className="mx-auto max-w-sm rounded-[2rem] shadow-lift lg:max-w-none"
          />
          <p className="absolute right-4 -bottom-4 rounded-2xl bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-lift sm:right-0 lg:-right-6">
            {d.cro}
          </p>
        </Reveal>
        <Reveal delay={120}>
          <p className="mb-3 text-sm font-semibold tracking-wide text-brand-700 uppercase">Quem cuida de você</p>
          <h2 id="sobre-title" className="text-3xl leading-tight font-medium sm:text-4xl">
            {dentistFullName()}
          </h2>
          <p className="mt-1 font-medium text-sage-600">
            Cirurgião(ã)-dentista · Responsável técnico · {d.cro}
          </p>
          <p className="mt-6 text-lg leading-relaxed text-ink-soft">{d.bio}</p>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 font-sans text-base font-bold">
                <GraduationCap size={20} className="text-brand-700" aria-hidden="true" /> Formação
              </h3>
              <ul className="mt-3 space-y-2 text-sage-600">
                {d.education.map((e) => (
                  <li key={e} className="flex gap-2">
                    <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand-500" />
                    {e}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="flex items-center gap-2 font-sans text-base font-bold">
                <Award size={20} className="text-brand-700" aria-hidden="true" /> Áreas de atuação
              </h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {d.specialties.map((s) => (
                  <li key={s} className="rounded-pill bg-brand-50 px-3 py-1 text-sm font-medium text-brand-800">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
