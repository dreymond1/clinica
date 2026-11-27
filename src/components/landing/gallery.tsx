import { gallery } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/container";
import { Photo } from "@/components/ui/photo";
import { Reveal } from "@/components/ui/reveal";
import { cn } from "@/lib/cn";

export function Gallery() {
  return (
    <Section id="estrutura" labelledBy="estrutura-title">
      <SectionHeading
        id="estrutura-title"
        eyebrow="Estrutura"
        title="Um espaço pensado para o seu conforto"
        subtitle="Ambiente climatizado, acessível e com protocolos rigorosos de biossegurança."
      />
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:auto-rows-[15rem] lg:grid-cols-4">
        {gallery.map((g, i) => (
          <Reveal
            as="li"
            key={g.src}
            delay={i * 70}
            className={cn(
              "aspect-[4/3] lg:aspect-auto",
              i === 0 && "col-span-2 lg:row-span-2",
              i === 3 && "col-span-2",
            )}
          >
            <figure className="h-full">
              <Photo
                src={g.src}
                alt={g.alt}
                ratio="fill"
                className="h-full rounded-card shadow-soft"
                sizes="(min-width: 1024px) 50vw, 100vw"
              />
            </figure>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
