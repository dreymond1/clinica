import { serviceName, site, whatsappLink } from "@/config/site";
import { formatDateTimeLong } from "@/lib/time";

const first = (name: string) => name.trim().split(/\s+/)[0];

export function waConfirm(p: { name: string; phone: string; start: string; service?: string | null }) {
  const msg =
    `Olá, ${first(p.name)}! Aqui é da ${site.name}. ` +
    `Sua consulta${p.service ? ` (${serviceName(p.service)})` : ""} está confirmada para ${formatDateTimeLong(p.start)}. ` +
    `Endereço: ${site.address.street}, ${site.address.neighborhood}, ${site.address.city}. ` +
    `Se precisar remarcar, é só responder esta mensagem.`;
  return whatsappLink(msg, p.phone);
}

export function waSuggest(p: { name: string; phone: string; start: string }) {
  const msg =
    `Olá, ${first(p.name)}! Aqui é da ${site.name}. Recebemos sua solicitação, obrigado! ` +
    `O horário pedido não está disponível, mas podemos te atender ${formatDateTimeLong(p.start)}. ` +
    `Esse horário funciona para você?`;
  return whatsappLink(msg, p.phone);
}

export function waReject(p: { name: string; phone: string }) {
  const msg =
    `Olá, ${first(p.name)}! Aqui é da ${site.name}. Recebemos sua solicitação, obrigado! ` +
    `Infelizmente não conseguimos atender no horário pedido. Podemos sugerir outro dia e horário?`;
  return whatsappLink(msg, p.phone);
}

export function waContact(p: { name: string; phone: string }) {
  const msg = `Olá, ${first(p.name)}! Aqui é da ${site.name}. Recebemos seu pedido de contato. Qual o melhor dia e horário para você?`;
  return whatsappLink(msg, p.phone);
}

export function waCancel(p: { name: string; phone: string; start: string }) {
  const msg = `Olá, ${first(p.name)}! Aqui é da ${site.name}. Precisamos desmarcar sua consulta de ${formatDateTimeLong(p.start)}. Podemos combinar um novo horário?`;
  return whatsappLink(msg, p.phone);
}
