import { describe, expect, it } from "vitest";
import { addDays, dateKeyOf, formatTime, spToIso, todayKey, weekStart, weekday } from "@/lib/time";

describe("datas no fuso America/Sao_Paulo", () => {
  it("calcula a segunda-feira da semana", () => {
    expect(weekStart("2026-11-27")).toBe("2026-11-23"); // sexta → segunda
    expect(weekStart("2026-11-29")).toBe("2026-11-23"); // domingo → segunda anterior
    expect(weekStart("2026-11-23")).toBe("2026-11-23");
  });
  it("soma dias atravessando mês e ano", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(weekday("2026-11-29")).toBe(0);
  });
  it("converte horário local de São Paulo para UTC", () => {
    expect(spToIso("2026-11-30", "08:00")).toBe("2026-11-30T11:00:00.000Z");
  });
  it("usa a data de São Paulo, não a UTC", () => {
    // 01:30 UTC do dia 28 ainda é dia 27 em São Paulo (22:30)
    expect(dateKeyOf("2026-11-28T01:30:00Z")).toBe("2026-11-27");
    expect(todayKey(new Date("2026-11-28T01:30:00Z"))).toBe("2026-11-27");
    expect(formatTime("2026-11-28T01:30:00Z")).toBe("22:30");
  });
});
