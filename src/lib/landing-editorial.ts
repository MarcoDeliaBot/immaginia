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
  de_de: {
    value: [["Wirklich kostenlos", "Erstellen und Exportieren kosten nichts"], ["Läuft im Browser", "Kein Download, immer aktuell"], ["Datenschutz zuerst", "Deine Dateien bleiben deine"], ["In Italien gemacht", "Mit Sorgfalt für Menschen, die gestalten"]],
    eyebrow: "Profi-Werkzeuge · in der kostenlosen Beta verfügbar",
    title: "Vom leeren Blatt zum fertigen Design, an einem Ort.",
    lead: "Hintergründe entfernen, transparente PNGs exportieren und ein Design an jedes Format anpassen — ohne die App zu wechseln.",
    tools: [["Sauberes Freistellen", "Menschen und Produkte freistellen, samt Haaren und Transparenz."], ["Transparenter PNG-Export", "Hochauflösende Dateien für Druck, Web und Verpackung."], ["Größe ändern für jedes Format", "Aus einem Design werden Posts, Stories, Cover, A4-Seiten und Banner."]],
    footer: "Design-Studio im Browser mit praktischen KI-Werkzeugen. In Italien gemacht, offen für die Welt.", product: "Produkt", company: "Unternehmen", legal: "Rechtliches",
  },
  fr_fr: {
    value: [["Vraiment gratuit", "Créer et exporter ne coûte rien"], ["Dans le navigateur", "Aucun téléchargement, toujours à jour"], ["Confidentialité d'abord", "Tes fichiers restent les tiens"], ["Créé en Italie", "Fait avec soin pour celles et ceux qui créent"]],
    eyebrow: "Outils professionnels · disponibles dans la bêta gratuite",
    title: "De la page blanche au design fini, au même endroit.",
    lead: "Supprime l'arrière-plan, exporte des PNG transparents et adapte un design à tous les formats sans changer d'application.",
    tools: [["Détourage net", "Détoure personnes et produits, cheveux et transparences compris."], ["Export PNG transparent", "Fichiers haute résolution prêts pour l'impression, le web et le packaging."], ["Redimensionner en multi-format", "Un design devient posts, stories, couvertures, A4 et bannières."]],
    footer: "Un studio de design dans le navigateur, avec une IA utile. Fait en Italie, ouvert au monde.", product: "Produit", company: "Entreprise", legal: "Mentions légales",
  },
  es_es: {
    value: [["Gratis de verdad", "Crear y exportar no cuesta nada"], ["Funciona en el navegador", "Sin descargas y siempre actualizado"], ["Privacidad primero", "Tus archivos siguen siendo tuyos"], ["Creado en Italia", "Hecho con cuidado para quien crea"]],
    eyebrow: "Herramientas profesionales · disponibles en la beta gratuita",
    title: "De la página en blanco al diseño final, en un solo sitio.",
    lead: "Quita el fondo, exporta PNG transparentes y adapta un diseño a cualquier formato sin cambiar de aplicación.",
    tools: [["Recorte limpio del fondo", "Recorta personas y productos, incluidos pelo y transparencias."], ["Exportación PNG transparente", "Archivos en alta resolución listos para imprenta, web y packaging."], ["Cambiar tamaño multiformato", "Un diseño se convierte en posts, stories, portadas, A4 y banners."]],
    footer: "Un estudio de diseño en el navegador con IA práctica. Hecho en Italia, abierto al mundo.", product: "Producto", company: "Empresa", legal: "Legal",
  },
  nl_nl: {
    value: [["Echt gratis", "Maken en exporteren kost niets"], ["Werkt in je browser", "Geen download en altijd up-to-date"], ["Privacy voorop", "Je bestanden blijven van jou"], ["Gemaakt in Italië", "Met zorg gebouwd voor wie maakt"]],
    eyebrow: "Professioneel gereedschap · beschikbaar in de gratis bèta",
    title: "Van leeg vel tot afgerond ontwerp, op één plek.",
    lead: "Verwijder de achtergrond, exporteer transparante PNG's en pas een ontwerp aan elk formaat aan zonder van app te wisselen.",
    tools: [["Strak uitknippen", "Knip mensen en producten uit, inclusief haar en transparantie."], ["Transparante PNG-export", "Bestanden op hoge resolutie voor druk, web en verpakking."], ["Formaat wijzigen voor elk kanaal", "Eén ontwerp wordt posts, stories, covers, A4 en banners."]],
    footer: "Een designstudio in de browser met praktische AI. Gemaakt in Italië, open voor de wereld.", product: "Product", company: "Bedrijf", legal: "Juridisch",
  },
  pl_pl: {
    value: [["Naprawdę za darmo", "Tworzenie i eksport nic nie kosztują"], ["Działa w przeglądarce", "Bez pobierania i zawsze aktualne"], ["Prywatność przede wszystkim", "Twoje pliki pozostają twoje"], ["Powstało we Włoszech", "Zrobione z troską dla tych, którzy tworzą"]],
    eyebrow: "Narzędzia profesjonalne · dostępne w darmowej becie",
    title: "Od pustej strony do gotowego projektu, w jednym miejscu.",
    lead: "Usuń tło, eksportuj przezroczyste pliki PNG i dopasuj projekt do każdego formatu bez zmiany aplikacji.",
    tools: [["Czyste usuwanie tła", "Wycinaj osoby i produkty, razem z włosami i przezroczystością."], ["Eksport przezroczystego PNG", "Pliki w wysokiej rozdzielczości do druku, sieci i opakowań."], ["Zmień rozmiar do wielu formatów", "Jeden projekt staje się postem, story, okładką, A4 i banerem."]],
    footer: "Studio projektowe w przeglądarce z praktyczną AI. Zrobione we Włoszech, otwarte na świat.", product: "Produkt", company: "Firma", legal: "Informacje prawne",
  },
  el_gr: {
    value: [["Πραγματικά δωρεάν", "Η δημιουργία και η εξαγωγή δεν κοστίζουν"], ["Δουλεύει στον browser", "Χωρίς λήψη και πάντα ενημερωμένο"], ["Απόρρητο πρώτα", "Τα αρχεία σου παραμένουν δικά σου"], ["Φτιαγμένο στην Ιταλία", "Με φροντίδα για όσους δημιουργούν"]],
    eyebrow: "Επαγγελματικά εργαλεία · διαθέσιμα στη δωρεάν beta",
    title: "Από τη λευκή σελίδα στο έτοιμο design, σε έναν χώρο.",
    lead: "Αφαίρεσε το φόντο, εξήγαγε διαφανή PNG και προσάρμοσε ένα design σε κάθε μορφή χωρίς να αλλάξεις εφαρμογή.",
    tools: [["Καθαρή αφαίρεση φόντου", "Απομόνωσε πρόσωπα και προϊόντα, μαζί με μαλλιά και διαφάνειες."], ["Εξαγωγή διαφανούς PNG", "Αρχεία υψηλής ανάλυσης για εκτύπωση, web και συσκευασία."], ["Αλλαγή μεγέθους σε κάθε μορφή", "Ένα design γίνεται post, story, εξώφυλλο, A4 και banner."]],
    footer: "Στούντιο σχεδιασμού στον browser με πρακτικά εργαλεία AI. Φτιαγμένο στην Ιταλία, ανοιχτό στον κόσμο.", product: "Προϊόν", company: "Εταιρεία", legal: "Νομικά",
  },
  sv_se: {
    value: [["På riktigt gratis", "Att skapa och exportera kostar ingenting"], ["Fungerar i webbläsaren", "Ingen nedladdning och alltid uppdaterat"], ["Integritet först", "Dina filer förblir dina"], ["Skapat i Italien", "Byggt med omsorg för dig som skapar"]],
    eyebrow: "Proffsverktyg · tillgängliga i den kostnadsfria betan",
    title: "Från tomt blad till färdig design, på ett ställe.",
    lead: "Ta bort bakgrunden, exportera genomskinliga PNG-filer och anpassa en design till alla format utan att byta app.",
    tools: [["Ren bakgrundsborttagning", "Frilägg personer och produkter, även hår och genomskinlighet."], ["Export av genomskinlig PNG", "Högupplösta filer redo för tryck, webb och förpackning."], ["Ändra storlek för alla format", "En design blir inlägg, stories, omslag, A4 och banners."]],
    footer: "En designstudio i webbläsaren med praktisk AI. Skapad i Italien, öppen för världen.", product: "Produkt", company: "Företag", legal: "Juridiskt",
  },
  da_dk: {
    value: [["Rigtig gratis", "At skabe og eksportere koster ingenting"], ["Virker i browseren", "Ingen download og altid opdateret"], ["Privatliv først", "Dine filer forbliver dine"], ["Skabt i Italien", "Bygget med omhu til dem, der skaber"]],
    eyebrow: "Professionelle værktøjer · tilgængelige i den gratis beta",
    title: "Fra blankt ark til færdigt design, ét sted.",
    lead: "Fjern baggrunden, eksportér gennemsigtige PNG-filer og tilpas et design til ethvert format uden at skifte app.",
    tools: [["Ren fjernelse af baggrund", "Fritlæg personer og produkter, også hår og gennemsigtighed."], ["Eksport af gennemsigtig PNG", "Filer i høj opløsning klar til tryk, web og emballage."], ["Skift størrelse til alle formater", "Ét design bliver til opslag, stories, covers, A4 og bannere."]],
    footer: "Et designstudie i browseren med praktisk AI. Skabt i Italien, åbent for verden.", product: "Produkt", company: "Virksomhed", legal: "Juridisk",
  },
  no_no: {
    value: [["Virkelig gratis", "Å lage og eksportere koster ingenting"], ["Fungerer i nettleseren", "Ingen nedlasting og alltid oppdatert"], ["Personvern først", "Filene dine forblir dine"], ["Laget i Italia", "Bygget med omtanke for dem som skaper"]],
    eyebrow: "Profesjonelle verktøy · tilgjengelige i den gratis betaen",
    title: "Fra blankt ark til ferdig design, på ett sted.",
    lead: "Fjern bakgrunnen, eksporter gjennomsiktige PNG-filer og tilpass en design til alle formater uten å bytte app.",
    tools: [["Ren fjerning av bakgrunn", "Skjær ut personer og produkter, også hår og gjennomsiktighet."], ["Eksport av gjennomsiktig PNG", "Filer i høy oppløsning klare for trykk, web og emballasje."], ["Endre størrelse til alle formater", "Én design blir innlegg, stories, omslag, A4 og bannere."]],
    footer: "Et designstudio i nettleseren med praktisk AI. Laget i Italia, åpent for verden.", product: "Produkt", company: "Selskap", legal: "Juridisk",
  },
  fi_fi: {
    value: [["Oikeasti ilmainen", "Luominen ja vienti eivät maksa mitään"], ["Toimii selaimessa", "Ei latauksia ja aina ajan tasalla"], ["Tietosuoja ensin", "Tiedostosi pysyvät sinun"], ["Tehty Italiassa", "Rakennettu huolella tekijöille"]],
    eyebrow: "Ammattilaistyökalut · saatavilla ilmaisessa betassa",
    title: "Tyhjästä sivusta valmiiseen designiin, yhdessä paikassa.",
    lead: "Poista tausta, vie läpinäkyviä PNG-tiedostoja ja sovita design jokaiseen muotoon vaihtamatta sovellusta.",
    tools: [["Siisti taustan poisto", "Rajaa ihmiset ja tuotteet, myös hiukset ja läpinäkyvyys."], ["Läpinäkyvän PNG:n vienti", "Korkearesoluutioiset tiedostot painoon, verkkoon ja pakkauksiin."], ["Koon muutos joka muotoon", "Yhdestä designista tulee julkaisu, tarina, kansi, A4 ja banneri."]],
    footer: "Selaimessa toimiva design-studio käytännöllisellä tekoälyllä. Tehty Italiassa, avoin maailmalle.", product: "Tuote", company: "Yritys", legal: "Oikeudellinen",
  },
  cs_cz: {
    value: [["Opravdu zdarma", "Tvorba a export nic nestojí"], ["Běží v prohlížeči", "Bez stahování a vždy aktuální"], ["Soukromí na prvním místě", "Tvoje soubory zůstávají tvoje"], ["Vytvořeno v Itálii", "Postaveno s péčí pro ty, kdo tvoří"]],
    eyebrow: "Profesionální nástroje · dostupné v bezplatné betě",
    title: "Od prázdné stránky k hotovému návrhu, na jednom místě.",
    lead: "Odstraň pozadí, exportuj průhledné PNG a přizpůsob návrh každému formátu bez přepínání aplikací.",
    tools: [["Čisté odstranění pozadí", "Vyřízni lidi i produkty, včetně vlasů a průhlednosti."], ["Export průhledného PNG", "Soubory ve vysokém rozlišení pro tisk, web i obaly."], ["Změna velikosti pro každý formát", "Z jednoho návrhu vzniknou příspěvky, stories, obálky, A4 i bannery."]],
    footer: "Designové studio v prohlížeči s praktickou AI. Vytvořeno v Itálii, otevřené světu.", product: "Produkt", company: "Společnost", legal: "Právní informace",
  },
  sk_sk: {
    value: [["Naozaj zadarmo", "Tvorba a export nič nestoja"], ["Beží v prehliadači", "Bez sťahovania a vždy aktuálne"], ["Súkromie na prvom mieste", "Tvoje súbory zostávajú tvoje"], ["Vytvorené v Taliansku", "Postavené s pozornosťou pre tých, čo tvoria"]],
    eyebrow: "Profesionálne nástroje · dostupné v bezplatnej bete",
    title: "Od prázdnej strany k hotovému návrhu, na jednom mieste.",
    lead: "Odstráň pozadie, exportuj priehľadné PNG a prispôsob návrh každému formátu bez prepínania aplikácií.",
    tools: [["Čisté odstránenie pozadia", "Vystrihni ľudí aj produkty, vrátane vlasov a priehľadnosti."], ["Export priehľadného PNG", "Súbory vo vysokom rozlíšení pre tlač, web aj obaly."], ["Zmena veľkosti pre každý formát", "Z jedného návrhu vzniknú príspevky, stories, obálky, A4 aj bannery."]],
    footer: "Dizajnové štúdio v prehliadači s praktickou AI. Vytvorené v Taliansku, otvorené svetu.", product: "Produkt", company: "Spoločnosť", legal: "Právne informácie",
  },
  hu_hu: {
    value: [["Tényleg ingyenes", "A készítés és az exportálás semmibe sem kerül"], ["A böngészőben fut", "Nincs letöltés, és mindig naprakész"], ["Adatvédelem először", "A fájljaid a tieid maradnak"], ["Olaszországban készült", "Gondossággal azoknak, akik alkotnak"]],
    eyebrow: "Profi eszközök · elérhetők az ingyenes bétában",
    title: "Az üres laptól a kész dizájnig, egyetlen helyen.",
    lead: "Távolítsd el a hátteret, exportálj átlátszó PNG-ket, és igazítsd a dizájnt bármely formátumhoz alkalmazásváltás nélkül.",
    tools: [["Tiszta háttéreltávolítás", "Vágj ki embereket és termékeket, hajjal és átlátszósággal együtt."], ["Átlátszó PNG exportálása", "Nagy felbontású fájlok nyomdához, webhez és csomagoláshoz."], ["Átméretezés minden formátumra", "Egy dizájnból poszt, story, borító, A4 és banner lesz."]],
    footer: "Böngészőben futó dizájnstúdió gyakorlatias MI-vel. Olaszországban készült, nyitott a világra.", product: "Termék", company: "Cég", legal: "Jogi információk",
  },
  ro_ro: {
    value: [["Cu adevărat gratuit", "Crearea și exportul nu costă nimic"], ["Funcționează în browser", "Fără descărcări și mereu la zi"], ["Confidențialitatea pe primul loc", "Fișierele tale rămân ale tale"], ["Creat în Italia", "Construit cu grijă pentru cei care creează"]],
    eyebrow: "Instrumente profesionale · disponibile în beta gratuită",
    title: "De la pagina albă la designul final, într-un singur loc.",
    lead: "Șterge fundalul, exportă PNG-uri transparente și adaptează un design la orice format fără să schimbi aplicația.",
    tools: [["Decupare curată a fundalului", "Decupează persoane și produse, inclusiv părul și transparențele."], ["Export PNG transparent", "Fișiere la rezoluție mare, gata pentru tipar, web și ambalaj."], ["Redimensionare pentru orice format", "Un design devine postare, story, copertă, A4 și banner."]],
    footer: "Un studio de design în browser, cu AI practic. Creat în Italia, deschis lumii.", product: "Produs", company: "Companie", legal: "Informații legale",
  },
  bg_bg: {
    value: [["Наистина безплатно", "Създаването и износът не струват нищо"], ["Работи в браузъра", "Без изтегляне и винаги обновено"], ["Поверителност на първо място", "Файловете ти остават твои"], ["Създадено в Италия", "Направено с грижа за тези, които творят"]],
    eyebrow: "Професионални инструменти · достъпни в безплатната бета",
    title: "От празната страница до готовия дизайн, на едно място.",
    lead: "Премахни фона, изнеси прозрачни PNG файлове и адаптирай дизайна към всеки формат, без да сменяш приложението.",
    tools: [["Чисто премахване на фона", "Изрежи хора и продукти, заедно с косата и прозрачността."], ["Износ на прозрачен PNG", "Файлове с висока резолюция за печат, уеб и опаковки."], ["Преоразмеряване за всеки формат", "Един дизайн става публикация, story, корица, A4 и банер."]],
    footer: "Дизайн студио в браузъра с практичен ИИ. Създадено в Италия, отворено към света.", product: "Продукт", company: "Компания", legal: "Правна информация",
  },
  hr_hr: {
    value: [["Doista besplatno", "Stvaranje i izvoz ne koštaju ništa"], ["Radi u pregledniku", "Bez preuzimanja i uvijek ažurno"], ["Privatnost na prvom mjestu", "Tvoje datoteke ostaju tvoje"], ["Nastalo u Italiji", "Izgrađeno s pažnjom za one koji stvaraju"]],
    eyebrow: "Profesionalni alati · dostupni u besplatnoj beti",
    title: "Od prazne stranice do gotovog dizajna, na jednom mjestu.",
    lead: "Ukloni pozadinu, izvezi prozirne PNG datoteke i prilagodi dizajn svakom formatu bez mijenjanja aplikacije.",
    tools: [["Čisto uklanjanje pozadine", "Izreži ljude i proizvode, uključujući kosu i prozirnost."], ["Izvoz prozirnog PNG-a", "Datoteke visoke razlučivosti za tisak, web i ambalažu."], ["Promjena veličine za svaki format", "Jedan dizajn postaje objava, story, naslovnica, A4 i baner."]],
    footer: "Dizajnerski studio u pregledniku s praktičnim AI-jem. Nastalo u Italiji, otvoreno svijetu.", product: "Proizvod", company: "Tvrtka", legal: "Pravne informacije",
  },
  sl_si: {
    value: [["Zares brezplačno", "Ustvarjanje in izvoz ne staneta nič"], ["Teče v brskalniku", "Brez prenosov in vedno posodobljeno"], ["Zasebnost na prvem mestu", "Tvoje datoteke ostanejo tvoje"], ["Ustvarjeno v Italiji", "Zgrajeno s skrbjo za tiste, ki ustvarjajo"]],
    eyebrow: "Profesionalna orodja · na voljo v brezplačni beti",
    title: "Od prazne strani do končanega dizajna, na enem mestu.",
    lead: "Odstrani ozadje, izvozi prosojne datoteke PNG in prilagodi dizajn vsakemu formatu brez menjave aplikacije.",
    tools: [["Čisto odstranjevanje ozadja", "Izreži ljudi in izdelke, vključno z lasmi in prosojnostjo."], ["Izvoz prosojnega PNG", "Datoteke visoke ločljivosti za tisk, splet in embalažo."], ["Sprememba velikosti za vsak format", "En dizajn postane objava, zgodba, naslovnica, A4 in pasica."]],
    footer: "Oblikovalski studio v brskalniku s praktično UI. Ustvarjeno v Italiji, odprto svetu.", product: "Izdelek", company: "Podjetje", legal: "Pravne informacije",
  },
  et_ee: {
    value: [["Päriselt tasuta", "Loomine ja eksport ei maksa midagi"], ["Töötab brauseris", "Ilma allalaadimiseta ja alati ajakohane"], ["Privaatsus ennekõike", "Sinu failid jäävad sinu omaks"], ["Loodud Itaalias", "Ehitatud hoolega neile, kes loovad"]],
    eyebrow: "Professionaalsed tööriistad · saadaval tasuta beetas",
    title: "Tühjast lehest valmis disainini, ühes kohas.",
    lead: "Eemalda taust, ekspordi läbipaistvad PNG-failid ja kohanda disain igasse formaati ilma rakendust vahetamata.",
    tools: [["Puhas tausta eemaldamine", "Lõika välja inimesed ja tooted, koos juuste ja läbipaistvusega."], ["Läbipaistva PNG eksport", "Kõrge eraldusvõimega failid trükiks, veebiks ja pakendiks."], ["Suuruse muutmine igale formaadile", "Ühest disainist saavad postitused, storyd, kaaned, A4 ja bännerid."]],
    footer: "Disainistuudio brauseris praktilise tehisaruga. Loodud Itaalias, avatud maailmale.", product: "Toode", company: "Ettevõte", legal: "Õigusteave",
  },
  lv_lv: {
    value: [["Patiesi bez maksas", "Veidošana un eksports neko nemaksā"], ["Darbojas pārlūkā", "Bez lejupielādes un vienmēr aktuāls"], ["Privātums vispirms", "Tavi faili paliek tavi"], ["Radīts Itālijā", "Būvēts ar rūpēm tiem, kas rada"]],
    eyebrow: "Profesionāli rīki · pieejami bezmaksas beta versijā",
    title: "No tukšas lapas līdz gatavam dizainam, vienā vietā.",
    lead: "Noņem fonu, eksportē caurspīdīgus PNG failus un pielāgo dizainu jebkuram formātam, nemainot lietotni.",
    tools: [["Tīra fona noņemšana", "Izgriez cilvēkus un produktus, arī matus un caurspīdīgumu."], ["Caurspīdīga PNG eksports", "Augstas izšķirtspējas faili drukai, tīmeklim un iepakojumam."], ["Izmēra maiņa katram formātam", "Viens dizains kļūst par ierakstu, stāstu, vāku, A4 un baneri."]],
    footer: "Dizaina studija pārlūkā ar praktisku MI. Radīts Itālijā, atvērts pasaulei.", product: "Produkts", company: "Uzņēmums", legal: "Juridiskā informācija",
  },
  lt_lt: {
    value: [["Tikrai nemokamai", "Kūrimas ir eksportas nieko nekainuoja"], ["Veikia naršyklėje", "Be atsisiuntimo ir visada atnaujinta"], ["Privatumas pirmiausia", "Tavo failai lieka tavo"], ["Sukurta Italijoje", "Kurta rūpestingai tiems, kurie kuria"]],
    eyebrow: "Profesionalūs įrankiai · prieinami nemokamoje beta versijoje",
    title: "Nuo tuščio lapo iki baigto dizaino, vienoje vietoje.",
    lead: "Pašalink foną, eksportuok permatomus PNG failus ir pritaikyk dizainą bet kuriam formatui nekeisdamas programos.",
    tools: [["Švarus fono šalinimas", "Iškirpk žmones ir produktus, kartu su plaukais ir permatomumu."], ["Permatomo PNG eksportas", "Didelės raiškos failai spaudai, internetui ir pakuotėms."], ["Dydžio keitimas kiekvienam formatui", "Vienas dizainas tampa įrašu, istorija, viršeliu, A4 ir baneriu."]],
    footer: "Dizaino studija naršyklėje su praktišku DI. Sukurta Italijoje, atvira pasauliui.", product: "Produktas", company: "Įmonė", legal: "Teisinė informacija",
  },
  uk_ua: {
    value: [["Справді безкоштовно", "Створення та експорт нічого не коштують"], ["Працює у браузері", "Без завантаження і завжди актуально"], ["Конфіденційність передусім", "Твої файли залишаються твоїми"], ["Створено в Італії", "Зроблено з турботою для тих, хто творить"]],
    eyebrow: "Професійні інструменти · доступні в безкоштовній беті",
    title: "Від чистого аркуша до готового дизайну, в одному місці.",
    lead: "Прибери тло, експортуй прозорі PNG і адаптуй дизайн під будь-який формат, не змінюючи застосунок.",
    tools: [["Чисте прибирання тла", "Вирізай людей і продукти, разом із волоссям і прозорістю."], ["Експорт прозорого PNG", "Файли високої роздільності для друку, вебу та паковання."], ["Зміна розміру під кожен формат", "Один дизайн стає дописом, історією, обкладинкою, A4 і банером."]],
    footer: "Студія дизайну у браузері з практичним ШІ. Створено в Італії, відкрито світові.", product: "Продукт", company: "Компанія", legal: "Правова інформація",
  },
  be_by: {
    value: [["Сапраўды бясплатна", "Стварэнне і экспарт нічога не каштуюць"], ["Працуе ў браўзеры", "Без спампоўвання і заўсёды актуальна"], ["Прыватнасць перш за ўсё", "Твае файлы застаюцца тваімі"], ["Створана ў Італіі", "Зроблена з клопатам для тых, хто стварае"]],
    eyebrow: "Прафесійныя інструменты · даступныя ў бясплатнай беце",
    title: "Ад чыстага аркуша да гатовага дызайну, у адным месцы.",
    lead: "Прыбяры фон, экспартуй празрыстыя PNG і прыстасуй дызайн да любога фармату, не мяняючы праграму.",
    tools: [["Чыстае прыбіранне фону", "Выразай людзей і прадукты, разам з валасамі і празрыстасцю."], ["Экспарт празрыстага PNG", "Файлы высокай раздзяляльнасці для друку, вэбу і пакавання."], ["Змена памеру пад кожны фармат", "Адзін дызайн становіцца допісам, гісторыяй, вокладкай, A4 і банерам."]],
    footer: "Студыя дызайну ў браўзеры з практычным ШІ. Створана ў Італіі, адкрыта свету.", product: "Прадукт", company: "Кампанія", legal: "Прававая інфармацыя",
  },
  sq_al: {
    value: [["Vërtet falas", "Krijimi dhe eksportimi nuk kushtojnë asgjë"], ["Punon në shfletues", "Pa shkarkim dhe gjithmonë i përditësuar"], ["Privatësia së pari", "Skedarët e tu mbeten të tutë"], ["Krijuar në Itali", "Ndërtuar me kujdes për ata që krijojnë"]],
    eyebrow: "Mjete profesionale · të disponueshme në betën falas",
    title: "Nga faqja bosh te dizajni i përfunduar, në një vend të vetëm.",
    lead: "Hiq sfondin, eksporto PNG të tejdukshme dhe përshtat një dizajn për çdo format pa ndërruar aplikacion.",
    tools: [["Heqje e pastër e sfondit", "Prit persona dhe produkte, përfshirë flokët dhe tejdukshmërinë."], ["Eksport PNG i tejdukshëm", "Skedarë me rezolucion të lartë për shtyp, web dhe paketim."], ["Ripërmasim për çdo format", "Një dizajn bëhet postim, story, kopertinë, A4 dhe baner."]],
    footer: "Një studio dizajni në shfletues me IA praktike. Krijuar në Itali, e hapur ndaj botës.", product: "Produkti", company: "Kompania", legal: "Ligjore",
  },
  ca_es: {
    value: [["Gratis de debò", "Crear i exportar no costa res"], ["Funciona al navegador", "Sense descàrregues i sempre actualitzat"], ["Privadesa primer", "Els teus fitxers continuen sent teus"], ["Creat a Itàlia", "Fet amb cura per a qui crea"]],
    eyebrow: "Eines professionals · disponibles a la beta gratuïta",
    title: "De la pàgina en blanc al disseny acabat, en un sol lloc.",
    lead: "Treu el fons, exporta PNG transparents i adapta un disseny a qualsevol format sense canviar d'aplicació.",
    tools: [["Retall net del fons", "Retalla persones i productes, cabell i transparències incloses."], ["Exportació PNG transparent", "Fitxers d'alta resolució a punt per a impremta, web i packaging."], ["Canviar la mida en multiformat", "Un disseny esdevé publicacions, stories, portades, A4 i bàners."]],
    footer: "Un estudi de disseny al navegador amb IA pràctica. Fet a Itàlia, obert al món.", product: "Producte", company: "Empresa", legal: "Legal",
  },
  eu_es: {
    value: [["Benetan doan", "Sortzeak eta esportatzeak ez du ezer balio"], ["Nabigatzailean dabil", "Deskargarik gabe eta beti eguneratuta"], ["Pribatutasuna lehenik", "Zure fitxategiak zureak dira oraindik"], ["Italian sortua", "Sortzen dutenentzat arretaz egina"]],
    eyebrow: "Tresna profesionalak · doako betan eskuragarri",
    title: "Orri zuritik diseinu amaituraino, leku bakarrean.",
    lead: "Kendu atzeko planoa, esportatu PNG gardenak eta egokitu diseinua formatu guztietara aplikazioz aldatu gabe.",
    tools: [["Atzeko planoaren ebaketa garbia", "Ebaki pertsonak eta produktuak, ilea eta gardentasuna barne."], ["PNG gardenaren esportazioa", "Bereizmen handiko fitxategiak inprimategirako, weberako eta ontzietarako."], ["Tamaina aldatu formatu bakoitzera", "Diseinu bat argitalpen, istorio, azal, A4 eta banner bihurtzen da."]],
    footer: "Nabigatzaileko diseinu estudioa AA praktikoarekin. Italian egina, mundura irekia.", product: "Produktua", company: "Enpresa", legal: "Legezkoa",
  },
  ga_ie: {
    value: [["Saor in aisce i ndáiríre", "Ní chosnaíonn cruthú ná easpórtáil aon rud"], ["Oibríonn sé sa bhrabhsálaí", "Gan íoslódáil agus cothrom le dáta i gcónaí"], ["Príobháideachas ar dtús", "Fanann do chuid comhad leatsa"], ["Cruthaithe san Iodáil", "Tógtha go cúramach dóibh siúd a chruthaíonn"]],
    eyebrow: "Uirlisí gairmiúla · ar fáil sa bheta saor in aisce",
    title: "Ón leathanach bán go dtí an dearadh críochnaithe, in aon áit amháin.",
    lead: "Bain an cúlra, easpórtáil comhaid PNG trédhearcacha agus cuir dearadh in oiriúint do gach formáid gan aip a athrú.",
    tools: [["Baint ghlan an chúlra", "Gearr amach daoine agus táirgí, gruaig agus trédhearcacht san áireamh."], ["Easpórtáil PNG trédhearcach", "Comhaid ardtaifigh réidh do chló, gréasán agus pacáistiú."], ["Athmhéadú do gach formáid", "Éiríonn dearadh amháin ina phostáil, stór, clúdach, A4 agus meirge."]],
    footer: "Stiúideo deartha sa bhrabhsálaí le IS praiticiúil. Déanta san Iodáil, oscailte don domhan.", product: "Táirge", company: "Cuideachta", legal: "Dlíthiúil",
  },
  mt_mt: {
    value: [["Tassew b'xejn", "Il-ħolqien u l-esportazzjoni ma jiswew xejn"], ["Jaħdem fil-browser", "Bla tniżżil u dejjem aġġornat"], ["Privatezza l-ewwel", "Il-fajls tiegħek jibqgħu tiegħek"], ["Maħluq fl-Italja", "Mibni bir-reqqa għal min joħloq"]],
    eyebrow: "Għodod professjonali · disponibbli fil-beta b'xejn",
    title: "Mill-paġna vojta sad-disinn lest, f'post wieħed.",
    lead: "Neħħi l-isfond, esporta PNG trasparenti u adatta disinn għal kull format mingħajr ma tbiddel applikazzjoni.",
    tools: [["Tneħħija nadifa tal-isfond", "Aqta' nies u prodotti, inkluż xagħar u trasparenza."], ["Esportazzjoni PNG trasparenti", "Fajls b'riżoluzzjoni għolja għall-istampar, il-web u l-ippakkjar."], ["Ibdel id-daqs għal kull format", "Disinn wieħed isir post, story, qoxra, A4 u banner."]],
    footer: "Studjo tad-disinn fil-browser b'IA prattika. Magħmul fl-Italja, miftuħ għad-dinja.", product: "Prodott", company: "Kumpanija", legal: "Legali",
  },
  is_is: {
    value: [["Raunverulega ókeypis", "Að skapa og flytja út kostar ekkert"], ["Virkar í vafranum", "Engin niðurhal og alltaf uppfært"], ["Persónuvernd fyrst", "Skrárnar þínar verða áfram þínar"], ["Skapað á Ítalíu", "Byggt af alúð fyrir þau sem skapa"]],
    eyebrow: "Fagleg verkfæri · fáanleg í ókeypis betaútgáfu",
    title: "Frá auðu blaði að fullbúinni hönnun, á einum stað.",
    lead: "Fjarlægðu bakgrunninn, fluttu út gagnsæjar PNG-skrár og aðlagaðu hönnun að hverju sniði án þess að skipta um forrit.",
    tools: [["Hrein fjarlæging bakgrunns", "Klipptu út fólk og vörur, líka hár og gagnsæi."], ["Útflutningur á gagnsæju PNG", "Skrár í hárri upplausn fyrir prent, vef og umbúðir."], ["Breyta stærð fyrir hvert snið", "Ein hönnun verður að færslu, sögu, kápu, A4 og borða."]],
    footer: "Hönnunarstofa í vafranum með hagnýtri gervigreind. Gert á Ítalíu, opið heiminum.", product: "Vara", company: "Fyrirtæki", legal: "Lagalegt",
  },
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function applicaEditorialeCompleto(html: string, locale: LandingLocale): string {
  if (locale === "it_it") return html;
  const c = COPY[locale];
  // ⚠️ Gli attributi `data-od-slot` sono i punti che il pannello Admin sa
  // riscrivere (voce 44, 13/8). Queste due sezioni vengono ricostruite qui per
  // tutte le lingue tranne l'italiano, quindi i segnaposti di `_landing.html`
  // non arrivano mai al browser: toglierli da qui spegne la modifica di
  // vantaggi e funzioni gratuite in 36 lingue su 37, in silenzio.
  const benefits = `<section class="benefits container" data-od-id="benefits">${c.value.map(([h, p], i) => `<div class="benefit"><div><h4 data-od-slot="benefits.${i + 1}.title">${esc(h)}</h4><p data-od-slot="benefits.${i + 1}.body">${esc(p)}</p></div></div>`).join("")}</section>`;
  const feature = `<section class="sec container" id="gratis" data-od-id="gratis"><div class="sec-head"><span class="eyebrow" data-od-slot="gratis.eyebrow">${esc(c.eyebrow)}</span><h2 data-od-slot="gratis.title">${esc(c.title)}</h2><p class="lead" data-od-slot="gratis.lead">${esc(c.lead)}</p></div><div class="free-grid">${c.tools.map(([h, p], i) => `<article class="card free-card"><h3 data-od-slot="gratis.${i + 1}.title">${esc(h)}</h3><p data-od-slot="gratis.${i + 1}.body">${esc(p)}</p></article>`).join("")}</div></section>`;
  html = html.replace(/<section class="benefits container"[\s\S]*?<section class="sec container" id="template"/, `${benefits}${feature}<section class="sec container" id="template"`);
  html = html.replace(/<footer class="pagefoot"[\s\S]*?<\/footer>/, `<footer class="pagefoot" data-od-id="footer"><div class="container foot-grid"><div><span class="wordmark wordmark--light">Immaginia</span><p>${esc(c.footer)}</p></div><div><h4>${esc(c.product)}</h4><a href="/demo">Editor</a><a href="/gallery">Community</a><a href="/prezzi">Pro</a></div><div><h4>${esc(c.company)}</h4><a href="/blog">Blog</a><a href="/roadmap">Roadmap</a><a href="mailto:info@immaginia.com">Contact</a></div><div><h4>${esc(c.legal)}</h4><a href="/privacy">Privacy</a><a href="/termini">Terms</a></div></div><div class="container"><p class="foot-legal">${esc(RIGA_SOCIETA_EN)}</p></div></footer>`);
  return html;
}
