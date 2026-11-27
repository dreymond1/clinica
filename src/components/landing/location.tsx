import { Clock, Mail, MapPin } from "lucide-react";
import { site, whatsappLink } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/container";
import { InstagramIcon, WhatsAppIcon } from "@/components/ui/brand-icons";

export function Location() {
  const a = site.address;
  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(a.mapQuery)}&output=embed`;
  return (
    <Section id="contato" labelledBy="contato-title" className="bg-white">
      <SectionHeading id="contato-title" eyebrow="Localização" title="Venha nos visitar" />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-6 rounded-card border border-sage-200 bg-cream p-6 sm:p-8">
          <div className="flex gap-4">
            <MapPin className="mt-0.5 shrink-0 text-brand-700" aria-hidden="true" />
            <address className="not-italic">
              <p className="font-semibold">Endereço</p>
              <p className="text-sage-600">
                {a.street}, {a.neighborhood}
                <br />
                {a.city} – {a.state} · {a.postalCode}
              </p>
            </address>
          </div>
          <div className="flex gap-4">
            <Clock className="mt-0.5 shrink-0 text-brand-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Horário de atendimento</p>
              <dl className="mt-1 space-y-1 text-sage-600">
                {site.openingHours.map((h) => (
                  <div key={h.label} className="flex justify-between gap-6">
                    <dt>{h.label}</dt>
                    <dd className="font-medium text-ink">{h.hours}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <ul className="space-y-3">
            <li>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-xl hover:text-brand-700">
                <WhatsAppIcon className="text-brand-700" /> WhatsApp: {site.contact.whatsappDisplay}
              </a>
            </li>
            <li>
              <a href={site.social.instagramUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-xl hover:text-brand-700">
                <InstagramIcon className="text-brand-700" /> @{site.contact.instagram}
              </a>
            </li>
            <li>
              <a href={`mailto:${site.contact.email}`} className="flex items-center gap-4 rounded-xl hover:text-brand-700">
                <Mail size={20} className="text-brand-700" aria-hidden="true" /> {site.contact.email}
              </a>
            </li>
          </ul>
        </div>
        <div className="overflow-hidden rounded-card border border-sage-200 shadow-soft">
          <iframe
            title={`Mapa: localização da ${site.name}`}
            src={mapSrc}
            className="h-80 w-full lg:h-full lg:min-h-[26rem]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </Section>
  );
}
