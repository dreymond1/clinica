import { redirect } from "next/navigation";
import { site } from "@/config/site";
import { getServerSupabase } from "@/lib/supabase/server";
import { ToothIcon } from "@/components/ui/brand-icons";
import { LoginForm } from "@/components/admin/login-form";

export const metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user && !erro) {
    const { data } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
    if (data) redirect("/admin");
  }
  const message =
    erro === "sem-acesso"
      ? "Esta conta não tem acesso ao painel."
      : erro === "link-invalido"
        ? "Link inválido ou expirado. Peça um novo."
        : null;

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-brand-700 text-white">
            <ToothIcon size={26} />
          </span>
          <h1 className="mt-4 text-2xl font-medium">{site.name}</h1>
          <p className="text-sm text-sage-600">Painel da agenda</p>
        </div>
        {message && (
          <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {message}
          </p>
        )}
        <LoginForm />
        <p className="mt-6 text-center text-xs text-sage-600">
          Acesso restrito. Não há cadastro público — novos administradores são adicionados pelo responsável.
        </p>
      </div>
    </main>
  );
}
