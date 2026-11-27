"use client";

import Link from "next/link";
import Script from "next/script";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { CalendarClock, CheckCircle2, Loader2, X } from "lucide-react";
import { services, whatsappLink } from "@/config/site";
import { submitInterest, type InterestState } from "@/actions/public";
import { Button, ButtonLink } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { publicEnv } from "@/lib/env";
import { formatDateTimeLong } from "@/lib/time";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string; language?: string }) => string;
      remove: (id: string) => void;
    };
  }
}

const fieldClass =
  "mt-1.5 block w-full rounded-xl border border-sage-300 bg-white px-3.5 py-3 text-base text-ink placeholder:text-sage-500 focus:border-brand-600 focus:ring-2 focus:ring-brand-200 focus:outline-none";
const labelClass = "block text-sm font-semibold text-ink";

/** Diálogo "Manifestar interesse". slotStart = null → "quero ser contatado". */
export function InterestDialog({
  open,
  slotStart,
  slotPending,
  onClose,
}: {
  open: boolean;
  slotStart: string | null;
  slotPending?: boolean;
  onClose: () => void;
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
      aria-labelledby="interest-title"
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[1.75rem] bg-cream p-0 text-ink shadow-lift backdrop:bg-ink/50 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-lg sm:rounded-[1.75rem]"
    >
      {open && <InterestForm slotStart={slotStart} slotPending={slotPending} onClose={onClose} />}
    </dialog>
  );
}

function InterestForm({
  slotStart,
  slotPending,
  onClose,
}: {
  slotStart: string | null;
  slotPending?: boolean;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState<InterestState, FormData>(submitInterest, { status: "idle" });
  const [startedAt, setStartedAt] = useState("");
  const turnstileRef = useRef<HTMLDivElement>(null);
  const [turnstileReady, setTurnstileReady] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    setStartedAt(String(Date.now()));
  }, []);

  useEffect(() => {
    if (state.status === "error") errorRef.current?.focus();
  }, [state]);

  // Turnstile (opcional)
  useEffect(() => {
    const key = publicEnv.turnstileSiteKey;
    if (!key || !turnstileReady || !turnstileRef.current || !window.turnstile) return;
    const id = window.turnstile.render(turnstileRef.current, { sitekey: key, language: "pt-br" });
    return () => window.turnstile?.remove(id);
  }, [turnstileReady]);

  if (state.status === "success") {
    return (
      <div className="p-6 text-center sm:p-8" role="status">
        <CheckCircle2 size={52} className="mx-auto text-brand-700" aria-hidden="true" />
        <h2 id="interest-title" className="mt-4 text-2xl font-medium">
          Solicitação enviada!
        </h2>
        <p className="mt-3 leading-relaxed text-ink-soft">
          {state.withSlot
            ? "Isto ainda não é um agendamento confirmado. Vamos conferir a agenda e confirmar o horário com você pelo WhatsApp."
            : "Recebemos seu pedido de contato. Vamos falar com você pelo WhatsApp para encontrar o melhor horário."}
        </p>
        <p className="mt-2 text-sm text-sage-600">Se preferir, fale com a gente agora mesmo.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <ButtonLink href={whatsappLink()} external variant="outline">
            <WhatsAppIcon size={18} /> Abrir WhatsApp
          </ButtonLink>
          <Button onClick={onClose} autoFocus>
            Fechar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="p-5 sm:p-8"
      onSubmit={(e) => {
        // Envio manual: evita que o React limpe os campos se houver erro
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      {publicEnv.turnstileSiteKey && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          onReady={() => setTurnstileReady(true)}
        />
      )}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="interest-title" className="text-2xl font-medium">
            {slotStart ? "Manifestar interesse" : "Quero ser contatado"}
          </h2>
          {slotStart ? (
            <p className="mt-2 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-800 first-letter:uppercase">
              <CalendarClock size={18} aria-hidden="true" />
              <span className="first-letter:uppercase">{formatDateTimeLong(slotStart)}</span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-sage-600">
              Deixe seus dados e diga quais dias e horários são melhores para você.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-10 shrink-0 place-items-center rounded-xl text-sage-600 hover:bg-sage-100"
          aria-label="Fechar"
        >
          <X aria-hidden="true" />
        </button>
      </div>

      <p className="mt-4 rounded-xl border border-coral/60 bg-coral-50 px-3.5 py-2.5 text-sm text-ink-soft">
        Esta é uma <strong>solicitação</strong>. O horário só fica reservado depois da confirmação da clínica pelo
        WhatsApp.
        {slotPending && " Este horário já tem outra solicitação em análise, mas você ainda pode registrar interesse."}
      </p>

      <input type="hidden" name="slotStart" value={slotStart ?? ""} />
      <input type="hidden" name="startedAt" value={startedAt} />
      {/* Honeypot: invisível para pessoas, robôs costumam preencher */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Site
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <label htmlFor="f-name" className={labelClass}>
            Nome completo
          </label>
          <input id="f-name" name="name" required minLength={2} maxLength={120} autoComplete="name" className={fieldClass} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="f-phone" className={labelClass}>
              WhatsApp com DDD
            </label>
            <input
              id="f-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              required
              autoComplete="tel-national"
              placeholder="(21) 99999-9999"
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="f-email" className={labelClass}>
              E-mail <span className="font-normal text-sage-600">(opcional)</span>
            </label>
            <input id="f-email" name="email" type="email" autoComplete="email" maxLength={200} className={fieldClass} />
          </div>
        </div>
        <div>
          <label htmlFor="f-service" className={labelClass}>
            Tipo de atendimento
          </label>
          <select id="f-service" name="service" required defaultValue="" className={fieldClass}>
            <option value="" disabled>
              Selecione…
            </option>
            {services.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-notes" className={labelClass}>
            Observações <span className="font-normal text-sage-600">(opcional)</span>
          </label>
          <textarea
            id="f-notes"
            name="notes"
            rows={3}
            maxLength={1000}
            placeholder={slotStart ? "Algo que devemos saber?" : "Ex.: prefiro terças à tarde"}
            className={fieldClass}
          />
          <p className="mt-1 text-xs text-sage-600">Não inclua informações de saúde sensíveis aqui.</p>
        </div>
        <label className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft">
          <input
            type="checkbox"
            name="consent"
            required
            className="mt-0.5 size-5 shrink-0 rounded accent-brand-700"
          />
          <span>
            Autorizo o uso dos meus dados para contato sobre este agendamento, conforme a{" "}
            <Link href="/privacidade" target="_blank" className="font-semibold text-brand-700 underline underline-offset-2">
              política de privacidade
            </Link>{" "}
            (LGPD).
          </span>
        </label>

        {publicEnv.turnstileSiteKey && <div ref={turnstileRef} className="min-h-16" />}

        <p
          ref={errorRef}
          tabIndex={-1}
          role="alert"
          className={state.status === "error" ? "rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800" : "sr-only"}
        >
          {state.status === "error" ? state.message : ""}
        </p>

        <Button type="submit" variant="cta" size="lg" className="w-full" disabled={pending || !startedAt}>
          {pending ? <Loader2 className="animate-spin" size={20} aria-hidden="true" /> : null}
          {pending ? "Enviando…" : "Enviar solicitação"}
        </Button>
      </div>
    </form>
  );
}
