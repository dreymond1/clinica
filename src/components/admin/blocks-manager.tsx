"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { CalendarOff, Loader2, Trash2 } from "lucide-react";
import { createBlock, deleteBlock } from "@/actions/admin";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { addDays, formatDateTimeLong, formatDayLong, dateKeyOf, todayKey } from "@/lib/time";
import { Field, inputClass, useToast } from "./ui";
import { parseRange, type TimeBlock } from "./types";

export function BlocksManager() {
  const toast = useToast();
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [allDay, setAllDay] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [formKey, setFormKey] = useState(0);

  const load = useCallback(async () => {
    const { data } = await getBrowserSupabase()
      .from("time_blocks")
      .select("*")
      .filter("period", "ov", `[${new Date().toISOString()},infinity)`)
      .order("period");
    setBlocks((data ?? []) as TimeBlock[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const submit = (fd: FormData) => {
    setError(null);
    start(async () => {
      const startDate = String(fd.get("startDate"));
      const res = await createBlock({
        startDate,
        endDate: String(fd.get("endDate") || startDate),
        allDay,
        startTime: allDay ? undefined : String(fd.get("startTime")),
        endTime: allDay ? undefined : String(fd.get("endTime")),
        reason: String(fd.get("reason") || "") || undefined,
      });
      if (!res.ok) return setError(res.message);
      toast(true, res.message ?? "Bloqueio criado.");
      setFormKey((k) => k + 1);
      load();
    });
  };

  const remove = (id: string) =>
    confirm("Remover este bloqueio?") &&
    start(async () => {
      const res = await deleteBlock(id);
      toast(res.ok, res.message ?? "");
      load();
    });

  const describe = (b: TimeBlock) => {
    const { start, end } = parseRange(b.period);
    if (b.all_day) {
      const first = dateKeyOf(start);
      const last = addDays(dateKeyOf(end), -1);
      return first === last ? formatDayLong(first) : `${formatDayLong(first)} até ${formatDayLong(last)}`;
    }
    return `${formatDateTimeLong(start)} até ${formatDateTimeLong(end)}`;
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_1fr]">
      <div>
        <h1 className="text-2xl font-medium sm:text-3xl">Bloqueios</h1>
        <p className="mt-1 text-sm text-sage-600">Feriados, férias, cursos ou horários avulsos. Aparecem como indisponíveis no site.</p>
        <form key={formKey} action={submit} className="mt-5 space-y-4 rounded-2xl border border-sage-200 bg-white p-5 shadow-soft">
          <fieldset>
            <legend className="text-sm font-semibold">Tipo</legend>
            <div className="mt-2 flex gap-2">
              {[
                [true, "Dia(s) inteiro(s)"],
                [false, "Intervalo de horário"],
              ].map(([v, l]) => (
                <label key={String(v)} className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl border border-sage-200 px-3 py-2 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
                  <input type="radio" name="kind" checked={allDay === v} onChange={() => setAllDay(v as boolean)} className="accent-brand-700" />
                  {l as string}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <Field label="De" htmlFor="b-start">
              <input id="b-start" name="startDate" type="date" required defaultValue={todayKey()} className={inputClass} />
            </Field>
            <Field label="Até" htmlFor="b-end">
              <input id="b-end" name="endDate" type="date" defaultValue={todayKey()} className={inputClass} />
            </Field>
          </div>
          {!allDay && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Hora inicial" htmlFor="b-st">
                <input id="b-st" name="startTime" type="time" required defaultValue="13:00" className={inputClass} />
              </Field>
              <Field label="Hora final" htmlFor="b-et">
                <input id="b-et" name="endTime" type="time" required defaultValue="18:00" className={inputClass} />
              </Field>
            </div>
          )}
          <Field label="Motivo (só você vê)" htmlFor="b-reason">
            <input id="b-reason" name="reason" maxLength={200} placeholder="Ex.: Feriado, férias…" className={inputClass} />
          </Field>
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />} Criar bloqueio
          </Button>
        </form>
      </div>

      <div>
        <h2 className="font-sans text-lg font-bold">Próximos bloqueios</h2>
        {blocks.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-white p-6 text-center text-sage-600">Nenhum bloqueio futuro.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {blocks.map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-2xl border border-sage-200 bg-white p-4">
                <CalendarOff className="shrink-0 text-sage-500" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold first-letter:uppercase">{describe(b)}</p>
                  {b.reason && <p className="text-sm text-sage-600">{b.reason}</p>}
                </div>
                <Button size="sm" variant="ghost" onClick={() => remove(b.id)} aria-label="Remover bloqueio" className="text-red-700">
                  <Trash2 size={16} aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
