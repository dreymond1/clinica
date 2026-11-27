"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { addDays, type DateKey } from "@/lib/time";

export type SlotStatus = "available" | "unavailable" | "pending";
export type PublicSlot = { slot_start: string; slot_end: string; status: SlotStatus };

/**
 * Busca os status da semana e se mantém atualizado em tempo real.
 * O aviso chega pelo canal Broadcast "agenda-public" (sem dados pessoais);
 * ao recebê-lo, buscamos de novo a função pública get_public_slots().
 */
export function usePublicSlots(weekStart: DateKey) {
  const [slots, setSlots] = useState<PublicSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [live, setLive] = useState(false);
  const weekRef = useRef(weekStart);
  const reqId = useRef(0);

  const load = useCallback(async (silent = false) => {
    const id = ++reqId.current;
    const from = weekRef.current;
    if (!silent) setLoading(true);
    const { data, error } = await getBrowserSupabase().rpc("get_public_slots", {
      p_from: from,
      p_to: addDays(from, 6),
    });
    if (id !== reqId.current) return; // resposta antiga
    setError(Boolean(error));
    if (!error) setSlots((data ?? []) as PublicSlot[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    weekRef.current = weekStart;
    load();
  }, [weekStart, load]);

  useEffect(() => {
    const supabase = getBrowserSupabase();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => load(true), 250);
    };
    const channel = supabase
      .channel("agenda-public")
      .on("broadcast", { event: "agenda_changed" }, refresh)
      .subscribe((status: string) => setLive(status === "SUBSCRIBED"));

    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    // Rede de segurança: atualiza a cada 2 min mesmo sem aviso
    const interval = setInterval(refresh, 120_000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [load]);

  return { slots, loading, error, live, reload: load };
}
