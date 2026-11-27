import { whatsappLink } from "@/config/site";
import { WhatsAppIcon } from "@/components/ui/brand-icons";

export function WhatsAppFloat() {
  return (
    <a
      href={whatsappLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Conversar pelo WhatsApp (abre em nova aba)"
      className="fixed right-4 bottom-4 z-50 grid size-14 place-items-center rounded-full bg-brand-700 text-white shadow-lift transition-transform duration-200 hover:scale-105 hover:bg-brand-800 sm:right-6 sm:bottom-6 sm:size-16"
    >
      <WhatsAppIcon size={28} />
    </a>
  );
}
