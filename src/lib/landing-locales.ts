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
  ar_sa: {
    language: "ar-SA",
    title: "Immaginia · تصميم احترافي مجاناً خلال النسخة التجريبية",
    description: "أنشئ منشورات وعروضاً وتصاميم للطباعة في محرر متكامل مع أدوات الذكاء الاصطناعي ومجتمع إبداعي.",
    market: "العالم العربي",
  },
  zh_cn: {
    language: "zh-CN",
    title: "Immaginia · 测试期间免费使用专业设计工具",
    description:
      "使用完整的浏览器设计编辑器、AI 图像工具和创意社区，轻松制作社交媒体内容、专业演示文稿、海报与印刷设计。测试期间免费使用，无需安装软件，立即开始创作。",
    market: "中国大陆",
  },
  zh_tw: {
    language: "zh-TW",
    title: "Immaginia · 測試期間免費使用專業設計工具",
    description:
      "使用完整的瀏覽器設計編輯器、AI 圖像工具和創意社群，輕鬆製作社群媒體內容、專業簡報、海報與印刷設計。測試期間免費使用，不必安裝軟體，立即開始創作。",
    market: "台灣",
  },
  ja_jp: {
    language: "ja-JP",
    title: "Immaginia · ベータ期間はプロ向けデザイン機能を無料で",
    description:
      "ブラウザで使える本格デザインエディター、AI画像ツール、クリエイティブコミュニティで、SNS投稿、プレゼン資料、ポスター、印刷物を簡単に作成。ベータ期間中は無料で、ソフトのインストールも不要です。",
    market: "日本",
  },
  ko_kr: {
    language: "ko-KR",
    title: "Immaginia · 베타 기간에는 전문 디자인 도구를 무료로",
    description:
      "브라우저에서 바로 쓰는 완전한 디자인 편집기와 AI 이미지 도구, 크리에이티브 커뮤니티로 소셜 콘텐츠, 전문 프레젠테이션, 포스터와 인쇄물을 간편하게 만드세요. 베타 기간에는 무료이며 설치도 필요 없습니다.",
    market: "대한민국",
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
  ar: "ar_sa",
  zh: "zh_cn",
  ja: "ja_jp",
  ko: "ko_kr",
};

export const landingDirection = (value: string): "rtl" | "ltr" =>
  isLandingLocale(value) && LANDING_LOCALES[value].language.startsWith("ar-")
    ? "rtl"
    : "ltr";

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
  ar_sa: {
    nav: ["ما الذي يمكنك فعله", "القوالب", "نسخة تجريبية مجانية", "المصادر", "تسجيل الدخول", "ابدأ مجاناً"],
    heroBadge: "استوديو إبداعي أوروبي · الذكاء الاصطناعي مضمّن",
    heroTitle: 'أنشئ تصاميم<br>احترافية.<br><span class="em">مجاناً وبلا قيود</span><br>خلال النسخة التجريبية.',
    heroLead: "أنشئ واعمل وانشر واجعل الآخرين يكتشفونك في مكان واحد. محرر متكامل ومجتمع إبداعي وأدوات ذكاء اصطناعي عملية.",
    heroCta: "أنشئ مشروعك الأول مجاناً",
    note: "لا حاجة إلى بطاقة · جميع مزايا النسخة التجريبية متاحة",
    templateEyebrow: "ابدأ من قالب حقيقي",
    templates: (count) => `${count} قالباً حقيقياً مجانياً وقابلاً للتعديل.`,
    allTemplates: "تصفح كل القوالب",
    betaEyebrow: "نسخة تجريبية مفتوحة",
    betaTitle: "كل شيء متاح بلا اشتراك.",
    betaLead: "نريد استخداماً حقيقياً وملاحظات صادقة: يمكن للجميع الإنشاء والنشر والتعاون واستكشاف المجتمع مجاناً.",
    betaCta: "انضم إلى النسخة التجريبية",
    closingTitle: "يمكن أن تبدأ فكرتك التالية هنا.",
    closingLead: "أنشئ وانشر وابنِ مسارك الإبداعي.",
  },
  zh_cn: {
    nav: ["功能", "模板", "免费测试", "资源", "登录", "免费创建"],
    heroBadge: "欧洲创意工作室 · 内置 AI",
    heroTitle: '创作专业<br>设计。<br><span class="em">测试期间</span><br>免费开放。',
    heroLead: "在一个地方完成创作、协作、发布并被看见。完整编辑器、创意社区和实用 AI 工具。",
    heroCta: "免费创建第一个项目", note: "无需银行卡 · 所有测试功能均可使用",
    templateEyebrow: "从真实模板开始", templates: (count) => `${count} 个真实、免费、可编辑的模板。`, allTemplates: "浏览全部模板",
    betaEyebrow: "公开测试", betaTitle: "无需订阅，全部开放。", betaLead: "我们需要真实使用和坦诚反馈：每个人都可以免费创作、发布、协作和探索社区。", betaCta: "加入测试",
    closingTitle: "下一个灵感，可以从这里开始。", closingLead: "创作、发布，建立你的创意之路。",
  },
  zh_tw: {
    nav: ["功能", "範本", "免費測試", "資源", "登入", "免費建立"],
    heroBadge: "歐洲創意工作室 · 內建 AI", heroTitle: '創作專業<br>設計。<br><span class="em">測試期間</span><br>免費開放。',
    heroLead: "在一個地方完成創作、協作、發布並被看見。完整編輯器、創意社群和實用 AI 工具。", heroCta: "免費建立第一個專案", note: "無需信用卡 · 所有測試功能均可使用",
    templateEyebrow: "從真實範本開始", templates: (count) => `${count} 個真實、免費、可編輯的範本。`, allTemplates: "瀏覽全部範本",
    betaEyebrow: "公開測試", betaTitle: "無需訂閱，全部開放。", betaLead: "我們需要真實使用和坦誠回饋：每個人都能免費創作、發布、協作和探索社群。", betaCta: "加入測試",
    closingTitle: "下一個靈感，可以從這裡開始。", closingLead: "創作、發布，建立你的創意之路。",
  },
  ja_jp: {
    nav: ["できること", "テンプレート", "無料ベータ", "リソース", "ログイン", "無料で作成"],
    heroBadge: "ヨーロッパ発のクリエイティブスタジオ · AI搭載", heroTitle: 'プロ品質の<br>デザインを。<br><span class="em">ベータ期間は</span><br>無料で開放。',
    heroLead: "制作、共同作業、公開、発見までを一か所で。本格エディター、クリエイティブコミュニティ、実用的なAIツール。", heroCta: "最初のプロジェクトを無料で作成", note: "カード不要 · すべてのベータ機能が利用可能",
    templateEyebrow: "実際のテンプレートから始める", templates: (count) => `無料で編集できる実用テンプレート ${count} 点。`, allTemplates: "すべてのテンプレート",
    betaEyebrow: "オープンベータ", betaTitle: "サブスクリプションなしですべて利用可能。", betaLead: "実際の利用と率直な声を求めています。制作、公開、共同作業、コミュニティの探索を誰でも無料で行えます。", betaCta: "ベータに参加",
    closingTitle: "次のアイデアを、ここから。", closingLead: "作って、公開して、あなたの創作の道を育てよう。",
  },
  ko_kr: {
    nav: ["주요 기능", "템플릿", "무료 베타", "리소스", "로그인", "무료로 만들기"],
    heroBadge: "유럽 크리에이티브 스튜디오 · AI 포함", heroTitle: '전문적인<br>디자인을.<br><span class="em">베타 기간에는</span><br>무료로.',
    heroLead: "제작과 협업, 게시와 발견을 한곳에서. 완전한 편집기와 크리에이티브 커뮤니티, 실용적인 AI 도구를 제공합니다.", heroCta: "첫 프로젝트 무료로 만들기", note: "카드 불필요 · 모든 베타 기능 제공",
    templateEyebrow: "실제 템플릿으로 시작", templates: (count) => `무료로 편집할 수 있는 실제 템플릿 ${count}개.`, allTemplates: "모든 템플릿 보기",
    betaEyebrow: "오픈 베타", betaTitle: "구독 없이 모든 기능을 사용하세요.", betaLead: "실제 사용과 솔직한 의견이 필요합니다. 누구나 무료로 만들고, 게시하고, 협업하고, 커뮤니티를 둘러볼 수 있습니다.", betaCta: "베타 참여",
    closingTitle: "다음 아이디어를 여기서 시작하세요.", closingLead: "만들고 게시하며 나만의 창작 여정을 키워 보세요.",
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
  // ── I DUE LINK CHE ESISTONO SOLO IN ITALIANO (7/8, segnalato da Marco) ────
  // `/immaginia-vs-canva` e `/beta` hanno un `page.tsx` solo, in italiano, e
  // nessuna variante per lingua: verificato: i loro titoli sono «Immaginia o
  // Canva? Il confronto onesto» e «Diventa beta tester» su tutte e nove le
  // home. Fino a oggi comparivano **in italiano** anche in arabo, giapponese e
  // cinese, perche' `navOriginal` elenca sei etichette e la barra ne ha sette.
  // Si TOLGONO invece di tradurle: un'etichetta tradotta su una pagina che
  // resta italiana promette una cosa che il clic non mantiene. Quando quelle
  // due pagine avranno una versione per lingua, questa riga sparisce e
  // l'attributo torna a non voler dire niente.
  html =
    code === "it_it"
      ? html.replaceAll(" data-solo-it", "")
      : html.replaceAll(/<a href="[^"]*" data-solo-it>[^<]*<\/a>\s*/g, "");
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
