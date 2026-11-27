/**
 * Teste de integração contra o Supabase (local ou de teste) usando a CHAVE ANÔNIMA,
 * exatamente como um visitante/atacante usaria a API REST pública.
 * Requer NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY (ex.: `npx supabase start`).
 * É ignorado automaticamente se o Supabase não estiver acessível.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";

// Carrega .env.local (o Next ignora esse arquivo em modo de teste)
for (const f of [".env.test.local", ".env.local"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

let reachable = false;
let anon: SupabaseClient;

beforeAll(async () => {
  if (!url || !anonKey) return;
  try {
    const r = await fetch(`${url}/rest/v1/`, { headers: { apikey: anonKey } });
    reachable = r.status < 500;
  } catch {
    reachable = false;
  }
  anon = createClient(url, anonKey, { auth: { persistSession: false } });
});

const tables = ["appointments", "booking_requests", "admins", "time_blocks", "working_hours", "clinic_settings"];

describe.runIf(Boolean(url && anonKey))("RLS via API pública (usuário anônimo)", () => {
  it.each(tables)("anon NÃO lê a tabela %s", async (t) => {
    if (!reachable) return;
    const { data, error } = await anon.from(t).select("*").limit(1);
    expect(data ?? []).toHaveLength(0);
    expect(error).not.toBeNull();
  });

  it("anon NÃO cria consultas", async () => {
    if (!reachable) return;
    const { error } = await anon.from("appointments").insert({
      period: "[2030-01-01 10:00-03,2030-01-01 10:30-03)",
      patient_name: "Hacker",
      patient_phone: "5521999999999",
    });
    expect(error).not.toBeNull();
  });

  it("anon NÃO bloqueia horários nem altera expediente", async () => {
    if (!reachable) return;
    const b = await anon.from("time_blocks").insert({ period: "[2030-01-01 00:00-03,2030-01-02 00:00-03)" });
    expect(b.error).not.toBeNull();
    const w = await anon.from("working_hours").update({ end_time: "23:00" }).eq("weekday", 1).select();
    expect(w.data ?? []).toHaveLength(0);
  });

  it("anon NÃO altera nem apaga solicitações", async () => {
    if (!reachable) return;
    const u = await anon.from("booking_requests").update({ status: "approved" }).neq("status", "x").select();
    expect(u.data ?? []).toHaveLength(0);
    const d = await anon.from("booking_requests").delete().neq("status", "x").select();
    expect(d.data ?? []).toHaveLength(0);
  });

  it("anon NÃO insere solicitação direto (só via servidor) nem chama funções restritas", async () => {
    if (!reachable) return;
    const ins = await anon.from("booking_requests").insert({ name: "X", phone: "5521999999999", service: "limpeza", consent: true });
    expect(ins.error).not.toBeNull();
    const rpc = await anon.rpc("submit_booking_request", {
      p_slot_start: null, p_name: "X", p_phone: "5521999999999", p_email: null,
      p_service: "limpeza", p_notes: null, p_consent: true, p_ip_hash: null,
    });
    expect(rpc.error).not.toBeNull();
    const ap = await anon.rpc("approve_request", { p_request_id: "00000000-0000-0000-0000-000000000000" });
    expect(ap.error).not.toBeNull();
  });

  it("anon lê apenas status dos horários, sem dados pessoais", async () => {
    if (!reachable) return;
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await anon.rpc("get_public_slots", { p_from: today, p_to: today });
    expect(error).toBeNull();
    for (const row of data ?? []) {
      expect(Object.keys(row).sort()).toEqual(["slot_end", "slot_start", "status"]);
      expect(["available", "pending", "unavailable"]).toContain(row.status);
    }
  });
});
