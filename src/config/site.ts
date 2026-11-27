/**
 * ============================================================
 *  CONFIGURAÇÃO CENTRAL DO SITE
 *  Troque aqui os dados da clínica. Todo o site lê deste arquivo.
 * ============================================================
 */

export const site = {
  /** Nome da clínica */
  name: "Clínica XPTO",
  /** Frase curta usada em títulos e SEO */
  tagline: "Odontologia com cuidado e acolhimento no Centro de Nova Iguaçu",
  description:
    "Consultório odontológico no Centro de Nova Iguaçu. Limpeza, clareamento, restaurações, canal, implantes, ortodontia, lentes de contato dental e odontopediatria. Solicite sua avaliação.",
  /** URL pública do site (sem barra no final). Pode vir de NEXT_PUBLIC_SITE_URL. */
  url: process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000",
  locale: "pt-BR",
  timeZone: "America/Sao_Paulo",

  /** Responsável técnico — exigido pelas normas do CFO em toda publicidade */
  dentist: {
    /** Título opcional (ex.: "Dr." ou "Dra."). Deixe "" para não usar. */
    title: "",
    name: "Andrey",
    /** Formato oficial costuma ser "CRO-RJ 12345" */
    cro: "CRO 123",
    photo: "/images/dentista.svg",
    photoAlt: "Foto do(a) cirurgião(ã)-dentista responsável pela clínica",
    bio: "Cirurgião(ã)-dentista dedicado(a) a um atendimento próximo, explicando cada etapa do tratamento com calma e transparência. [Substitua este texto por uma apresentação real.]",
    education: [
      "Graduação em Odontologia — [Instituição, ano]",
      "Especialização em [área] — [Instituição, ano]",
      "Cursos de atualização em [tema]",
    ],
    specialties: ["Clínica geral", "[Especialidade 1]", "[Especialidade 2]"],
  },

  contact: {
    /** Somente dígitos, com DDI e DDD. Ex.: 5521999999999 */
    whatsapp: "123",
    /** Como exibir o telefone no site */
    whatsappDisplay: "123",
    phone: "",
    email: "contato@exemplo.com.br",
    instagram: "perfilX",
    whatsappDefaultMessage: "Olá! Gostaria de agendar uma avaliação na Clínica XPTO.",
  },

  address: {
    street: "[Rua e número]",
    neighborhood: "Centro",
    city: "Nova Iguaçu",
    state: "RJ",
    postalCode: "[CEP]",
    country: "BR",
    /** Texto usado para o mapa incorporado (Google Maps, sem chave de API) */
    mapQuery: "Centro, Nova Iguaçu - RJ",
    /** Coordenadas aproximadas (usadas nos dados estruturados) */
    geo: { lat: -22.7592, lng: -43.4511 },
  },

  /** Horários exibidos no site (a agenda real é configurada no painel /admin) */
  openingHours: [
    { label: "Segunda a sexta", hours: "8h às 18h", schema: "Mo-Fr 08:00-18:00" },
    { label: "Sábado", hours: "8h às 12h", schema: "Sa 08:00-12:00" },
    { label: "Domingo e feriados", hours: "Fechado", schema: null },
  ],

  social: {
    instagramUrl: "https://instagram.com/perfilX",
  },
} as const;

export type Service = {
  slug: string;
  name: string;
  description: string;
  icon:
    | "sparkles"
    | "sun"
    | "shield-check"
    | "activity"
    | "anchor"
    | "align-center"
    | "gem"
    | "baby"
    | "stethoscope";
};

/** Serviços — aparecem nos cards e no select do formulário de agendamento */
export const services: Service[] = [
  {
    slug: "avaliacao",
    name: "Avaliação / primeira consulta",
    description: "Conversa, exame clínico e plano de tratamento explicado com calma.",
    icon: "stethoscope",
  },
  {
    slug: "limpeza",
    name: "Limpeza e profilaxia",
    description: "Remoção de placa e tártaro, polimento e orientação de higiene para o dia a dia.",
    icon: "sparkles",
  },
  {
    slug: "clareamento",
    name: "Clareamento dental",
    description: "Técnicas de consultório ou caseira supervisionada, indicadas após avaliação.",
    icon: "sun",
  },
  {
    slug: "restauracao",
    name: "Restaurações",
    description: "Tratamento de cáries e reparos com resina na cor do dente.",
    icon: "shield-check",
  },
  {
    slug: "canal",
    name: "Tratamento de canal",
    description: "Endodontia para tratar a polpa do dente e aliviar a dor, preservando o dente natural.",
    icon: "activity",
  },
  {
    slug: "implantes",
    name: "Implantes",
    description: "Reposição de dentes perdidos com planejamento individual e acompanhamento.",
    icon: "anchor",
  },
  {
    slug: "ortodontia",
    name: "Ortodontia",
    description: "Aparelhos fixos e alinhadores transparentes para corrigir a posição dos dentes.",
    icon: "align-center",
  },
  {
    slug: "lentes",
    name: "Lentes de contato dental",
    description: "Laminados finos para harmonizar forma e cor, quando clinicamente indicados.",
    icon: "gem",
  },
  {
    slug: "odontopediatria",
    name: "Odontopediatria",
    description: "Atendimento lúdico e paciente para bebês, crianças e adolescentes.",
    icon: "baby",
  },
];

export const serviceSlugs = services.map((s) => s.slug) as [string, ...string[]];

export function serviceName(slug: string | null | undefined) {
  return services.find((s) => s.slug === slug)?.name ?? slug ?? "—";
}

export const differentials = [
  {
    title: "Atendimento humanizado",
    text: "Tempo para ouvir, explicar e tirar dúvidas antes de qualquer procedimento.",
    icon: "heart-handshake",
  },
  {
    title: "Tecnologia e biossegurança",
    text: "Equipamentos atualizados e protocolos rigorosos de esterilização.",
    icon: "shield-plus",
  },
  {
    title: "Horários flexíveis",
    text: "Atendimento de segunda a sábado, com agenda online para solicitar horário.",
    icon: "clock",
  },
  {
    title: "Facilidade de pagamento",
    text: "Parcelamento no cartão e condições combinadas na avaliação.",
    icon: "credit-card",
  },
] as const;

/** Galeria da estrutura — troque os arquivos em /public/images */
export const gallery = [
  { src: "/images/estrutura-1.svg", alt: "Recepção da clínica [substituir por foto real]" },
  { src: "/images/estrutura-2.svg", alt: "Consultório com cadeira odontológica [substituir por foto real]" },
  { src: "/images/estrutura-3.svg", alt: "Sala de esterilização [substituir por foto real]" },
  { src: "/images/estrutura-4.svg", alt: "Área de espera [substituir por foto real]" },
];

/**
 * Depoimentos — adicione apenas depoimentos REAIS, com autorização por escrito do paciente.
 * Enquanto a lista estiver vazia, a seção mostra um aviso de "adicione aqui".
 * Exemplo de item:
 *   { text: "…", author: "Iniciais ou primeiro nome", context: "Paciente desde 2023" }
 */
export const testimonials: { text: string; author: string; context?: string }[] = [];

export const faq = [
  {
    q: "Como funciona o agendamento pelo site?",
    a: "Você escolhe um horário disponível e envia uma solicitação. Ela não é uma marcação automática: nossa equipe confere a agenda e confirma com você pelo WhatsApp.",
  },
  {
    q: "Atendem convênios?",
    a: "[Informe aqui os convênios aceitos ou se o atendimento é apenas particular.]",
  },
  {
    q: "Quais são as formas de pagamento?",
    a: "Aceitamos [dinheiro, Pix, cartões de débito e crédito]. As condições de parcelamento são apresentadas após a avaliação, conforme o plano de tratamento.",
  },
  {
    q: "Atendem crianças?",
    a: "Sim. Recebemos bebês, crianças e adolescentes com uma abordagem acolhedora e adaptada a cada idade.",
  },
  {
    q: "O que acontece na primeira consulta?",
    a: "Fazemos uma conversa sobre sua saúde e suas expectativas, o exame clínico e, se necessário, solicitamos exames complementares. Depois explicamos as opções de tratamento.",
  },
  {
    q: "E se eu tiver uma urgência?",
    a: "Entre em contato pelo WhatsApp. Faremos o possível para encaixar seu atendimento o quanto antes.",
  },
];

export function whatsappLink(message?: string, phone: string = site.contact.whatsapp) {
  const digits = phone.replace(/\D/g, "");
  const text = message ?? site.contact.whatsappDefaultMessage;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function dentistFullName() {
  return [site.dentist.title, site.dentist.name].filter(Boolean).join(" ");
}
