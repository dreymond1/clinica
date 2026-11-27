"use client";

import { useActionState, useState } from "react";
import { Loader2, Mail, KeyRound } from "lucide-react";
import { sendMagicLink, signInWithPassword, type ActionResult } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { Field, inputClass } from "./ui";

export function LoginForm() {
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [pwState, pwAction, pwPending] = useActionState<ActionResult | null, FormData>(signInWithPassword, null);
  const [mlState, mlAction, mlPending] = useActionState<ActionResult | null, FormData>(sendMagicLink, null);
  const state = mode === "password" ? pwState : mlState;

  return (
    <div className="rounded-3xl border border-sage-200 bg-white p-6 shadow-soft">
      <div role="tablist" aria-label="Forma de entrar" className="mb-5 grid grid-cols-2 rounded-xl bg-sage-100 p-1 text-sm font-semibold">
        {(["password", "magic"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn("flex items-center justify-center gap-1.5 rounded-lg py-2", mode === m ? "bg-white text-ink shadow-soft" : "text-sage-600")}
          >
            {m === "password" ? <KeyRound size={16} aria-hidden="true" /> : <Mail size={16} aria-hidden="true" />}
            {m === "password" ? "Senha" : "Link por e-mail"}
          </button>
        ))}
      </div>

      <form action={mode === "password" ? pwAction : mlAction} className="space-y-4">
        <Field label="E-mail" htmlFor="email">
          <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
        </Field>
        {mode === "password" && (
          <Field label="Senha" htmlFor="password">
            <input id="password" name="password" type="password" required autoComplete="current-password" className={inputClass} />
          </Field>
        )}
        {state && (
          <p role="alert" className={cn("rounded-xl px-3 py-2 text-sm font-medium", state.ok ? "bg-brand-50 text-brand-900" : "bg-red-50 text-red-800")}>
            {state.message}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={pwPending || mlPending}>
          {(pwPending || mlPending) && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
          {mode === "password" ? "Entrar" : "Enviar link"}
        </Button>
      </form>
    </div>
  );
}
