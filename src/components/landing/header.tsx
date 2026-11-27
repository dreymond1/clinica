"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { site } from "@/config/site";
import { ButtonLink } from "@/components/ui/button";
import { ToothIcon } from "@/components/ui/brand-icons";
import { cn } from "@/lib/cn";

const nav = [
  { href: "/#servicos", label: "Serviços" },
  { href: "/#sobre", label: "Sobre" },
  { href: "/#estrutura", label: "Estrutura" },
  { href: "/#agenda", label: "Agenda" },
  { href: "/#faq", label: "Dúvidas" },
  { href: "/#contato", label: "Contato" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-all duration-300",
        scrolled || open ? "bg-cream/90 shadow-[0_1px_0_rgb(11_37_48/0.06)] backdrop-blur-md" : "bg-transparent",
      )}
    >
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-18 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-ink" aria-label={`${site.name} — início`}>
          <span className="grid size-9 place-items-center rounded-xl bg-brand-700 text-white">
            <ToothIcon size={20} />
          </span>
          <span className="font-serif text-xl font-medium whitespace-nowrap">{site.name}</span>
        </Link>

        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="rounded-pill px-3 py-2 text-[0.95rem] font-medium text-ink-soft transition-colors hover:bg-sage-100 hover:text-ink"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden sm:block">
            <ButtonLink href="/#agenda" variant="cta" size="sm">
              Agendar avaliação
            </ButtonLink>
          </span>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-xl text-ink hover:bg-sage-100 lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav
        id="menu-mobile"
        aria-label="Menu"
        hidden={!open}
        className="border-t border-sage-200 bg-cream px-4 pt-2 pb-6 lg:hidden"
      >
        <ul className="flex flex-col">
          {nav.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-3 text-lg font-medium text-ink hover:bg-sage-100"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <ButtonLink href="/#agenda" variant="cta" className="mt-4 w-full" onClick={() => setOpen(false)}>
          Agendar avaliação
        </ButtonLink>
      </nav>
    </header>
  );
}
