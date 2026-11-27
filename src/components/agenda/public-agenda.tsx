"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarSearch, ChevronLeft, ChevronRight, Loader2, PhoneCall, Radio } from "lucide-react";
import { whatsappLink } from "@/config/site";
import { Button, ButtonLink } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { cn } from "@/lib/cn";
import {
  addDays,
  dateKeyOf,
  formatDayLong,
  formatDayShort,
  formatRange,
  formatTime,
  todayKey,
  weekDays,
  weekStart,
  type DateKey,
} from "@/lib/time";
import { InterestDialog } from "./interest-dialog";
import { usePublicSlots, type PublicSlot, type SlotStatus } from "./use-public-slots";

const MAX_WEEKS_AHEAD = 9;

const STATUS_LABEL: Record<SlotStatus, string> = {
  available: "Disponível",
  pending: "Em análise",
  unavailable: "Indisponível",
};

export function PublicAgenda() {
  const thisWeek = useMemo(() => weekStart(todayKey()), []);
  const [week, setWeek] = useState<DateKey>(thisWeek);
  const [selectedDay, setSelectedDay] = useState<DateKey | null>(null);
  const [dialog, setDialog] = useState<{ open: boolean; slot: PublicSlot | null }>({ open: false, slot: null });
  const { slots, loading, error, live } = usePublicSlots(week);

  const byDay = useMemo(() => {
    const map = new Map<DateKey, PublicSlot[]>();
    for (const s of slots) {
      const k = dateKeyOf(s.slot_start);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(s);
    }
    return map;
  }, [slots]);

  // Dias exibidos: segunda a sábado + domingo apenas se houver expediente
  const days = weekDays(week).filter((d, i) => i < 6 || byDay.has(d));
  const firstWithAvailability =
    days.find((d) => byDay.get(d)?.some((s) => s.status !== "unavailable")) ?? days[0];
  const activeDay = selectedDay && days.includes(selectedDay) ? selectedDay : firstWithAvailability;

  const weekIndex = Math.round((Date.parse(week) - Date.parse(thisWeek)) / (7 * 86400000));
  const canPrev = weekIndex > 0;
  const canNext = weekIndex < MAX_WEEKS_AHEAD;
  const changeWeek = (delta: number) => {
    setSelectedDay(null);
    setWeek((w) => addDays(w, delta * 7));
  };

  const availableCount = slots.filter((s) => s.status === "available").length;

  // Se a semana atual não tem mais horários livres, abre direto na próxima (uma única vez)
  const autoAdvanced = useRef(false);
  useEffect(() => {
    if (loading || error || autoAdvanced.current) return;
    autoAdvanced.current = true;
    if (week === thisWeek && slots.length > 0 && availableCount === 0) setWeek(addDays(thisWeek, 7));
  }, [loading, error, week, thisWeek, slots.length, availableCount]);

  // Mantém o dia selecionado visível na faixa de dias (celular)
  const chipsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = chipsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    const box = chipsRef.current?.parentElement;
    if (el && box) box.scrollTo({ left: el.offsetLeft - 16, behavior: "smooth" });
  }, [activeDay, slots]);

  const openSlot = (slot: PublicSlot) => setDialog({ open: true, slot });

  return (
    <div className="rounded-[1.75rem] border border-sage-200 bg-white p-4 shadow-soft sm:p-6 lg:p-8">
      {/* Navegação da semana */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => changeWeek(-1)}
            disabled={!canPrev}
            aria-label="Semana anterior"
            className="grid size-11 place-items-center rounded-xl border border-sage-200 text-ink hover:bg-sage-50 disabled:opacity-40"
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <p className="min-w-0 flex-1 text-center font-serif text-lg font-medium sm:min-w-56 sm:text-xl" aria-live="polite">
            {formatRange(week, addDays(week, 6))}
          </p>
          <button
            type="button"
            onClick={() => changeWeek(1)}
            disabled={!canNext}
            aria-label="Próxima semana"
            className="grid size-11 place-items-center rounded-xl border border-sage-200 text-ink hover:bg-sage-50 disabled:opacity-40"
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-sage-600">
          <Legend status="available" />
          <Legend status="pending" />
          <Legend status="unavailable" />
          <span
            className={cn("inline-flex items-center gap-1.5 text-xs font-medium", live ? "text-brand-700" : "text-sage-500")}
            title={live ? "Atualização automática ativa" : "Conectando…"}
          >
            <Radio size={14} aria-hidden="true" className={live ? "animate-pulse" : ""} />
            {live ? "Ao vivo" : "Conectando"}
          </span>
        </div>
      </div>

      {/* Seletor de dia (celular) */}
      <div className="-mx-4 mt-5 overflow-x-auto px-4 pb-1 md:hidden">
        <div ref={chipsRef} role="tablist" aria-label="Dias da semana" className="flex gap-2">
          {days.map((d) => {
            const daySlots = byDay.get(d) ?? [];
            const free = daySlots.filter((s) => s.status === "available").length;
            const active = d === activeDay;
            return (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="agenda-day-panel"
                onClick={() => setSelectedDay(d)}
                className={cn(
                  "flex min-w-[4.5rem] flex-col items-center rounded-2xl border px-3 py-2.5 text-sm transition-colors",
                  active ? "border-brand-700 bg-brand-700 text-white" : "border-sage-200 bg-cream text-ink",
                )}
              >
                <span className="font-semibold capitalize">{formatDayShort(d).split(" ")[0]}</span>
                <span className={cn("text-xs", active ? "text-brand-50" : "text-sage-600")}>
                  {formatDayShort(d).split(" ")[1]}
                </span>
                <span className={cn("mt-1 text-[0.7rem] font-medium", active ? "text-white" : free ? "text-brand-700" : "text-sage-500")}>
                  {free ? `${free} livres` : "—"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo */}
      <div className="relative mt-5 min-h-48">
        {loading && (
          <div className="absolute inset-0 z-10 grid place-items-center rounded-2xl bg-white/70" role="status">
            <Loader2 className="animate-spin text-brand-700" aria-hidden="true" />
            <span className="sr-only">Carregando horários…</span>
          </div>
        )}
        {error && !loading ? (
          <div className="rounded-2xl bg-sage-50 p-6 text-center text-sage-600">
            Não foi possível carregar a agenda agora. Fale com a gente pelo WhatsApp.
          </div>
        ) : (
          <>
            {/* Celular: um dia por vez */}
            <div id="agenda-day-panel" role="tabpanel" className="md:hidden">
              <p className="mb-3 font-semibold first-letter:uppercase">{formatDayLong(activeDay)}</p>
              <SlotList slots={byDay.get(activeDay) ?? []} onPick={openSlot} columns="grid-cols-3" />
            </div>
            {/* Desktop: semana inteira */}
            <div
              className="hidden gap-3 md:grid"
              style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
            >
              {days.map((d) => (
                <div key={d}>
                  <p
                    className={cn(
                      "mb-3 rounded-xl py-2 text-center text-sm font-semibold capitalize",
                      d === todayKey() ? "bg-brand-50 text-brand-800" : "text-ink",
                    )}
                  >
                    {formatDayShort(d)}
                  </p>
                  <SlotList slots={byDay.get(d) ?? []} onPick={openSlot} columns="grid-cols-1" />
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {!loading && !error && availableCount === 0 && (
        <p className="mt-4 rounded-xl bg-sage-50 px-4 py-3 text-center text-sm text-sage-600">
          Nenhum horário livre nesta semana. Veja a próxima semana ou peça para ser contatado.
        </p>
      )}

      <div className="mt-6 flex flex-col items-start gap-4 border-t border-sage-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <CalendarSearch className="mt-0.5 shrink-0 text-brand-700" aria-hidden="true" />
          <p className="text-sm text-ink-soft">
            <strong className="text-ink">Não achou um horário bom?</strong> Deixe seu contato e a gente encontra um
            horário com você.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button variant="outline" onClick={() => setDialog({ open: true, slot: null })}>
            <PhoneCall size={18} aria-hidden="true" /> Quero ser contatado
          </Button>
          <ButtonLink href={whatsappLink()} external variant="ghost">
            <WhatsAppIcon size={18} /> WhatsApp
          </ButtonLink>
        </div>
      </div>

      <InterestDialog
        open={dialog.open}
        slotStart={dialog.slot?.slot_start ?? null}
        slotPending={dialog.slot?.status === "pending"}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
      />
    </div>
  );
}

function Legend({ status }: { status: SlotStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={cn("size-3 rounded-full border", dotClass[status])} />
      {STATUS_LABEL[status]}
    </span>
  );
}

const dotClass: Record<SlotStatus, string> = {
  available: "border-brand-600 bg-brand-100",
  pending: "border-amber-500 bg-amber-100",
  unavailable: "border-sage-300 bg-sage-100",
};

function SlotList({
  slots,
  onPick,
  columns,
}: {
  slots: PublicSlot[];
  onPick: (s: PublicSlot) => void;
  columns: string;
}) {
  if (slots.length === 0) {
    return <p className="rounded-xl bg-sage-50 px-3 py-4 text-center text-sm text-sage-600">Sem atendimento</p>;
  }
  return (
    <ul className={cn("grid gap-2", columns)}>
      {slots.map((s) => {
        const time = formatTime(s.slot_start);
        const label = `${formatDayLong(dateKeyOf(s.slot_start))}, ${time}: ${STATUS_LABEL[s.status]}`;
        return (
          <li key={s.slot_start}>
            <button
              type="button"
              disabled={s.status === "unavailable"}
              onClick={() => onPick(s)}
              aria-label={s.status === "unavailable" ? label : `${label}. Solicitar este horário`}
              className={cn(
                "flex w-full flex-col items-center rounded-xl border px-2 py-2 text-sm font-semibold transition-all duration-150",
                s.status === "available" &&
                  "border-brand-200 bg-white text-brand-800 hover:-translate-y-0.5 hover:border-brand-600 hover:bg-brand-50 hover:shadow-soft",
                s.status === "pending" && "border-amber-300 bg-amber-50 text-amber-900 hover:border-amber-500",
                s.status === "unavailable" && "cursor-not-allowed border-transparent bg-sage-100 text-sage-600 line-through",
              )}
            >
              {time}
              {s.status === "pending" && <span className="text-[0.68rem] font-medium no-underline">Em análise</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
