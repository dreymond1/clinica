import Link from "next/link";
import { dentistFullName, site, whatsappLink } from "@/config/site";
import { Container } from "@/components/ui/container";
import { InstagramIcon, ToothIcon, WhatsAppIcon } from "@/components/ui/brand-icons";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-ink text-sage-200">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="flex items-center gap-2.5 font-serif text-xl text-white">
            <span className="grid size-9 place-items-center rounded-xl bg-brand-700 text-white">
              <ToothIcon size={20} />
            </span>
            {site.name}
          </p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">{site.tagline}</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Responsável técnico</p>
          <p className="mt-2">
            {dentistFullName()} — {site.dentist.cro}
          </p>
          <p className="mt-4">
            {site.address.street}, {site.address.neighborhood} · {site.address.city} – {site.address.state}
          </p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Redes e contato</p>
          <ul className="mt-3 flex gap-3">
            <li>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid size-11 place-items-center rounded-xl bg-white/10 text-white hover:bg-brand-700">
                <WhatsAppIcon />
              </a>
            </li>
            <li>
              <a href={site.social.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label={`Instagram @${site.contact.instagram}`} className="grid size-11 place-items-center rounded-xl bg-white/10 text-white hover:bg-brand-700">
                <InstagramIcon />
              </a>
            </li>
          </ul>
          <p className="mt-4">
            <Link href="/privacidade" className="underline underline-offset-4 hover:text-white">
              Política de privacidade
            </Link>
          </p>
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-5 text-xs text-sage-300 sm:flex-row sm:justify-between">
          <p>
            © {year} {site.name}. Todos os direitos reservados.
          </p>
          <p>Informações de caráter educativo. Tratamentos dependem de avaliação clínica individual.</p>
        </Container>
      </div>
    </footer>
  );
}
