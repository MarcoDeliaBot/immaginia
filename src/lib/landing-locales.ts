export const LANDING_LOCALES = {
  en_us: {
    language: "en-US",
    title: "Immaginia · Professional design, free during beta",
    description:
      "Create social posts, presentations and print designs with a complete browser editor, AI tools and a creative community.",
    market: "Global",
  },
  it_it: {
    language: "it-IT",
    title: "Immaginia · Design professionale, gratis durante la beta",
    description:
      "Crea post, presentazioni e grafiche da stampa con editor completo, strumenti AI e una community creativa.",
    market: "Italia",
  },
  pt_pt: {
    language: "pt-PT",
    title: "Immaginia · Design profissional, gratuito durante a beta",
    description:
      "Cria publicações, apresentações e materiais impressos com editor completo, IA e comunidade criativa.",
    market: "Portugal",
  },
  ru_ru: {
    language: "ru-RU",
    // 60 caratteri: oltre, Google tronca il titolo (audit 25/7)
    title: "Immaginia · Профессиональный дизайн бесплатно",
    description:
      "Создавайте публикации, презентации и печатные материалы в полном редакторе с ИИ и творческим сообществом.",
    market: "Россия",
  },
} as const;

export type LandingLocale = keyof typeof LANDING_LOCALES;
export const DEFAULT_LANDING_LOCALE: LandingLocale = "en_us";
export const LANDING_LOCALE_CODES = Object.keys(
  LANDING_LOCALES,
) as LandingLocale[];

export const isLandingLocale = (value: string): value is LandingLocale =>
  value in LANDING_LOCALES;

export const landingLocale = (value: string) =>
  isLandingLocale(value)
    ? LANDING_LOCALES[value]
    : LANDING_LOCALES[DEFAULT_LANDING_LOCALE];

const LANGUAGE_TO_LOCALE: Record<string, LandingLocale> = {
  en: "en_us",
  it: "it_it",
  pt: "pt_pt",
  ru: "ru_ru",
};

export const localeForLanguage = (language: string | null | undefined) =>
  LANGUAGE_TO_LOCALE[language?.trim().toLowerCase().slice(0, 2) ?? ""] ??
  DEFAULT_LANDING_LOCALE;

export const resolveLandingLocale = ({
  preference,
  acceptLanguage,
}: {
  preference?: string | null;
  acceptLanguage?: string | null;
}): LandingLocale => {
  if (preference) {
    if (isLandingLocale(preference)) return preference;
    const preferred = localeForLanguage(preference);
    if (preferred !== DEFAULT_LANDING_LOCALE || preference.startsWith("en")) {
      return preferred;
    }
  }
  for (const part of acceptLanguage?.split(",") ?? []) {
    const language = part.split(";")[0]?.trim();
    const locale = localeForLanguage(language);
    if (locale !== DEFAULT_LANDING_LOCALE || language?.startsWith("en")) {
      return locale;
    }
  }
  return DEFAULT_LANDING_LOCALE;
};

export const landingLanguageAlternates = Object.fromEntries([
  ...LANDING_LOCALE_CODES.map((code) => [
    LANDING_LOCALES[code].language,
    `/${code}`,
  ]),
  ["x-default", `/${DEFAULT_LANDING_LOCALE}`],
]);

const CORE_COPY: Record<
  LandingLocale,
  {
    nav: [string, string, string, string, string, string];
    heroBadge: string;
    heroTitle: string;
    heroLead: string;
    heroCta: string;
    note: string;
    templateEyebrow: string;
    templates: (count: number) => string;
    allTemplates: string;
    betaEyebrow: string;
    betaTitle: string;
    betaLead: string;
    betaCta: string;
    closingTitle: string;
    closingLead: string;
  }
> = {
  it_it: {
    nav: ["Cosa puoi fare", "Template", "Beta gratuita", "Risorse", "Accedi", "Crea gratis"],
    heroBadge: "Studio creativo italiano · AI inclusa",
    heroTitle:
      'Crea grafiche<br>professionali.<br><span class="em">Libero e gratuito</span><br>durante la beta.',
    heroLead:
      "Crea, lavora, pubblica e fatti scoprire nello stesso luogo. Editor completo, community e strumenti AI.",
    heroCta: "Crea gratis il tuo primo progetto",
    note: "Nessuna carta richiesta · Tutte le funzioni beta disponibili",
    templateEyebrow: "Parti da un template vero",
    templates: (count) => `${count} modelli reali, gratuiti e modificabili.`,
    allTemplates: "Vedi tutti i modelli",
    betaEyebrow: "Beta aperta",
    betaTitle: "Tutto disponibile, senza abbonamento.",
    betaLead:
      "In questa fase vogliamo uso reale e segnalazioni: ogni utente può creare, pubblicare, collaborare e scoprire la community gratuitamente.",
    betaCta: "Entra nella beta",
    closingTitle: "La tua prossima idea può iniziare qui.",
    closingLead: "Crea, pubblica e costruisci il tuo percorso creativo.",
  },
  en_us: {
    nav: ["What you can do", "Templates", "Free beta", "Resources", "Sign in", "Create free"],
    heroBadge: "European creative studio · AI included",
    heroTitle:
      'Create professional<br>designs.<br><span class="em">Free and open</span><br>during beta.',
    heroLead:
      "Create, work, publish and get discovered in one place. A complete editor, a creative community and practical AI tools.",
    heroCta: "Create your first project free",
    note: "No card required · Every beta feature is available",
    templateEyebrow: "Start from a real template",
    templates: (count) => `${count} real templates, free and editable.`,
    allTemplates: "Browse all templates",
    betaEyebrow: "Open beta",
    betaTitle: "Everything available, with no subscription.",
    betaLead:
      "We need real use and honest feedback: everyone can create, publish, collaborate and explore the community for free.",
    betaCta: "Join the beta",
    closingTitle: "Your next idea can start here.",
    closingLead: "Create, publish and build your creative path.",
  },
  pt_pt: {
    nav: ["O que podes fazer", "Modelos", "Beta gratuita", "Recursos", "Entrar", "Criar grátis"],
    heroBadge: "Estúdio criativo europeu · IA incluída",
    heroTitle:
      'Cria designs<br>profissionais.<br><span class="em">Livre e gratuito</span><br>durante a beta.',
    heroLead:
      "Cria, trabalha, publica e dá a conhecer o teu talento no mesmo lugar. Editor completo, comunidade e ferramentas de IA.",
    heroCta: "Cria o teu primeiro projeto grátis",
    note: "Sem cartão · Todas as funções beta disponíveis",
    templateEyebrow: "Começa com um modelo real",
    templates: (count) => `${count} modelos reais, gratuitos e editáveis.`,
    allTemplates: "Ver todos os modelos",
    betaEyebrow: "Beta aberta",
    betaTitle: "Tudo disponível, sem subscrição.",
    betaLead:
      "Queremos utilização real e opiniões honestas: todos podem criar, publicar, colaborar e explorar a comunidade gratuitamente.",
    betaCta: "Entrar na beta",
    closingTitle: "A tua próxima ideia pode começar aqui.",
    closingLead: "Cria, publica e constrói o teu percurso criativo.",
  },
  ru_ru: {
    nav: ["Возможности", "Шаблоны", "Бесплатная бета", "Ресурсы", "Войти", "Создать"],
    heroBadge: "Европейская творческая студия · ИИ включён",
    heroTitle:
      'Создавайте<br>профессиональный дизайн.<br><span class="em">Свободно и бесплатно</span><br>во время бета-теста.',
    heroLead:
      "Создавайте, работайте, публикуйте и находите аудиторию в одном месте. Полный редактор, сообщество и инструменты ИИ.",
    heroCta: "Создать первый проект бесплатно",
    note: "Карта не нужна · Все бета-функции доступны",
    templateEyebrow: "Начните с настоящего шаблона",
    templates: (count) => `${count} настоящих бесплатных редактируемых шаблонов.`,
    allTemplates: "Все шаблоны",
    betaEyebrow: "Открытая бета",
    betaTitle: "Все возможности без подписки.",
    betaLead:
      "Нам нужны реальное использование и честные отзывы: создавайте, публикуйте, сотрудничайте и изучайте сообщество бесплатно.",
    betaCta: "Присоединиться к бете",
    closingTitle: "Ваша следующая идея может начаться здесь.",
    closingLead: "Создавайте, публикуйте и развивайте свой творческий путь.",
  },
};

export const localizeLandingHtml = (
  html: string,
  locale: string,
  templateCount: number,
) => {
  const code = isLandingLocale(locale) ? locale : DEFAULT_LANDING_LOCALE;
  const copy = CORE_COPY[code];
  const navOriginal = [
    "Cosa puoi fare",
    "Template",
    "Prezzi",
    "Risorse",
    "Accedi",
    "Crea gratis",
  ];
  navOriginal.forEach((value, index) => {
    html = html.replaceAll(value, copy.nav[index]);
  });
  html = html
    .replace(
      "Editor grafico italiano • AI inclusa",
      copy.heroBadge,
    )
    .replace(
      /Crea grafiche<br>professionali\.<br><span class="em">Senza pagare<\/span><br>le funzioni essenziali\./,
      copy.heroTitle,
    )
    .replace(
      "Post per i social, volantini, copertine, rimozione sfondo e strumenti AI. Tutto in un editor online semplice e potentissimo.",
      copy.heroLead,
    )
    .replace("Crea gratis il tuo primo progetto", copy.heroCta)
    .replace("Nessuna carta richiesta • Parti subito", copy.note)
    .replace("Parti da un template vero", copy.templateEyebrow)
    .replace(
      `${templateCount} modelli reali, gratuiti e modificabili.`,
      copy.templates(templateCount),
    )
    .replace("Vedi tutti i modelli", copy.allTemplates)
    .replace(
      /<section class="sec container" id="prezzi"[\s\S]*?<\/section>/,
      `<section class="sec container" id="prezzi" data-od-id="prezzi">
        <div class="close-cta">
          <span class="eyebrow" style="color:#fff">${copy.betaEyebrow}</span>
          <h2 style="margin-top:18px">${copy.betaTitle}</h2>
          <p class="lead">${copy.betaLead}</p>
          <a href="/sign-up" class="btn btn-magia btn-lg">${copy.betaCta}</a>
        </div>
      </section>`,
    )
    .replace("La tua prossima grafica è a un click.", copy.closingTitle)
    .replace(
      "Apri l'editor, trascina una foto, lascia la parte noiosa all'AI.",
      copy.closingLead,
    );
  return html;
};
