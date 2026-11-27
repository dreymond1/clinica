import "server-only";
import { redirect } from "next/navigation";
import { getServerSupabase } from "@/lib/supabase/server";

/** Garante que quem está acessando é um administrador. Use em páginas e Server Actions do painel. */
export async function requireAdmin() {
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data } = await supabase.from("admins").select("user_id, name").eq("user_id", user.id).maybeSingle();
  if (!data) {
    await supabase.auth.signOut();
    redirect("/admin/login?erro=sem-acesso");
  }
  return { supabase, user, admin: data };
}
