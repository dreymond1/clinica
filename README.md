# Clínica XPTO — site + agenda em tempo real

Landing page de consultório odontológico com agenda pública em tempo real e painel administrativo.

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind CSS v4**
- **Supabase**: Postgres, Auth, Realtime e Row Level Security
- Deploy na **Vercel**
- Fuso horário **America/Sao_Paulo** em todo o sistema

> **Regra principal:** o visitante **nunca marca direto**. Ele só manifesta interesse num horário (ou pede contato) e quem aprova ou recusa é o dono, no painel `/admin`.

---

## Sumário

1. [Onde trocar textos, fotos e cores](#1-onde-trocar-textos-fotos-e-cores)
2. [Criar o projeto no Supabase](#2-criar-o-projeto-no-supabase)
3. [Rodar as migrations](#3-rodar-as-migrations)
4. [Criar o primeiro administrador](#4-criar-o-primeiro-administrador)
5. [Rodar localmente](#5-rodar-localmente)
6. [Deploy na Vercel](#6-deploy-na-vercel)
7. [Testes](#7-testes)
8. [Como a segurança funciona](#8-como-a-segurança-funciona)
9. [Estrutura de pastas](#9-estrutura-de-pastas)
10. [Checklist antes de publicar](#10-checklist-antes-de-publicar)

---

## 1. Onde trocar textos, fotos e cores

| O quê | Onde |
|---|---|
| Nome, dentista, CRO, endereço, WhatsApp, Instagram, horários exibidos, serviços, diferenciais, FAQ, galeria, **depoimentos** | `src/config/site.ts` (arquivo único) |
| Cores, fontes, raios, sombras (tokens do Tailwind) | `src/app/globals.css`, bloco `@theme` |
| Fotos | `public/images/` (substitua os `.svg` por `.jpg`/`.webp` e ajuste o caminho no config) |
| Política de privacidade | `src/app/(site)/privacidade/page.tsx` |
| Mensagens prontas do WhatsApp | `src/lib/whatsapp.ts` |
| Expediente, duração das consultas, intervalos, antecedência | **No painel** `/admin/configuracoes` |

Proporções das imagens: hero **6:7** (ex.: 1200×1400), dentista **9:11** (900×1100), galeria **4:3** (1200×900).

**Depoimentos:** a lista `testimonials` começa vazia de propósito. Enquanto estiver vazia, o site mostra um aviso "Adicione aqui". Use só depoimentos reais e autorizados por escrito, sem promessa de resultado (normas do CFO).

---

## 2. Criar o projeto no Supabase

1. Crie uma conta em <https://supabase.com> e clique em **New project**.
   - Região sugerida: **South America (São Paulo)**.
   - Guarde a senha do banco.
2. Em **Project Settings → API** (ou no botão **Connect**), copie:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` / `publishable` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` / `secret` key → `SUPABASE_SERVICE_ROLE_KEY` (**secreta**, nunca no navegador)
3. **Desative o cadastro público:** em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**. Os administradores são criados pelo script do passo 4.
4. Em **Authentication → URL Configuration**:
   - **Site URL:** `https://www.seudominio.com.br`
   - **Redirect URLs:** `https://www.seudominio.com.br/admin/auth/callback` (e também `http://localhost:3000/admin/auth/callback` para testar localmente)
5. **E-mails (magic link):** o servidor de e-mail padrão do Supabase tem limite baixo de envios. Para produção, configure um SMTP próprio em **Authentication → Emails → SMTP Settings**. O próprio Resend fornece SMTP. Se for usar só login com senha, esse passo é opcional.
6. **Realtime:** já vem ativo. Se você mudar as configurações de Realtime para permitir apenas canais privados, o aviso público da agenda (canal `agenda-public`) deixa de chegar e o site volta a atualizar só a cada 2 minutos.

## 3. Rodar as migrations

As migrations ficam em `supabase/migrations/`. Pela CLI (já instalada como dependência de desenvolvimento):

```bash
npx supabase login
```

```bash
npx supabase link --project-ref SEU_PROJECT_REF
```

```bash
npx supabase db push
```

> O `project-ref` é o trecho `xxxx` de `https://xxxx.supabase.co`.

**Sem a CLI (mais simples):** abra **SQL Editor → New query** no painel do Supabase, cole todo o conteúdo de `supabase/producao.sql` e clique em **Run**. Ele cria tudo (tabelas, segurança, funções, tempo real) e o expediente padrão, sem dados de exemplo. Rode **uma única vez**. Se você alterar algo em `supabase/migrations/`, gere o arquivo de novo concatenando as migrations na ordem.

**Expediente inicial:** as migrations não criam horários de atendimento. Você pode:

- configurar o expediente no painel (`/admin/configuracoes`) depois de entrar; ou
- executar no SQL Editor **apenas** o bloco `insert into public.working_hours …` do `supabase/seed.sql`.

**Não** rode o restante do seed em produção, porque ele cria consultas e solicitações de exemplo.

## 4. Criar o primeiro administrador

Não existe cadastro público: só acessa o painel quem estiver na tabela `public.admins`.

Para criar com senha:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=sua-chave-secreta npm run create-admin -- dono@clinica.com.br "Uma-senha-forte-123" "Nome do dono"
```

Para criar sem senha (a pessoa entra só por magic link):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=sua-chave-secreta npm run create-admin -- secretaria@clinica.com.br
```

Se as variáveis já estiverem no `.env.local`, basta rodar `npm run create-admin -- email "senha"`. Rode o script de novo para adicionar a secretária ou outros administradores.

**Remover um admin:** no SQL Editor, rode `delete from public.admins where user_id = '…';` (o usuário perde o acesso na hora).

**Alternativa sem script:** em **Authentication → Users → Add user**, crie o usuário. Depois rode no SQL Editor:

```sql
insert into public.admins (user_id, name)
select id, 'Nome' from auth.users where email = 'dono@clinica.com.br';
```

## 5. Rodar localmente

Pré-requisitos: **Node 20+** e, para o banco local, **Docker**.

```bash
npm install
```

```bash
cp .env.example .env.local
```

### Opção A: usando um projeto Supabase na nuvem

Preencha o `.env.local` com as chaves do passo 2 e rode:

```bash
npm run dev
```

### Opção B: Supabase 100% local (Docker)

```bash
npx supabase start
```

O comando imprime `API_URL`, `ANON_KEY` e `SERVICE_ROLE_KEY`. Copie esses valores para o `.env.local` e depois:

```bash
npx supabase db reset
```

```bash
npm run create-admin -- admin@clinica.local "senha-local-123" "Admin"
```

```bash
npm run dev
```

O `db reset` aplica as migrations e o seed de exemplo.

- Site: <http://localhost:3000>
- Painel: <http://localhost:3000/admin>
- E-mails locais (magic link): <http://127.0.0.1:54324>

## 6. Deploy na Vercel

1. Suba o código para um repositório no GitHub.
2. Em <https://vercel.com>, clique em **Add New → Project**, importe o repositório e deixe o framework como **Next.js**.
3. Em **Environment Variables**, cadastre todas as variáveis do `.env.example`:
   - `NEXT_PUBLIC_SITE_URL` com o domínio final;
   - as chaves do Supabase;
   - um `IP_HASH_SALT` novo, gerado com `openssl rand -hex 32`;
   - as opcionais, se for usar.
4. Clique em **Deploy**.
5. **Domínio:** em **Settings → Domains**, adicione `seudominio.com.br` e `www.seudominio.com.br` e configure o DNS como a Vercel indicar.
6. Volte ao Supabase (**Authentication → URL Configuration**) e confira se o Site URL e a Redirect URL usam o domínio final.
7. Teste o fluxo completo:
   - peça um horário pelo site;
   - veja a solicitação chegar no painel;
   - aprove;
   - confira o horário ficar "Indisponível" no site.

### Opcionais

- **Cloudflare Turnstile:** crie um site em **Cloudflare → Turnstile** e preencha `NEXT_PUBLIC_TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY`.
- **E-mail de nova solicitação (Resend):** crie uma API key, verifique o domínio de envio e preencha `RESEND_API_KEY`, `RESEND_FROM` e `ADMIN_NOTIFY_EMAIL`.

## 7. Testes

```bash
npm run lint
```

```bash
npm run typecheck
```

```bash
npm test
```

```bash
npm run test:db
```

| Comando | O que faz |
|---|---|
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Vitest: datas e fuso, validações e **testes de RLS pela API REST com a chave anônima** (precisa de um Supabase acessível pelas variáveis do `.env.local`; são ignorados se não houver) |
| `npm run test:db` | pgTAP (`supabase/tests`), roda contra o Supabase local (`npx supabase start`) |

Os testes de segurança provam que:

- um **anônimo** não lê consultas, solicitações, admins, bloqueios, expediente nem configurações;
- um anônimo não cria, edita ou apaga consultas e bloqueios;
- um anônimo não insere solicitações direto na tabela nem chama funções restritas;
- um **usuário logado que não é admin** também não vê nem altera nada, e não consegue se promover a admin;
- a função pública só devolve `slot_start`, `slot_end` e `status`;
- o banco **impede consultas confirmadas sobrepostas**;
- o consentimento LGPD é obrigatório, e existe limite de solicitações por telefone;
- aprovar uma solicitação cria a consulta e não permite aprovar duas vezes.

## 8. Como a segurança funciona

- **RLS ativado em todas as tabelas** e `revoke` dos privilégios padrão: o papel `anon` não tem acesso a nenhuma tabela.
- **Público:** lê apenas a função `get_public_slots()`, que devolve horário e status, sem dados pessoais.
- **Solicitações do site:** passam pela Server Action `submitInterest`, que aplica:
  - honeypot;
  - tempo mínimo de preenchimento;
  - validação **zod**;
  - limite em memória;
  - Turnstile, se ativado.

  Só então a action chama `submit_booking_request()`, que **revalida o horário** e aplica o limite oficial: 3 por telefone a cada 24h e 6 por IP (hash) por hora. Essa função só pode ser executada pelo servidor. O anônimo não insere direto na tabela, o que é mais restrito do que um INSERT público e impede pular a validação.
- **Painel:** todas as gravações são Server Actions com **zod** que usam a **sessão do admin**, então o RLS também vale para elas. A checagem de admin existe no servidor (`requireAdmin`) e no banco (`is_admin()`).
- **Conflitos:** a constraint `EXCLUDE USING gist` em `appointments` impede dois agendamentos confirmados sobrepostos, mesmo que duas pessoas aprovem ao mesmo tempo.
- **Tempo real:**
  - O site público recebe só um aviso "agenda mudou", sem dados, pelo canal Broadcast `agenda-public`, e então busca os status de novo.
  - O painel usa `postgres_changes`, que respeita o RLS, então só admins recebem eventos.
- **IP** guardado apenas como hash SHA-256 com salt.
- Cabeçalhos de segurança configurados em `next.config.ts`; `/admin` tem `noindex` e está bloqueado no `robots.txt`.

## 9. Estrutura de pastas

```
src/
  config/site.ts            ← dados da clínica (arquivo único)
  app/
    (site)/                 ← landing page e /privacidade
    admin/                  ← login, callback do magic link e painel
    sitemap.ts robots.ts opengraph-image.tsx
  actions/                  ← Server Actions (public.ts e admin.ts)
  components/
    landing/ agenda/ admin/ ui/
  lib/                      ← supabase, datas/fuso, validação, whatsapp, e-mail
  middleware.ts             ← sessão e proteção de /admin
supabase/
  migrations/               ← tabelas, RLS, funções, realtime
  seed.sql                  ← dados de EXEMPLO (só para desenvolvimento)
  tests/                    ← testes pgTAP de segurança
scripts/create-admin.mjs
tests/                      ← Vitest
```

## 10. Checklist antes de publicar

- [ ] Dados reais em `src/config/site.ts`: endereço completo, CEP, WhatsApp com DDI e DDD, e CRO no formato oficial (ex.: `CRO-RJ 12345`)
- [ ] Fotos reais em `public/images/`, com textos alternativos descritivos
- [ ] Bio, formação e especialidades reais (só especialidades **registradas** no CRO podem ser anunciadas como tal)
- [ ] FAQ: convênios e formas de pagamento
- [ ] Depoimentos reais e autorizados (ou deixe a seção com o aviso, ou remova-a de `src/app/(site)/page.tsx`)
- [ ] Política de privacidade revisada por um(a) profissional jurídico(a): CNPJ, encarregado (DPO) e prazos
- [ ] Domínio configurado e `NEXT_PUBLIC_SITE_URL` atualizado
- [ ] Cadastro público desativado no Supabase e primeiro admin criado
- [ ] SMTP próprio configurado (se usar magic link)
- [ ] Teste completo do fluxo no celular
