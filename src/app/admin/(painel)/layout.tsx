import { requireAdmin } from "@/lib/auth";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, admin, user } = await requireAdmin();
  const { count } = await supabase
    .from("booking_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return (
    <AdminShell initialPending={count ?? 0} userLabel={admin.name || user.email || "Admin"}>
      {children}
    </AdminShell>
  );
}
