"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { interestSchema, firstError } from "@/lib/validation";
import { getServiceSupabase } from "@/lib/supabase/service";
import { verifyTurnstile } from "@/lib/turnstile";
import { notifyNewRequest } from "@/lib/notify";

export type InterestState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; withSlot: boolean };

const MIN_FILL_MS = 2500; // formulários enviados mais rápido que isso são quase sempre robôs

/* Limite simples em memória (camada extra; o limite oficial está no banco) */
const hits = new Map<string, number[]>();
function memoryRateLimited(key: string, max = 8, windowMs = 10 * 60_000) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

async function clientIp() {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    h.get("cf-connecting-ip") ||
    null
  );
}

function hashIp(ip: string | null) {
  if (!ip) return null;
  const salt = process.env.IP_HASH_SALT || "troque-este-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

const DB_ERRORS: Record<string, string> = {
  slot_unavailable: "Esse horário acabou de ficar indisponível. Escolha outro, por favor.",
  rate_limited_phone: "Recebemos várias solicitações deste número hoje. Nossa equipe vai entrar em contato.",
  rate_limited_ip: "Muitas solicitações em pouco tempo. Tente novamente mais tarde.",
  duplicate_request: "Você já solicitou este horário. Aguarde nosso contato pelo WhatsApp.",
  consent_required: "É preciso aceitar a política de privacidade.",
};

export async function submitInterest(_prev: InterestState, formData: FormData): Promise<InterestState> {
  // 1) Honeypot: campo invisível que humanos não preenchem
  if (String(formData.get("website") ?? "").length > 0) {
    return { status: "success", withSlot: Boolean(formData.get("slotStart")) }; // finge sucesso para o robô
  }
  // 2) Tempo mínimo de preenchimento
  const startedAt = Number(formData.get("startedAt"));
  if (!Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_MS) {
    return { status: "error", message: "Por favor, revise os dados e envie novamente." };
  }

  // 3) Validação no servidor
  const parsed = interestSchema.safeParse({
    slotStart: formData.get("slotStart") ?? undefined,
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? undefined,
    service: formData.get("service") ?? "",
    notes: formData.get("notes") ?? undefined,
    consent: formData.get("consent") ?? undefined,
  });
  if (!parsed.success) return { status: "error", message: firstError(parsed.error) };
  const data = parsed.data;

  const ip = await clientIp();

  // 4) Limite em memória (por IP e por telefone)
  if (memoryRateLimited(`ip:${ip}`) || memoryRateLimited(`ph:${data.phone}`, 4)) {
    return { status: "error", message: DB_ERRORS.rate_limited_ip };
  }

  // 5) Cloudflare Turnstile (opcional)
  const token = formData.get("cf-turnstile-response");
  if (!(await verifyTurnstile(typeof token === "string" ? token : null, ip))) {
    return { status: "error", message: "Não foi possível confirmar que você não é um robô. Tente novamente." };
  }

  // 6) Grava via função do banco (revalida horário e aplica limite oficial)
  try {
    const supabase = getServiceSupabase();
    const { error } = await supabase.rpc("submit_booking_request", {
      p_slot_start: data.slotStart,
      p_name: data.name,
      p_phone: data.phone,
      p_email: data.email,
      p_service: data.service,
      p_notes: data.notes,
      p_consent: true,
      p_ip_hash: hashIp(ip),
    });
    if (error) {
      const known = Object.keys(DB_ERRORS).find((k) => error.message.includes(k));
      if (!known) console.error("submit_booking_request", error);
      return { status: "error", message: known ? DB_ERRORS[known] : "Não foi possível enviar agora. Tente pelo WhatsApp." };
    }
  } catch (e) {
    console.error(e);
    return { status: "error", message: "Não foi possível enviar agora. Tente pelo WhatsApp." };
  }

  await notifyNewRequest({ name: data.name, phone: data.phone, service: data.service, slotStart: data.slotStart });

  return { status: "success", withSlot: Boolean(data.slotStart) };
}
