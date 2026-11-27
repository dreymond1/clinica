import type { Metadata } from "next";
import { dentistFullName, site } from "@/config/site";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Política de privacidade",
  description: `Como a ${site.name} trata seus dados pessoais, conforme a LGPD.`,
  alternates: { canonical: "/privacidade" },
};

/**
 * MODELO de política de privacidade (LGPD — Lei 13.709/2018).
 * Revise com um(a) profissional jurídico(a) antes de publicar. Trechos entre [colchetes] devem ser preenchidos.
 */
export default function PrivacyPage() {
  const updated = "[data da última atualização]";
  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <p className="mb-6 rounded-xl border border-coral/60 bg-coral-50 px-4 py-3 text-sm text-ink-soft">
        <strong>Modelo para revisão.</strong> Este texto é um ponto de partida e deve ser revisado antes da publicação.
      </p>
      <article className="space-y-6 leading-relaxed text-ink-soft [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-medium [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">
        <header>
          <h1 className="text-4xl font-medium text-ink">Política de privacidade</h1>
          <p className="mt-2 text-sm text-sage-600">Última atualização: {updated}</p>
        </header>

        <p>
          A {site.name} (&quot;nós&quot;), com endereço em {site.address.street}, {site.address.neighborhood},{" "}
          {site.address.city} – {site.address.state}, inscrita no CNPJ/CPF [número], é a <strong>controladora</strong> dos dados
          pessoais tratados por meio deste site. Responsável técnico: {dentistFullName()} — {site.dentist.cro}.
        </p>

        <h2>1. Quais dados coletamos</h2>
        <ul>
          <li>
            <strong>Formulário de agendamento:</strong> nome, número de WhatsApp, e-mail (opcional), tipo de atendimento desejado,
            horário de interesse e observações que você escrever.
          </li>
          <li>
            <strong>Dados técnicos:</strong> um identificador criptografado (hash) do endereço IP, usado apenas para prevenção de spam e
            abuso. Não armazenamos o IP em texto.
          </li>
          <li>
            <strong>Mapa e conteúdo de terceiros:</strong> o mapa incorporado é fornecido pelo Google, que pode coletar dados conforme a
            política dele.
          </li>
        </ul>
        <p>
          Pedimos que você <strong>não informe dados de saúde</strong> no formulário. Informações clínicas serão coletadas somente
          durante o atendimento, no prontuário, com as proteções exigidas por lei.
        </p>

        <h2>2. Para que usamos</h2>
        <ul>
          <li>Responder sua solicitação e confirmar, remarcar ou cancelar consultas, principalmente pelo WhatsApp;</li>
          <li>Organizar a agenda do consultório;</li>
          <li>Prevenir fraudes, spam e uso abusivo do site.</li>
        </ul>

        <h2>3. Bases legais</h2>
        <p>
          Tratamos seus dados com base no seu <strong>consentimento</strong> (art. 7º, I, da LGPD), dado ao marcar a caixa de
          autorização no formulário, e em <strong>procedimentos preliminares relacionados a contrato</strong> a seu pedido (art. 7º,
          V). Para prevenção de fraudes, no <strong>legítimo interesse</strong> (art. 7º, IX).
        </p>

        <h2>4. Compartilhamento</h2>
        <p>Não vendemos seus dados. Eles podem ser processados por fornecedores que nos ajudam a operar o site:</p>
        <ul>
          <li>Supabase (banco de dados e autenticação) — [região do servidor];</li>
          <li>Vercel (hospedagem do site);</li>
          <li>Resend (envio de e-mails de aviso à clínica), se ativado;</li>
          <li>Cloudflare Turnstile (verificação anti-robô), se ativado;</li>
          <li>WhatsApp/Meta, quando conversamos com você por esse aplicativo.</li>
        </ul>
        <p>Alguns desses fornecedores podem armazenar dados fora do Brasil, com salvaguardas contratuais adequadas.</p>

        <h2>5. Por quanto tempo guardamos</h2>
        <p>
          Solicitações que não viram consulta são excluídas em até [6 meses]. Dados de pacientes atendidos seguem os prazos legais
          de guarda do prontuário odontológico. Você pode pedir a exclusão antes, quando não houver obrigação legal de manter.
        </p>

        <h2>6. Seus direitos</h2>
        <p>
          Você pode, a qualquer momento: confirmar se tratamos seus dados, acessá-los, corrigi-los, pedir anonimização, bloqueio ou
          eliminação, solicitar portabilidade, saber com quem compartilhamos e <strong>revogar o consentimento</strong>.
        </p>

        <h2>7. Segurança</h2>
        <p>
          Usamos conexão criptografada (HTTPS), controle de acesso restrito à equipe autorizada, regras de segurança no banco de dados
          e registros mínimos. Nenhum sistema é 100% seguro; em caso de incidente relevante, comunicaremos os titulares e a ANPD
          conforme a lei.
        </p>

        <h2>8. Cookies</h2>
        <p>
          O site público não usa cookies de publicidade. Cookies estritamente necessários são usados apenas na área restrita da
          equipe (login). [Se instalar ferramentas de análise, como Google Analytics, descreva aqui.]
        </p>

        <h2>9. Contato do encarregado (DPO)</h2>
        <p>
          Para exercer seus direitos ou tirar dúvidas: [nome do encarregado], e-mail{" "}
          <a className="font-semibold text-brand-700 underline" href={`mailto:${site.contact.email}`}>
            {site.contact.email}
          </a>
          . Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>

        <h2>10. Alterações</h2>
        <p>Podemos atualizar esta política. A data no topo indica a versão vigente.</p>
      </article>
    </Container>
  );
}
