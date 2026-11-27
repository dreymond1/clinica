#!/usr/bin/env node
/**
 * Cria (ou promove) um administrador do painel.
 *
 * Uso:
 *   node scripts/create-admin.mjs email@exemplo.com "Senha-forte-123" "Nome opcional"
 *   node scripts/create-admin.mjs email@exemplo.com            # sem senha: entra por magic link
 *
 * Lê NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY do ambiente ou do .env.local.
 * Para produção, rode com as variáveis do projeto de produção, por exemplo:
 *   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... node scripts/create-admin.mjs ...
 */
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const [email, password, name] = process.argv.slice(2);
if (!email) {
  console.error("Uso: node scripts/create-admin.mjs email [senha] [nome]");
  process.exit(1);
}
if (password && password.length < 10) {
  console.error("Use uma senha com pelo menos 10 caracteres.");
  process.exit(1);
}

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/(rest|auth|realtime|storage)\/v1\/?.*$/i, "").replace(/\/+$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(mail) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === mail.toLowerCase());
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

let user = await findUser(email);
if (!user) {
  const { data, error } = await sb.auth.admin.createUser({ email, password: password || undefined, email_confirm: true });
  if (error) throw error;
  user = data.user;
  console.log("Usuário criado:", email);
} else {
  if (password) {
    const { error } = await sb.auth.admin.updateUserById(user.id, { password });
    if (error) throw error;
    console.log("Senha atualizada para:", email);
  }
  console.log("Usuário já existia:", email);
}

const { error } = await sb.from("admins").upsert({ user_id: user.id, name: name || null });
if (error) throw error;
console.log("✔ Administrador habilitado. Acesse /admin/login");
