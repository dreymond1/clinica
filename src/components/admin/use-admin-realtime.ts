"use client";

import { useEffect, useRef } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getBrowserSupabase, withRealtimeAuth } from "@/lib/supabase/client";

export type ChangePayload = { eventType: string; table: string; new: Record<string, unknown> };

/**
 * Assina mudanças (postgres_changes) nas tabelas indicadas, autenticado como o admin logado.
 * O Realtime aplica RLS: só administradores recebem eventos.
 */
export function useAdminRealtime(name: string, tables: string[], onChange: (p: ChangePayload) => void) {
  const cb = useRef(onChange);
  useEffect(() => {
    cb.current = onChange;
  }, [onChange]);
  const key = tables.join(",");

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let cancelled = false;
    withRealtimeAuth().then((sb) => {
      if (cancelled) return;
      let ch = sb.channel(name);
      for (const table of key.split(",")) {
        ch = ch.on("postgres_changes", { event: "*", schema: "public", table }, (p: ChangePayload) => cb.current(p));
      }
      channel = ch.subscribe();
    });
    return () => {
      cancelled = true;
      if (channel) getBrowserSupabase().removeChannel(channel);
    };
  }, [name, key]);
}
