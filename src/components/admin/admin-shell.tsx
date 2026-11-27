"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Ban, CalendarDays, ExternalLink, Inbox, LogOut, Settings } from "lucide-react";
import { site } from "@/config/site";
import { signOut } from "@/actions/admin";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useAdminRealtime, type ChangePayload } from "./use-admin-realtime";
import { ToothIcon } from "@/components/ui/brand-icons";
import { cn } from "@/lib/cn";
import { ToastProvider, useToast } from "./ui";

const nav = [
  { href: "/admin", label: "Agenda", icon: CalendarDays },
  { href: "/admin/solicitacoes", label: "Solicitações", icon: Inbox },
  { href: "/admin/bloqueios", label: "Bloqueios", icon: Ban },
  { href: "/admin/configuracoes", label: "Ajustes", icon: Settings },
];

export function AdminShell(props: { children: React.ReactNode; initialPending: number; userLabel: string }) {
  return (
    <ToastProvider>
      <Shell {...props} />
    </ToastProvider>
  );
}

function Shell({ children, initialPending, userLabel }: { children: React.ReactNode; initialPending: number; userLabel: string }) {
  const pathname = usePathname();
  const pending = usePendingCount(initialPending);

  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = pending > 0 ? `(${pending}) ${base}` : base;
  }, [pending, pathname]);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <div className="lg:flex">
      {/* Barra lateral (desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-sage-200 bg-white p-5 lg:flex">
        <Link href="/admin" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-700 text-white">
            <ToothIcon size={20} />
          </span>
          <span className="font-serif text-lg">{site.name}</span>
        </Link>
        <nav aria-label="Painel" className="mt-8 flex-1">
          <ul className="space-y-1">
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium",
                    isActive(n.href) ? "bg-brand-50 text-brand-800" : "text-ink-soft hover:bg-sage-100",
                  )}
                >
                  <n.icon size={20} aria-hidden="true" />
                  {n.label}
                  {n.href === "/admin/solicitacoes" && pending > 0 && <Counter n={pending} />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-1 border-t border-sage-200 pt-4 text-sm">
          <p className="truncate px-3 text-sage-600" title={userLabel}>
            {userLabel}
          </p>
          <Link href="/" target="_blank" className="flex items-center gap-2 rounded-xl px-3 py-2 text-ink-soft hover:bg-sage-100">
            <ExternalLink size={16} aria-hidden="true" /> Ver site
          </Link>
          <form action={signOut}>
            <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-ink-soft hover:bg-sage-100">
              <LogOut size={16} aria-hidden="true" /> Sair
            </button>
          </form>
        </div>
      </aside>

      {/* Topo (celular) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-sage-200 bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link href="/admin" className="flex items-center gap-2 font-serif text-lg">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-700 text-white">
            <ToothIcon size={18} />
          </span>
          Painel
        </Link>
        <form action={signOut}>
          <button className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-ink-soft hover:bg-sage-100" aria-label="Sair">
            <LogOut size={18} aria-hidden="true" /> Sair
          </button>
        </form>
      </header>

      <main className="min-w-0 flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:py-8">{children}</main>

      {/* Navegação inferior (celular) */}
      <nav aria-label="Painel" className="fixed inset-x-0 bottom-0 z-30 border-t border-sage-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-4">
          {nav.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={isActive(n.href) ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium",
                  isActive(n.href) ? "text-brand-700" : "text-sage-600",
                )}
              >
                <n.icon size={22} aria-hidden="true" />
                {n.label}
                {n.href === "/admin/solicitacoes" && pending > 0 && (
                  <span className="absolute top-1 left-1/2 ml-2">
                    <Counter n={pending} />
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function Counter({ n }: { n: number }) {
  return (
    <span className="ml-auto inline-grid min-w-5 place-items-center rounded-full bg-coral px-1.5 text-xs font-bold text-ink" aria-label={`${n} pendentes`}>
      {n}
    </span>
  );
}

/** Contador de solicitações pendentes em tempo real + aviso de nova solicitação */
function usePendingCount(initial: number) {
  const [count, setCount] = useState(initial);
  const toast = useToast();
  const toastRef = useRef(toast);
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  const onChange = useCallback((payload: ChangePayload) => {
    if (payload.eventType === "INSERT") {
      const name = (payload.new as { name?: string }).name ?? "paciente";
      toastRef.current(true, `Nova solicitação de ${name}`);
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Nova solicitação de agendamento", { body: name });
      }
    }
    getBrowserSupabase()
      .from("booking_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .then(({ count }: { count: number | null }) => typeof count === "number" && setCount(count));
  }, []);
  useAdminRealtime("admin-requests-counter", ["booking_requests"], onChange);
  return count;
}
