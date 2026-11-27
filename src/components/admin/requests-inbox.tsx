"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { CalendarClock, Check, Clock4, Loader2, MessageSquare, PhoneCall, RefreshCcw, Trash2, X } from "lucide-react";
import { serviceName } from "@/config/site";
import { approveRequest, decideRequest, deleteRequest, suggestRequest } from "@/actions/admin";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useAdminRealtime } from "./use-admin-realtime";
import { Button, ButtonLink } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { cn } from "@/lib/cn";
import { formatPhone } from "@/lib/phone";
import { dateKeyOf, formatDateTimeLong, formatTime, spToIso, todayKey } from "@/lib/time";
import { waConfirm, waContact, waReject, waSuggest } from "@/lib/whatsapp";
import { inputClass, StatusBadge, useToast } from "./ui";
import type { BookingRequest } from "./types";

type Tab = "open" | "history";
type FollowUp = { title: string; name: string; href: string; label: string };

export function RequestsInbox() {
  const [tab, setTab] = useState<Tab>("open");
  const [items, setItems] = useState<BookingRequest[]>([]);
  const [conflicts, setConflicts] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [followUp, setFollowUp] = useState<FollowUp | null>(null);

  const load = useCallback(async () => {
    const sb = getBrowserSupabase();
    const q = sb.from("booking_requests").select("*");
    const { data } =
      tab === "open"
        ? await q.in("status", ["pending", "suggested"]).order("created_at", { ascending: true })
        : await q.in("status", ["approved", "rejected", "contacted"]).order("decided_at", { ascending: false, nullsFirst: false }).limit(60);
    const list = (data ?? []) as BookingRequest[];
    setItems(list);
    // Marca solicitações cujo horário já foi ocupado por consulta confirmada
    const withSlot = list.filter((r) => r.slot_start && r.status === "pending");
    const found = new Set<string>();
    await Promise.all(
      withSlot.map(async (r) => {
        const { count } = await sb
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("status", "confirmed")
          .filter("period", "ov", `[${r.slot_start},${r.slot_end})`);
        if (count) found.add(r.id);
      }),
    );
    setConflicts(found);
    setLoading(false);
  }, [tab]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  useAdminRealtime("admin-inbox", ["booking_requests", "appointments"], load);

  return (
    <div>
      <h1 className="text-2xl font-medium sm:text-3xl">Solicitações</h1>
      <p className="mt-1 text-sm text-sage-600">
        Pedidos feitos pelo site. Nada é confirmado até você aprovar. Atualiza em tempo real.
      </p>

      <div role="tablist" className="mt-5 mb-4 inline-flex rounded-xl bg-sage-200/60 p-1 text-sm font-semibold">
        {(
          [
            ["open", "Em aberto"],
            ["history", "Histórico"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn("rounded-lg px-4 py-1.5", tab === k ? "bg-white shadow-soft" : "text-sage-600")}
          >
            {l}
          </button>
        ))}
      </div>

      {followUp && (
        <div role="status" className="mb-4 flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm text-brand-900">
            <strong>{followUp.title}</strong> — falta avisar {followUp.name} pelo WhatsApp.
          </p>
          <div className="flex gap-2">
            <ButtonLink href={followUp.href} external size="sm" onClick={() => setFollowUp(null)}>
              <WhatsAppIcon size={16} /> {followUp.label}
            </ButtonLink>
            <Button size="sm" variant="ghost" onClick={() => setFollowUp(null)} aria-label="Dispensar aviso">
              <X size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <Loader2 className="mx-auto mt-10 animate-spin text-brand-700" aria-label="Carregando" />
      ) : items.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-sage-600">
          {tab === "open" ? "Nenhuma solicitação em aberto. 🎉" : "Nada no histórico ainda."}
        </p>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {items.map((r) => (
            <li key={r.id}>
              <RequestCard req={r} conflict={conflicts.has(r.id)} onChanged={load} onFollowUp={setFollowUp} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RequestCard({
  req: r,
  conflict,
  onChanged,
  onFollowUp,
}: {
  req: BookingRequest;
  conflict: boolean;
  onChanged: () => void;
  onFollowUp: (f: FollowUp) => void;
}) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<null | "other">(null);
  const setWa = (title: string) => (w: { href: string; label: string }) => onFollowUp({ ...w, title, name: r.name });
  const isOpen = r.status === "pending" || r.status === "suggested";
  const proposed = r.suggested_start ?? r.slot_start;

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) =>
    start(async () => {
      const res = await fn();
      toast(res.ok, res.message ?? (res.ok ? "Feito." : "Erro."));
      if (res.ok) {
        after?.();
        onChanged();
      }
    });

  const approve = () =>
    run(
      () => approveRequest({ id: r.id }),
      () => proposed && setWa("Consulta confirmada")({ href: waConfirm({ name: r.name, phone: r.phone, start: proposed, service: r.service }), label: "Enviar confirmação no WhatsApp" }),
    );

  return (
    <article className={cn("rounded-2xl border bg-white p-4 shadow-soft sm:p-5", conflict ? "border-red-200" : "border-sage-200")}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-sans text-lg font-bold">{r.name}</h2>
          <p className="text-sm text-sage-600">
            {formatPhone(r.phone)}
            {r.email && ` · ${r.email}`}
          </p>
        </div>
        <StatusBadge status={r.status} />
      </header>

      <dl className="mt-3 grid gap-1.5 text-sm">
        <div className="flex items-center gap-2">
          <MessageSquare size={16} className="text-brand-700" aria-hidden="true" />
          <dt className="sr-only">Atendimento</dt>
          <dd>{serviceName(r.service)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <CalendarClock size={16} className="text-brand-700" aria-hidden="true" />
          <dt className="sr-only">Horário pedido</dt>
          <dd className="first-letter:uppercase">
            {r.slot_start ? formatDateTimeLong(r.slot_start) : <em>Sem horário — quer ser contatado</em>}
          </dd>
        </div>
        {r.suggested_start && (
          <div className="flex items-center gap-2 text-sky-900">
            <RefreshCcw size={16} aria-hidden="true" />
            <dt className="sr-only">Horário sugerido</dt>
            <dd>Sugerido: {formatDateTimeLong(r.suggested_start)}</dd>
          </div>
        )}
        <div className="flex items-center gap-2 text-sage-600">
          <Clock4 size={16} aria-hidden="true" />
          <dt className="sr-only">Recebida em</dt>
          <dd>Recebida {formatDateTimeLong(r.created_at)}</dd>
        </div>
      </dl>
      {r.notes && <p className="mt-3 rounded-xl bg-sage-50 px-3 py-2 text-sm text-ink-soft">“{r.notes}”</p>}
      {conflict && (
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
          Este horário já foi ocupado por outra consulta. Sugira outro horário.
        </p>
      )}

      {isOpen && (
        <div className="mt-4 flex flex-wrap gap-2">
          {proposed && !conflict && (
            <Button size="sm" onClick={approve} disabled={pending}>
              {pending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
              Aprovar {r.suggested_start ? "sugerido" : formatTime(proposed)}
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => setMode(mode === "other" ? null : "other")} disabled={pending}>
            <RefreshCcw size={16} aria-hidden="true" /> Outro horário
          </Button>
          {!r.slot_start && (
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() =>
                run(
                  () => decideRequest({ id: r.id, status: "contacted" }),
                  () => setWa("Marcado como contatado")({ href: waContact({ name: r.name, phone: r.phone }), label: "Abrir conversa no WhatsApp" }),
                )
              }
            >
              <PhoneCall size={16} aria-hidden="true" /> Marcar contatado
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="text-red-700"
            disabled={pending}
            onClick={() =>
              confirm("Recusar esta solicitação?") &&
              run(
                () => decideRequest({ id: r.id, status: "rejected" }),
                () => setWa("Solicitação recusada")({ href: waReject({ name: r.name, phone: r.phone }), label: "Avisar no WhatsApp" }),
              )
            }
          >
            <X size={16} aria-hidden="true" /> Recusar
          </Button>
          <ButtonLink href={waContact({ name: r.name, phone: r.phone })} external size="sm" variant="ghost">
            <WhatsAppIcon size={16} /> Conversar
          </ButtonLink>
        </div>
      )}

      {!isOpen && (
        <div className="mt-4 flex justify-end">
          <Button
            size="sm"
            variant="ghost"
            className="text-sage-600"
            disabled={pending}
            onClick={() => confirm("Excluir definitivamente os dados desta solicitação?") && run(() => deleteRequest(r.id))}
          >
            <Trash2 size={16} aria-hidden="true" /> Excluir dados
          </Button>
        </div>
      )}

      {mode === "other" && isOpen && (
        <OtherSlotForm
          defaultDate={proposed ? dateKeyOf(proposed) : todayKey()}
          defaultTime={proposed ? formatTime(proposed) : "09:00"}
          pending={pending}
          onSuggest={(date, time) =>
            run(
              () => suggestRequest({ id: r.id, date, start: time }),
              () => {
                setMode(null);
                const iso = spToIso(date, time);
                setWa("Sugestão registrada")({ href: waSuggest({ name: r.name, phone: r.phone, start: iso }), label: "Enviar sugestão no WhatsApp" });
              },
            )
          }
          onApprove={(date, time, end) =>
            run(
              () => approveRequest({ id: r.id, date, start: time, end }),
              () => {
                setMode(null);
                const iso = spToIso(date, time);
                setWa("Consulta confirmada")({ href: waConfirm({ name: r.name, phone: r.phone, start: iso, service: r.service }), label: "Enviar confirmação no WhatsApp" });
              },
            )
          }
        />
      )}
    </article>
  );
}

function OtherSlotForm({
  defaultDate,
  defaultTime,
  pending,
  onSuggest,
  onApprove,
}: {
  defaultDate: string;
  defaultTime: string;
  pending: boolean;
  onSuggest: (date: string, time: string) => void;
  onApprove: (date: string, time: string, end: string) => void;
}) {
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState(defaultTime);
  const [end, setEnd] = useState(() => {
    const [h, m] = defaultTime.split(":").map(Number);
    const t = h * 60 + m + 30;
    return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  });
  return (
    <div className="mt-4 rounded-2xl bg-sage-50 p-3">
      <div className="grid grid-cols-3 gap-2">
        <label className="text-xs font-semibold">
          Data
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </label>
        <label className="text-xs font-semibold">
          Início
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputClass} />
        </label>
        <label className="text-xs font-semibold">
          Fim
          <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={inputClass} />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={pending} onClick={() => onSuggest(date, time)}>
          Sugerir ao paciente
        </Button>
        <Button size="sm" disabled={pending} onClick={() => onApprove(date, time, end)}>
          Aprovar neste horário
        </Button>
      </div>
      <p className="mt-2 text-xs text-sage-600">
        “Sugerir” só registra a proposta; “Aprovar” já confirma a consulta (use quando o paciente já concordou).
      </p>
    </div>
  );
}
