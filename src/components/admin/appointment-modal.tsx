"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { services } from "@/config/site";
import { cancelAppointment, saveAppointment } from "@/actions/admin";
import { Button, ButtonLink } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { formatPhone } from "@/lib/phone";
import { dateKeyOf, formatTime } from "@/lib/time";
import { waCancel, waConfirm } from "@/lib/whatsapp";
import { Field, inputClass, Modal, useToast } from "./ui";
import { parseRange, type Appointment } from "./types";

export type AppointmentDraft = { date: string; start: string; end: string } | { appointment: Appointment };

export function AppointmentModal({
  draft,
  onClose,
  onSaved,
}: {
  draft: AppointmentDraft | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  return (
    <Modal open={draft !== null} onClose={onClose} title={draft && "appointment" in draft ? "Consulta" : "Nova consulta"}>
      {draft && <AppointmentForm key={JSON.stringify(draft)} draft={draft} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}

function AppointmentForm({ draft, onClose, onSaved }: { draft: AppointmentDraft; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const existing = "appointment" in draft ? draft.appointment : null;
  const range = existing ? parseRange(existing.period) : null;
  const initial = existing
    ? { date: dateKeyOf(range!.start), start: formatTime(range!.start), end: formatTime(range!.end) }
    : (draft as { date: string; start: string; end: string });

  const submit = (fd: FormData) => {
    setError(null);
    start(async () => {
      const res = await saveAppointment({
        id: existing?.id,
        date: fd.get("date"),
        start: fd.get("start"),
        end: fd.get("end"),
        patientName: fd.get("patientName"),
        patientPhone: fd.get("patientPhone"),
        patientEmail: fd.get("patientEmail") || undefined,
        service: fd.get("service") || null,
        notes: fd.get("notes") || undefined,
        source: fd.get("source"),
      });
      if (!res.ok) return setError(res.message);
      toast(true, res.message ?? "Salvo.");
      onSaved();
      onClose();
    });
  };

  const cancel = () => {
    if (!existing || !confirm("Cancelar esta consulta? O horário volta a ficar livre.")) return;
    start(async () => {
      const res = await cancelAppointment(existing.id);
      toast(res.ok, res.message ?? "");
      if (res.ok) {
        onSaved();
        onClose();
      }
    });
  };

  return (
    <form action={submit} className="space-y-4">
      {existing && (
        <div className="flex flex-wrap gap-2 rounded-2xl bg-white p-3 text-sm">
          <ButtonLink
            href={waConfirm({ name: existing.patient_name, phone: existing.patient_phone, start: range!.start.toISOString(), service: existing.service })}
            external
            size="sm"
          >
            <WhatsAppIcon size={16} /> Enviar confirmação
          </ButtonLink>
          <ButtonLink
            href={waCancel({ name: existing.patient_name, phone: existing.patient_phone, start: range!.start.toISOString() })}
            external
            size="sm"
            variant="outline"
          >
            Avisar desmarcação
          </ButtonLink>
          <span className="self-center text-sage-600">{formatPhone(existing.patient_phone)}</span>
        </div>
      )}
      <div className="grid grid-cols-3 gap-3">
        <Field label="Data" htmlFor="a-date">
          <input id="a-date" name="date" type="date" required defaultValue={initial.date} className={inputClass} />
        </Field>
        <Field label="Início" htmlFor="a-start">
          <input id="a-start" name="start" type="time" required step={300} defaultValue={initial.start} className={inputClass} />
        </Field>
        <Field label="Fim" htmlFor="a-end">
          <input id="a-end" name="end" type="time" required step={300} defaultValue={initial.end} className={inputClass} />
        </Field>
      </div>
      <Field label="Nome do paciente" htmlFor="a-name">
        <input id="a-name" name="patientName" required defaultValue={existing?.patient_name} className={inputClass} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="WhatsApp" htmlFor="a-phone">
          <input
            id="a-phone"
            name="patientPhone"
            type="tel"
            required
            defaultValue={existing ? formatPhone(existing.patient_phone) : ""}
            className={inputClass}
          />
        </Field>
        <Field label="E-mail (opcional)" htmlFor="a-email">
          <input id="a-email" name="patientEmail" type="email" defaultValue={existing?.patient_email ?? ""} className={inputClass} />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Atendimento" htmlFor="a-service">
          <select id="a-service" name="service" defaultValue={existing?.service ?? ""} className={inputClass}>
            <option value="">—</option>
            {services.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Origem" htmlFor="a-source">
          <select id="a-source" name="source" defaultValue={existing?.source ?? "phone"} className={inputClass}>
            <option value="phone">Telefone</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="presencial">Presencial</option>
            <option value="site">Site</option>
            <option value="other">Outro</option>
          </select>
        </Field>
      </div>
      <Field label="Observações" htmlFor="a-notes">
        <textarea id="a-notes" name="notes" rows={2} defaultValue={existing?.notes ?? ""} className={inputClass} />
      </Field>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
        {existing ? (
          <Button type="button" variant="ghost" onClick={cancel} disabled={pending} className="text-red-700">
            <Trash2 size={16} aria-hidden="true" /> Cancelar consulta
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          {existing ? "Salvar alterações" : "Criar consulta"}
        </Button>
      </div>
    </form>
  );
}
