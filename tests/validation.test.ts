import { describe, expect, it } from "vitest";
import { normalizePhone, formatPhone } from "@/lib/phone";
import { interestSchema, workingHoursSchema, appointmentSchema } from "@/lib/validation";

describe("telefone", () => {
  it("normaliza formatos comuns para 55 + DDD + número", () => {
    expect(normalizePhone("(21) 99999-8888")).toBe("5521999998888");
    expect(normalizePhone("+55 21 3333-4444")).toBe("552133334444");
    expect(normalizePhone("123")).toBeNull();
    expect(formatPhone("5521999998888")).toBe("(21) 99999-8888");
  });
});

describe("formulário público", () => {
  const ok = { name: "Maria", phone: "21999998888", service: "limpeza", consent: "on" };
  it("aceita dados válidos", () => {
    const r = interestSchema.safeParse(ok);
    expect(r.success).toBe(true);
    expect(r.data?.phone).toBe("5521999998888");
    expect(r.data?.slotStart).toBeNull();
  });
  it("exige consentimento LGPD", () => {
    expect(interestSchema.safeParse({ ...ok, consent: undefined }).success).toBe(false);
  });
  it("rejeita serviço inexistente, e-mail inválido e textos longos", () => {
    expect(interestSchema.safeParse({ ...ok, service: "hack" }).success).toBe(false);
    expect(interestSchema.safeParse({ ...ok, email: "x@" }).success).toBe(false);
    expect(interestSchema.safeParse({ ...ok, notes: "a".repeat(1001) }).success).toBe(false);
    expect(interestSchema.safeParse({ ...ok, slotStart: "não é data" }).success).toBe(false);
  });
});

describe("painel", () => {
  it("rejeita expediente sobreposto", () => {
    expect(
      workingHoursSchema.safeParse([
        { weekday: 1, start: "08:00", end: "12:00" },
        { weekday: 1, start: "11:00", end: "13:00" },
      ]).success,
    ).toBe(false);
  });
  it("rejeita consulta que termina antes de começar", () => {
    expect(
      appointmentSchema.safeParse({ date: "2026-12-01", start: "10:00", end: "09:00", patientName: "Ana", patientPhone: "21999998888" }).success,
    ).toBe(false);
  });
});

import { normalizeSupabaseUrl } from "@/lib/env";
describe("URL do Supabase", () => {
  it("remove sufixos colados por engano", () => {
    expect(normalizeSupabaseUrl("https://abc.supabase.co/rest/v1/")).toBe("https://abc.supabase.co");
    expect(normalizeSupabaseUrl(" https://abc.supabase.co/ ")).toBe("https://abc.supabase.co");
    expect(normalizeSupabaseUrl("https://abc.supabase.co")).toBe("https://abc.supabase.co");
  });
});
