import { requireAdmin } from "@/lib/auth";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const [{ data: hours }, { data: settings }] = await Promise.all([
    supabase.from("working_hours").select("weekday, start_time, end_time").order("weekday").order("start_time"),
    supabase.from("clinic_settings").select("*").eq("id", 1).single(),
  ]);
  const rows = (hours ?? []).map((h) => ({
    weekday: h.weekday as number,
    start: String(h.start_time).slice(0, 5),
    end: String(h.end_time).slice(0, 5),
  }));
  return (
    <SettingsForm
      initialRows={rows}
      settings={settings ?? { slot_minutes: 30, buffer_minutes: 0, booking_horizon_days: 60, min_notice_hours: 2 }}
    />
  );
}
