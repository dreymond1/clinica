import { z } from "zod";
import { serviceSlugs } from "@/config/site";
import { normalizePhone } from "@/lib/phone";

const trimmed = (max: number) => z.string().trim().max(max);

export const phoneSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Informe um WhatsApp válido com DDD." });
      return z.NEVER;
    }
    return n;
  });

/** Formulário público "Manifestar interesse" */
export const interestSchema = z.object({
  slotStart: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || !Number.isNaN(Date.parse(v)), "Horário inválido."),
  name: trimmed(120).min(2, "Informe seu nome."),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || z.email().safeParse(v).success, "E-mail inválido."),
  service: z.enum(serviceSlugs, { message: "Escolha o tipo de atendimento." }),
  notes: trimmed(1000).optional().transform((v) => (v ? v : null)),
  consent: z.literal("on", { message: "É preciso aceitar a política de privacidade." }),
});

export type InterestInput = z.input<typeof interestSchema>;

/* ---------------- Painel ---------------- */

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.");
const timeHM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida.");

export const appointmentSchema = z
  .object({
    id: z.uuid().optional(),
    date: dateKey,
    start: timeHM,
    end: timeHM,
    patientName: trimmed(120).min(2, "Informe o nome."),
    patientPhone: phoneSchema,
    patientEmail: z
      .string()
      .trim()
      .max(200)
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || z.email().safeParse(v).success, "E-mail inválido."),
    service: z.enum(serviceSlugs).optional().nullable(),
    notes: trimmed(1000).optional().transform((v) => (v ? v : null)),
    source: z.enum(["site", "phone", "whatsapp", "presencial", "other"]).default("phone"),
  })
  .refine((v) => v.end > v.start, { message: "O fim deve ser depois do início.", path: ["end"] });

export const blockSchema = z
  .object({
    startDate: dateKey,
    endDate: dateKey,
    allDay: z.boolean(),
    startTime: timeHM.optional(),
    endTime: timeHM.optional(),
    reason: trimmed(200).optional(),
  })
  .refine((v) => v.endDate >= v.startDate, { message: "Data final antes da inicial.", path: ["endDate"] })
  .refine((v) => v.allDay || (v.startTime && v.endTime), { message: "Informe os horários.", path: ["startTime"] })
  .refine((v) => v.allDay || v.startDate !== v.endDate || (v.endTime ?? "") > (v.startTime ?? ""), {
    message: "O fim deve ser depois do início.",
    path: ["endTime"],
  });

export const settingsSchema = z.object({
  slotMinutes: z.coerce.number().int().min(10).max(240),
  bufferMinutes: z.coerce.number().int().min(0).max(120),
  bookingHorizonDays: z.coerce.number().int().min(1).max(365),
  minNoticeHours: z.coerce.number().int().min(0).max(168),
});

export const workingHoursSchema = z
  .array(
    z
      .object({ weekday: z.number().int().min(0).max(6), start: timeHM, end: timeHM })
      .refine((v) => v.end > v.start, { message: "Intervalo inválido." }),
  )
  .max(50)
  .superRefine((rows, ctx) => {
    for (let i = 0; i < rows.length; i++)
      for (let j = i + 1; j < rows.length; j++) {
        const a = rows[i];
        const b = rows[j];
        if (a.weekday === b.weekday && a.start < b.end && b.start < a.end)
          ctx.addIssue({ code: "custom", message: "Há intervalos sobrepostos no mesmo dia." });
      }
  });

export const uuidSchema = z.uuid();

export function firstError(err: z.ZodError) {
  return err.issues[0]?.message ?? "Dados inválidos.";
}
