import { RIGA_SOCIETA_EN } from "@/features/legal/societa";

// ──────────────────────────────────────────────────────────────────────────────
// ⚠️ QUESTA FUNZIONE RICOSTRUISCE IL PIE' DI PAGINA DA ZERO, e fino al 9/8 nel
// rifarlo **perdeva i dati della societa**: l'italiano li aveva (esce prima,
// alla riga `if (locale === "it_it") return html`), le altre otto lingue no.
// Misurato sul sito vivo: `/it_it` portava la partita IVA, `/en_us` — cioe'
// dove atterra chi apre www.immaginia.com — non portava niente.
//
// L'art. 2250 del Codice Civile vuole quei dati «negli atti e nella
// corrispondenza», e qui arrivano **importati**, non ricopiati: una copia
// scritta a mano in un nono posto e' una copia che un giorno divergera'.
// ──────────────────────────────────────────────────────────────────────────────
import type { LandingLocale } from "@/lib/landing-locales";

type Editoriale = {
  value: [string, string][];
  eyebrow: string;
  title: string;
  lead: string;
  tools: [string, string][];
  footer: string;
  product: string;
  company: string;
  legal: string;
};

const COPY: Exclude<LandingLocale, "it_it"> extends infer _T
  ? Record<Exclude<LandingLocale, "it_it">, Editoriale>
  : never = {
  en_us: {
    value: [["Truly free", "Core creation and export tools cost nothing"], ["Works in your browser", "No download and always up to date"], ["Privacy first", "Your files remain yours"], ["Created in Italy", "Built with care for people who create"]],
    eyebrow: "Professional tools · available in the free beta",
    title: "From a blank page to a finished design, in one workspace.",
    lead: "Remove backgrounds, export transparent PNGs and adapt a design to every format without moving between apps.",
    tools: [["Clean background removal", "Cut out people and products, including hair and transparency."], ["Transparent PNG export", "High-resolution files ready for print, web and packaging."], ["Multi-format resize", "Turn one design into posts, stories, covers, A4 sheets and banners."]],
    footer: "A browser design studio with practical AI tools. Made in Italy, open to the world.", product: "Product", company: "Company", legal: "Legal",
  },
  pt_pt: {
    value: [["Grátis de verdade", "As ferramentas essenciais não têm custo"], ["Funciona no navegador", "Sem transferências e sempre atualizado"], ["Privacidade primeiro", "Os teus ficheiros continuam a ser teus"], ["Criado em Itália", "Feito com cuidado para quem cria"]],
    eyebrow: "Ferramentas profissionais · disponíveis na beta gratuita",
    title: "Da página em branco ao design final, num só espaço.",
    lead: "Remove fundos, exporta PNG transparentes e adapta um design a todos os formatos sem trocar de aplicação.",
    tools: [["Remoção de fundo limpa", "Recorta pessoas e produtos, incluindo cabelo e transparências."], ["Exportação PNG transparente", "Ficheiros de alta resolução prontos para impressão, web e embalagem."], ["Redimensionamento multiformato", "Transforma um design em publicações, histórias, capas, A4 e banners."]],
    footer: "Estúdio de design no navegador com IA prática. Feito em Itália, aberto ao mundo.", product: "Produto", company: "Empresa", legal: "Legal",
  },
  ru_ru: {
    value: [["Действительно бесплатно", "Основные инструменты создания и экспорта бесплатны"], ["Работает в браузере", "Без загрузки и всегда актуально"], ["Конфиденциальность прежде всего", "Ваши файлы остаются вашими"], ["Создано в Италии", "С заботой о тех, кто создаёт"]],
    eyebrow: "Профессиональные инструменты · доступны в бесплатной бета-версии",
    title: "От чистого листа до готового дизайна — в одном пространстве.",
    lead: "Удаляйте фон, экспортируйте прозрачный PNG и адаптируйте дизайн под разные форматы без перехода между приложениями.",
    tools: [["Аккуратное удаление фона", "Вырезайте людей и товары, сохраняя волосы и прозрачность."], ["Экспорт прозрачного PNG", "Файлы высокого разрешения для печати, сайта и упаковки."], ["Изменение формата", "Превращайте один дизайн в посты, истории, обложки, A4 и баннеры."]],
    footer: "Дизайн-студия в браузере с практичными инструментами ИИ. Сделано в Италии для всего мира.", product: "Продукт", company: "Компания", legal: "Правовая информация",
  },
  ar_sa: {
    value: [["مجاني فعلاً", "أدوات الإنشاء والتصدير الأساسية بلا تكلفة"], ["يعمل في المتصفح", "بلا تنزيل ومحدّث دائماً"], ["الخصوصية أولاً", "ملفاتك تبقى ملكك"], ["صُنع في إيطاليا", "بكل عناية لمن يبدعون"]],
    eyebrow: "أدوات احترافية · متاحة في النسخة التجريبية المجانية", title: "من صفحة فارغة إلى تصميم مكتمل في مساحة واحدة.", lead: "أزل الخلفيات وصدّر PNG شفافاً وكيّف التصميم لكل المقاسات من دون التنقل بين التطبيقات.",
    tools: [["إزالة نظيفة للخلفية", "اعزل الأشخاص والمنتجات مع الشعر والشفافية."], ["تصدير PNG شفاف", "ملفات عالية الدقة جاهزة للطباعة والويب والتغليف."], ["تغيير المقاسات", "حوّل تصميماً واحداً إلى منشورات وقصص وأغلفة وA4 ولافتات."]],
    footer: "استوديو تصميم في المتصفح مع أدوات ذكاء اصطناعي عملية. صُنع في إيطاليا ومنفتح على العالم.", product: "المنتج", company: "الشركة", legal: "قانوني",
  },
  zh_cn: {
    value: [["真正免费", "核心创作与导出工具无需付费"], ["浏览器直接使用", "无需下载，始终保持最新"], ["隐私优先", "你的文件始终属于你"], ["源自意大利", "为创作者用心打造"]],
    eyebrow: "专业工具 · 免费测试期间全部开放", title: "从空白画布到完整作品，只需一个工作区。", lead: "移除背景、导出透明 PNG，并将同一设计适配到各种尺寸，无需切换应用。",
    tools: [["干净移除背景", "精细分离人物和商品，保留发丝与透明区域。"], ["透明 PNG 导出", "高分辨率文件可直接用于印刷、网站和包装。"], ["多尺寸适配", "将一份设计转换为帖子、故事、封面、A4 和横幅。"]],
    footer: "浏览器中的设计工作室，配备实用 AI 工具。诞生于意大利，面向全世界。", product: "产品", company: "公司", legal: "法律信息",
  },
  zh_tw: {
    value: [["真正免費", "核心創作與匯出工具無需付費"], ["瀏覽器直接使用", "無需下載，隨時保持最新"], ["隱私優先", "你的檔案始終屬於你"], ["源自義大利", "為創作者用心打造"]],
    eyebrow: "專業工具 · 免費測試期間全部開放", title: "從空白畫布到完整作品，只需一個工作區。", lead: "移除背景、匯出透明 PNG，並將同一設計套用到各種尺寸，無需切換應用程式。",
    tools: [["乾淨移除背景", "精細分離人物和商品，保留髮絲與透明區域。"], ["透明 PNG 匯出", "高解析度檔案可直接用於印刷、網站和包裝。"], ["多尺寸調整", "將一份設計轉為貼文、限時動態、封面、A4 和橫幅。"]],
    footer: "瀏覽器中的設計工作室，配備實用 AI 工具。誕生於義大利，面向全世界。", product: "產品", company: "公司", legal: "法律資訊",
  },
  ja_jp: {
    value: [["本当に無料", "基本の制作・書き出し機能は無料"], ["ブラウザで動作", "ダウンロード不要で常に最新版"], ["プライバシーを優先", "ファイルの所有者はあなたです"], ["イタリア生まれ", "つくる人のために丁寧に開発"]],
    eyebrow: "プロ向けツール · 無料ベータですべて利用可能", title: "白紙から完成デザインまで、ひとつのワークスペースで。", lead: "背景削除、透過PNGの書き出し、各サイズへの展開を、アプリを切り替えずに行えます。",
    tools: [["きれいな背景削除", "髪や透明部分を保ちながら人物や商品を切り抜きます。"], ["透過PNG書き出し", "印刷、Web、パッケージに使える高解像度ファイル。"], ["マルチサイズ変換", "ひとつのデザインを投稿、ストーリー、表紙、A4、バナーへ。"]],
    footer: "実用的なAIを備えたブラウザデザインスタジオ。イタリアから世界へ。", product: "製品", company: "会社", legal: "法的情報",
  },
  ko_kr: {
    value: [["진짜 무료", "핵심 제작 및 내보내기 도구는 무료"], ["브라우저에서 작동", "다운로드 없이 항상 최신 버전"], ["개인정보 우선", "파일의 주인은 언제나 사용자"], ["이탈리아에서 제작", "창작자를 위해 세심하게 개발"]],
    eyebrow: "전문 도구 · 무료 베타에서 모두 제공", title: "빈 화면에서 완성된 디자인까지, 하나의 작업 공간에서.", lead: "앱을 옮겨 다니지 않고 배경 제거, 투명 PNG 내보내기, 다양한 크기 변환을 할 수 있습니다.",
    tools: [["깔끔한 배경 제거", "머리카락과 투명 영역까지 살려 사람과 제품을 분리합니다."], ["투명 PNG 내보내기", "인쇄, 웹, 패키지에 바로 쓰는 고해상도 파일."], ["다중 크기 변환", "하나의 디자인을 게시물, 스토리, 표지, A4, 배너로 바꿉니다."]],
    footer: "실용적인 AI를 갖춘 브라우저 디자인 스튜디오. 이탈리아에서 만들어 세계로 열려 있습니다.", product: "제품", company: "회사", legal: "법적 정보",
  },
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function applicaEditorialeCompleto(html: string, locale: LandingLocale): string {
  if (locale === "it_it") return html;
  const c = COPY[locale];
  const benefits = `<section class="benefits container" data-od-id="benefits">${c.value.map(([h, p]) => `<div class="benefit"><div><h4>${esc(h)}</h4><p>${esc(p)}</p></div></div>`).join("")}</section>`;
  const feature = `<section class="sec container" id="gratis" data-od-id="gratis"><div class="sec-head"><span class="eyebrow">${esc(c.eyebrow)}</span><h2>${esc(c.title)}</h2><p class="lead">${esc(c.lead)}</p></div><div class="free-grid">${c.tools.map(([h, p]) => `<article class="card free-card"><h3>${esc(h)}</h3><p>${esc(p)}</p></article>`).join("")}</div></section>`;
  html = html.replace(/<section class="benefits container"[\s\S]*?<section class="sec container" id="template"/, `${benefits}${feature}<section class="sec container" id="template"`);
  html = html.replace(/<footer class="pagefoot"[\s\S]*?<\/footer>/, `<footer class="pagefoot" data-od-id="footer"><div class="container foot-grid"><div><span class="wordmark wordmark--light">Immaginia</span><p>${esc(c.footer)}</p></div><div><h4>${esc(c.product)}</h4><a href="/demo">Editor</a><a href="/gallery">Community</a><a href="/prezzi">Pro</a></div><div><h4>${esc(c.company)}</h4><a href="/blog">Blog</a><a href="/roadmap">Roadmap</a><a href="mailto:info@immaginia.com">Contact</a></div><div><h4>${esc(c.legal)}</h4><a href="/privacy">Privacy</a><a href="/termini">Terms</a></div></div><div class="container"><p class="foot-legal">${esc(RIGA_SOCIETA_EN)}</p></div></footer>`);
  return html;
}
