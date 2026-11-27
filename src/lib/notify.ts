import "server-only";
import { serviceName, site } from "@/config/site";
import { formatPhone } from "@/lib/phone";
import { formatDateTimeLong } from "@/lib/time";

/**
 * Envia e-mail ao dono quando chega uma nova solicitação.
 * Opcional: ativado quando RESEND_API_KEY e ADMIN_NOTIFY_EMAIL estão definidas.
 * Falhas são registradas mas nunca impedem a solicitação.
 */
export async function notifyNewRequest(req: {
  name: string;
  phone: string;
  service: string;
  slotStart: string | null;
}) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.ADMIN_NOTIFY_EMAIL;
  if (!key || !to) return;
  const from = process.env.RESEND_FROM || `${site.name} <onboarding@resend.dev>`;
  const when = req.slotStart ? formatDateTimeLong(req.slotStart) : "sem horário definido (pediu contato)";
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `
    <p>Nova solicitação de agendamento pelo site.</p>
    <ul>
      <li><strong>Nome:</strong> ${esc(req.name)}</li>
      <li><strong>WhatsApp:</strong> ${esc(formatPhone(req.phone))}</li>
      <li><strong>Atendimento:</strong> ${esc(serviceName(req.service))}</li>
      <li><strong>Horário:</strong> ${esc(when)}</li>
    </ul>
    <p><a href="${site.url}/admin/solicitacoes">Abrir o painel</a></p>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: to.split(",").map((s) => s.trim()), subject: `Nova solicitação: ${req.name}`, html }),
    });
    if (!res.ok) console.error("Resend falhou", res.status, await res.text());
  } catch (e) {
    console.error("Resend erro", e);
  }
}
