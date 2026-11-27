"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Inbox, Lock, Loader2, Plus } from "lucide-react";
import { serviceName } from "@/config/site";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useAdminRealtime } from "./use-admin-realtime";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  addDays,
  dateKeyOf,
  formatDayLong,
  formatDayShort,
  formatRange,
  formatTime,
  spToIso,
  todayKey,
  weekDays,
  weekStart,
  type DateKey,
} from "@/lib/time";
import { AppointmentModal, type AppointmentDraft } from "./appointment-modal";
import { overlaps, parseRange, type Appointment, type BookingRequest, type GridSlot, type TimeBlock } from "./types";

type Cell = {
  key: string;
  start: Date;
  end: Date;
  inGrid: boolean;
  appointment?: Appointment;
  continuation?: boolean;
  block?: TimeBlock;
  requests: BookingRequest[];
};

export function AdminAgenda() {
  const [view, setView] = useState<"week" | "day">("week");
  const [anchor, setAnchor] = useState<DateKey>(todayKey());
  const [draft, setDraft] = useState<AppointmentDraft | null>(null);
  const [data, setData] = useState<{
    grid: GridSlot[];
    appointments: Appointment[];
    blocks: TimeBlock[];
    requests: BookingRequest[];
  }>({ grid: [], appointments: [], blocks: [], requests: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // No celular, começa na visão diária
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) setView("day");
  }, []);

  const from = view === "week" ? weekStart(anchor) : anchor;
  const to = view === "week" ? addDays(from, 6) : anchor;

  const load = useCallback(async () => {
    const sb = getBrowserSupabase();
    const range = `[${spToIso(from, "00:00")},${spToIso(addDays(to, 1), "00:00")})`;
    const [g, a, b, r] = await Promise.all([
      sb.rpc("admin_slot_grid", { p_from: from, p_to: to }),
      sb.from("appointments").select("*").eq("status", "confirmed").filter("period", "ov", range),
      sb.from("time_blocks").select("*").filter("period", "ov", range),
      sb
        .from("booking_requests")
        .select("*")
        .in("status", ["pending", "suggested"])
        .gte("slot_start", spToIso(from, "00:00"))
        .lt("slot_start", spToIso(addDays(to, 1), "00:00")),
    ]);
    const err = g.error || a.error || b.error || r.error;
    setError(err ? err.message : null);
    if (!err) {
      setData({
        grid: (g.data ?? []) as GridSlot[],
        appointments: (a.data ?? []) as Appointment[],
        blocks: (b.data ?? []) as TimeBlock[],
        requests: (r.data ?? []) as BookingRequest[],
      });
    }
    setLoading(false);
  }, [from, to]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  // Tempo real (RLS: só admins recebem)
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onChange = useCallback(() => {
    clearTimeout(debounce.current);
    debounce.current = setTimeout(load, 250);
  }, [load]);
  useAdminRealtime("admin-agenda", ["appointments", "booking_requests", "time_blocks"], onChange);

  const cellsByDay = useMemo(() => buildCells(data, from, to), [data, from, to]);
  const days = view === "week" ? weekDays(from).filter((d, i) => i < 6 || (cellsByDay.get(d)?.length ?? 0) > 0) : [anchor];

  const step = (dir: number) => setAnchor((a) => addDays(a, dir * (view === "week" ? 7 : 1)));

  const stats = {
    confirmed: data.appointments.length,
    pending: data.requests.filter((r) => r.status === "pending").length,
  };

  const openCell = (c: Cell) => {
    if (c.appointment) return setDraft({ appointment: c.appointment });
    if (c.block) return;
    setDraft({ date: dateKeyOf(c.start), start: formatTime(c.start), end: formatTime(c.end) });
  };

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium sm:text-3xl">Agenda</h1>
          <p className="mt-1 text-sm text-sage-600">
            {stats.confirmed} consulta(s) confirmada(s) · {stats.pending} solicitação(ões) pendente(s) neste período
          </p>
        </div>
        <Button
          onClick={() => setDraft({ date: anchor < todayKey() ? todayKey() : anchor, start: "09:00", end: "09:30" })}
          className="self-start sm:self-auto"
        >
          <Plus size={18} aria-hidden="true" /> Nova consulta
        </Button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button onClick={() => step(-1)} aria-label="Anterior" className="grid size-10 place-items-center rounded-xl border border-sage-200 bg-white hover:bg-sage-100">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button onClick={() => setAnchor(todayKey())} className="h-10 rounded-xl border border-sage-200 bg-white px-3 text-sm font-semibold hover:bg-sage-100">
            Hoje
          </button>
          <button onClick={() => step(1)} aria-label="Próximo" className="grid size-10 place-items-center rounded-xl border border-sage-200 bg-white hover:bg-sage-100">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
        <p className="order-last basis-full px-1 font-semibold first-letter:uppercase sm:order-none sm:min-w-0 sm:flex-1 sm:basis-auto sm:px-2" aria-live="polite">
          {view === "week" ? formatRange(from, to) : formatDayLong(anchor)}
        </p>
        <div role="group" aria-label="Visualização" className="flex rounded-xl bg-sage-200/60 p-1 text-sm font-semibold">
          {(["day", "week"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn("rounded-lg px-3 py-1.5", view === v ? "bg-white shadow-soft" : "text-sage-600")}
            >
              {v === "day" ? "Dia" : "Semana"}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">Erro ao carregar: {error}</p>}

      <div className="relative">
        {loading && (
          <div className="absolute inset-0 z-10 grid place-items-start justify-center bg-sage-50/60 pt-10" role="status">
            <Loader2 className="animate-spin text-brand-700" aria-label="Carregando" />
          </div>
        )}
        <div
          className={cn("grid gap-3", view === "week" && "overflow-x-auto")}
          style={view === "week" ? { gridTemplateColumns: `repeat(${days.length}, minmax(9.5rem, 1fr))` } : undefined}
        >
          {days.map((d) => (
            <section key={d} aria-label={formatDayLong(d)} className="min-w-0">
              {view === "week" && (
                <button
                  onClick={() => {
                    setAnchor(d);
                    setView("day");
                  }}
                  className={cn(
                    "mb-2 w-full rounded-xl py-2 text-center text-sm font-semibold capitalize hover:bg-white",
                    d === todayKey() ? "bg-brand-700 text-white hover:bg-brand-800" : "text-ink",
                  )}
                >
                  {formatDayShort(d)}
                </button>
              )}
              <ul className="space-y-1.5">
                {(cellsByDay.get(d) ?? []).map((c) => (
                  <li key={c.key}>
                    <CellView cell={c} compact={view === "week"} onOpen={() => openCell(c)} />
                  </li>
                ))}
                {(cellsByDay.get(d)?.length ?? 0) === 0 && (
                  <li className="rounded-xl bg-white/60 px-3 py-4 text-center text-sm text-sage-600">Sem expediente</li>
                )}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <AppointmentModal draft={draft} onClose={() => setDraft(null)} onSaved={load} />
    </div>
  );
}

function CellView({ cell: c, compact, onOpen }: { cell: Cell; compact: boolean; onOpen: () => void }) {
  const time = `${formatTime(c.start)}${compact ? "" : `–${formatTime(c.end)}`}`;
  if (c.appointment) {
    return (
      <button
        onClick={onOpen}
        className={cn(
          "w-full rounded-xl border-l-4 border-brand-700 bg-brand-50 px-3 py-2 text-left hover:bg-brand-100",
          c.continuation && "border-brand-300 bg-brand-50/50 py-1",
        )}
      >
        {c.continuation ? (
          <span className="text-xs text-brand-800">{formatTime(c.start)} · ↳ {c.appointment.patient_name}</span>
        ) : (
          <>
            <span className="block text-xs font-semibold text-brand-800">{time} · Confirmada</span>
            <span className="block truncate font-semibold text-ink">{c.appointment.patient_name}</span>
            {c.appointment.service && <span className="block truncate text-xs text-sage-600">{serviceName(c.appointment.service)}</span>}
          </>
        )}
      </button>
    );
  }
  if (c.block) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-[repeating-linear-gradient(135deg,var(--color-sage-100),var(--color-sage-100)_6px,var(--color-sage-200)_6px,var(--color-sage-200)_12px)] px-3 py-2 text-sm text-sage-700">
        <Lock size={14} aria-hidden="true" />
        <span className="truncate">
          {formatTime(c.start)} · {c.block.reason || "Bloqueado"}
        </span>
      </div>
    );
  }
  return (
    <div className="flex gap-1">
      <button
        onClick={onOpen}
        className="group flex min-w-0 flex-1 items-center justify-between rounded-xl border border-dashed border-sage-300 bg-white px-3 py-2 text-sm text-sage-600 hover:border-brand-600 hover:text-brand-800"
        aria-label={`${formatTime(c.start)} livre — criar consulta`}
      >
        <span>{time}</span>
        <Plus size={14} aria-hidden="true" className="opacity-0 group-hover:opacity-100" />
      </button>
      {c.requests.length > 0 && (
        <Link
          href="/admin/solicitacoes"
          className="flex items-center gap-1 rounded-xl bg-amber-100 px-2 text-xs font-bold text-amber-900 hover:bg-amber-200"
          title={c.requests.map((r) => r.name).join(", ")}
          aria-label={`${c.requests.length} solicitação(ões) para ${formatTime(c.start)}`}
        >
          <Inbox size={14} aria-hidden="true" />
          {c.requests.length}
        </Link>
      )}
    </div>
  );
}

function buildCells(
  data: { grid: GridSlot[]; appointments: Appointment[]; blocks: TimeBlock[]; requests: BookingRequest[] },
  from: DateKey,
  to: DateKey,
) {
  const apps = data.appointments.map((a) => ({ a, ...parseRange(a.period) }));
  const blocks = data.blocks.map((b) => ({ b, ...parseRange(b.period) }));
  const reqs = data.requests.filter((r) => r.slot_start && r.slot_end && r.status === "pending");
  const seenApps = new Set<string>();
  const map = new Map<DateKey, Cell[]>();
  const push = (c: Cell) => {
    const k = dateKeyOf(c.start);
    if (k < from || k > to) return;
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(c);
  };

  for (const s of data.grid) {
    const start = new Date(s.slot_start);
    const end = new Date(s.slot_end);
    const app = apps.find((x) => overlaps(x.start, x.end, start, end));
    const block = blocks.find((x) => overlaps(x.start, x.end, start, end));
    const cell: Cell = {
      key: s.slot_start,
      start,
      end,
      inGrid: true,
      requests: reqs.filter((r) => overlaps(new Date(r.slot_start!), new Date(r.slot_end!), start, end)),
    };
    if (app) {
      cell.appointment = app.a;
      cell.continuation = seenApps.has(app.a.id);
      if (!cell.continuation) {
        cell.start = app.start;
        cell.end = app.end;
      }
      seenApps.add(app.a.id);
    } else if (block) {
      cell.block = block.b;
    }
    push(cell);
  }
  // Consultas fora da grade (ex.: encaixe às 18h30)
  for (const x of apps) {
    if (!seenApps.has(x.a.id)) push({ key: x.a.id, start: x.start, end: x.end, inGrid: false, appointment: x.a, requests: [] });
  }
  for (const list of map.values()) list.sort((a, b) => a.start.getTime() - b.start.getTime());
  return map;
}
