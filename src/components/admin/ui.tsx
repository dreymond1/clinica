"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, X, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export const inputClass =
  "mt-1 block w-full rounded-xl border border-sage-300 bg-white px-3 py-2.5 text-base text-ink focus:border-brand-600 focus:ring-2 focus:ring-brand-200 focus:outline-none";
export const labelClass = "block text-sm font-semibold text-ink";

export function Field({ label, htmlFor, children, hint }: { label: string; htmlFor: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-sage-600">{hint}</p>}
    </div>
  );
}

/* ---------------- Modal acessível (dialog nativo) ---------------- */
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-cream p-0 text-ink shadow-lift backdrop:bg-ink/50 sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      {open && (
        <div className="p-5 sm:p-7">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="text-xl font-medium">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Fechar" className="grid size-10 place-items-center rounded-xl text-sage-600 hover:bg-sage-100">
              <X aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/* ---------------- Toasts ---------------- */
type Toast = { id: number; ok: boolean; text: string };
const ToastCtx = createContext<(ok: boolean, text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((ok: boolean, text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, ok, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cn(
              "pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lift animate-fade-up",
              t.ok ? "bg-ink text-white" : "bg-red-700 text-white",
            )}
          >
            {t.ok ? <CheckCircle2 size={18} aria-hidden="true" /> : <XCircle size={18} aria-hidden="true" />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    pending: ["Pendente", "bg-amber-100 text-amber-900"],
    suggested: ["Sugerido outro horário", "bg-sky-100 text-sky-900"],
    approved: ["Aprovada", "bg-brand-100 text-brand-900"],
    rejected: ["Recusada", "bg-red-100 text-red-900"],
    contacted: ["Contatado", "bg-sage-200 text-sage-700"],
    confirmed: ["Confirmada", "bg-brand-100 text-brand-900"],
    cancelled: ["Cancelada", "bg-sage-200 text-sage-700"],
  };
  const [label, cls] = map[status] ?? [status, "bg-sage-100 text-ink"];
  return <span className={cn("inline-flex rounded-pill px-2.5 py-0.5 text-xs font-semibold", cls)}>{label}</span>;
}
