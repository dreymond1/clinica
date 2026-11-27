"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { saveSettings, saveWorkingHours } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Field, inputClass, useToast } from "./ui";

type Row = { weekday: number; start: string; end: string };
type Settings = { slot_minutes: number; buffer_minutes: number; booking_horizon_days: number; min_notice_hours: number };

const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function SettingsForm({ initialRows, settings }: { initialRows: Row[]; settings: Settings }) {
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [pending, start] = useTransition();

  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const saveHours = () =>
    start(async () => {
      const res = await saveWorkingHours(rows);
      toast(res.ok, res.message ?? "");
    });

  const saveGeneral = (fd: FormData) =>
    start(async () => {
      const res = await saveSettings({
        slotMinutes: fd.get("slot"),
        bufferMinutes: fd.get("buffer"),
        bookingHorizonDays: fd.get("horizon"),
        minNoticeHours: fd.get("notice"),
      });
      toast(res.ok, res.message ?? "");
    });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-medium sm:text-3xl">Ajustes da agenda</h1>
        <p className="mt-1 text-sm text-sage-600">Mudanças aparecem no site imediatamente. Consultas já marcadas não são alteradas.</p>
      </div>

      <form action={saveGeneral} className="rounded-2xl border border-sage-200 bg-white p-5 shadow-soft">
        <h2 className="font-sans text-lg font-bold">Atendimentos</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Duração (min)" htmlFor="s-slot" hint="Tamanho de cada horário">
            <input id="s-slot" name="slot" type="number" min={10} max={240} step={5} defaultValue={settings.slot_minutes} className={inputClass} />
          </Field>
          <Field label="Intervalo entre (min)" htmlFor="s-buffer" hint="Folga após cada atendimento">
            <input id="s-buffer" name="buffer" type="number" min={0} max={120} step={5} defaultValue={settings.buffer_minutes} className={inputClass} />
          </Field>
          <Field label="Antecedência mínima (h)" htmlFor="s-notice" hint="Para pedidos pelo site">
            <input id="s-notice" name="notice" type="number" min={0} max={168} defaultValue={settings.min_notice_hours} className={inputClass} />
          </Field>
          <Field label="Mostrar até (dias)" htmlFor="s-horizon" hint="Quantos dias à frente">
            <input id="s-horizon" name="horizon" type="number" min={1} max={365} defaultValue={settings.booking_horizon_days} className={inputClass} />
          </Field>
        </div>
        <Button type="submit" className="mt-5" disabled={pending}>
          {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />} Salvar
        </Button>
      </form>

      <section className="rounded-2xl border border-sage-200 bg-white p-5 shadow-soft">
        <h2 className="font-sans text-lg font-bold">Expediente padrão</h2>
        <p className="mt-1 text-sm text-sage-600">Use mais de um intervalo no mesmo dia para criar pausas (ex.: almoço).</p>
        <ul className="mt-4 divide-y divide-sage-100">
          {ORDER.map((wd) => {
            const dayRows = rows.map((r, i) => ({ r, i })).filter((x) => x.r.weekday === wd);
            return (
              <li key={wd} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start">
                <p className="w-28 shrink-0 pt-2 font-semibold">{WEEKDAYS[wd]}</p>
                <div className="flex-1 space-y-2">
                  {dayRows.length === 0 && <p className="pt-2 text-sm text-sage-600">Fechado</p>}
                  {dayRows.map(({ r, i }) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        type="time"
                        aria-label={`${WEEKDAYS[wd]}: início`}
                        value={r.start}
                        onChange={(e) => update(i, { start: e.target.value })}
                        className={`${inputClass} mt-0 w-32`}
                      />
                      <span aria-hidden="true">–</span>
                      <input
                        type="time"
                        aria-label={`${WEEKDAYS[wd]}: fim`}
                        value={r.end}
                        onChange={(e) => update(i, { end: e.target.value })}
                        className={`${inputClass} mt-0 w-32`}
                      />
                      <button
                        type="button"
                        onClick={() => setRows((all) => all.filter((_, j) => j !== i))}
                        aria-label="Remover intervalo"
                        className="grid size-10 place-items-center rounded-xl text-sage-600 hover:bg-sage-100"
                      >
                        <X size={18} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setRows((all) => [...all, { weekday: wd, start: "08:00", end: "12:00" }])}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-brand-700 hover:bg-brand-50"
                  >
                    <Plus size={16} aria-hidden="true" /> Adicionar intervalo
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        <Button className="mt-4" onClick={saveHours} disabled={pending}>
          {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />} Salvar expediente
        </Button>
      </section>
    </div>
  );
}
