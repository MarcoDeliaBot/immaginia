import fs from "fs";
import path from "path";
import { unstable_cache } from "next/cache";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { auth } from "@/auth";
import { getPublishedPageContent } from "@/lib/server/page-content-store";
import {
  applySectionOverrides,
  injectPageBlocks,
} from "@/lib/page-content-html";
import { themeToCssVariables } from "@/lib/page-content";
import { urlFotoCampagna } from "./foto-campagna-per-lingua";
import { esempioPromoPerMercato } from "./esempio-per-mercato";
import { applicaEditorialeCompleto } from "@/lib/landing-editorial";
import { db } from "@/db/drizzle";
import { projects } from "@/db/schema";
import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";
import { sezioneNumeriVeri } from "@/features/marketing/numeri-veri-home";
import {
  landingDirection,
  landingLocale,
  localizeLandingHtml,
} from "@/lib/landing-locales";

import { PillolaTemaHome } from "./pillola-tema-home";
import "./immaginia-landing.css";

// ── LE ETICHETTE DELLA PILLOLA (voce 132-C, lettera 376/379) ──
// Le quattro parole esistono GIÀ nei dizionari (tradotte in 36/36: MISURA-376,
// §i18n) — duplicarle in CORE_COPY era «l'unico esito peggiore». La risoluzione
// è lato server e i quattro risultati arrivano all'isola come prop: il
// pacchetto del browser non vede nemmeno un dizionario. L'inglese porta le
// sue da `en-dash` (le chiavi dell'aspetto furono estratte da `en`, voce 32).
import { enDash } from "@/lib/i18n/en-dash";
import { it } from "@/lib/i18n/it";
import { pt } from "@/lib/i18n/pt";
import { ru } from "@/lib/i18n/ru";
import { ar } from "@/lib/i18n/ar";
import { zh } from "@/lib/i18n/zh";
import { ja } from "@/lib/i18n/ja";
import { ko } from "@/lib/i18n/ko";

type Etichette = { gruppo: string; giorno: string; notte: string; sistema: string };
const prendi = (d: Record<string, string>): Etichette => ({
  gruppo: d["tema.aspetto"],
  giorno: d["tema.chiaro"],
  notte: d["tema.scuro"],
  sistema: d["tema.automatico"],
});
const ETICHETTE_PER_MERCATO: Record<string, Etichette> = {
  it_it: prendi(it as Record<string, string>),
  en_us: prendi(enDash as Record<string, string>),
  pt_pt: prendi(pt as Record<string, string>),
  ru_ru: prendi(ru as Record<string, string>),
  ar_sa: prendi(ar as Record<string, string>),
  zh_cn: prendi(zh as Record<string, string>),
  zh_tw: prendi(zh as Record<string, string>),
  ja_jp: prendi(ja as Record<string, string>),
  ko_kr: prendi(ko as Record<string, string>),
};

const NAV_GUEST = `<a href="/sign-in" class="btn btn-quiet hide-mobile">Accedi</a>
      <a href="/sign-up" class="btn btn-magia btn-sm" data-od-id="nav-cta">Crea gratis</a>`;

const NAV_LOGGED = `<a href="/dashboard" class="btn btn-magia btn-sm" data-od-id="nav-cta">Vai alla dashboard →</a>`;

type LandingTemplate = {
  id: string;
  name: string;
  width: number;
  height: number;
  image: string;
};

const getLandingTemplates = unstable_cache(
  async (): Promise<{ count: number; items: LandingTemplate[] }> => {
    const builtins: LandingTemplate[] = BUILTIN_TEMPLATES.map((template) => ({
      id: template.id,
      name: template.name,
      width: template.width,
      height: template.height,
      image: template.thumbnailUrl,
    }));
    try {
      const where = and(
        eq(projects.isTemplate, true),
        isNull(projects.deletedAt),
        isNotNull(projects.thumbnailUrl),
      );
      const [rows, totals] = await Promise.all([
        db
          .select({
            id: projects.id,
            name: projects.name,
            width: projects.width,
            height: projects.height,
          })
          .from(projects)
          .where(where)
          .orderBy(desc(projects.updatedAt))
          .limit(8),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(projects)
          .where(where),
      ]);
      const dynamicItems = rows.map((template) => ({
        ...template,
        image: `/api/img/template/${encodeURIComponent(template.id)}`,
      }));
      return {
        count: builtins.length + Number(totals[0]?.count ?? 0),
        items: [...dynamicItems, ...builtins].slice(0, 11),
      };
    } catch {
      // Landing sempre disponibile anche durante una manutenzione Neon.
      return { count: builtins.length, items: builtins.slice(0, 11) };
    }
  },
  ["landing-real-templates-v1"],
  { revalidate: 60, tags: ["landing-templates"] },
);

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] as string);

const renderTemplateSection = (
  templates: { count: number; items: LandingTemplate[] },
  destination: string,
) => `<section class="sec container" id="template" data-od-id="template">
    <div class="row-between" style="margin-bottom:36px;align-items:flex-end;flex-wrap:wrap;gap:16px;">
      <div class="sec-head" style="margin:0;">
        <span class="eyebrow">Parti da un template vero</span>
        <h2 style="margin-top:14px;">${templates.count} modelli reali, gratuiti e modificabili.</h2>
      </div>
      <a href="/modelli" class="btn btn-ghost btn-arrow">Vedi tutti i modelli</a>
    </div>
    <div class="tpl-grid" data-testid="landing-real-templates">
      ${templates.items
        .map(
          (template, index) => `<a class="tpl" data-od-id="tpl-${index + 1}" href="${destination}" aria-label="Usa ${escapeHtml(template.name)}">
        <div class="thumb real"><img src="${escapeHtml(template.image)}" alt="${escapeHtml(template.name)}" loading="lazy" decoding="async"></div>
        <div class="cap"><span>${escapeHtml(template.name)}</span><small>${template.width}×${template.height} px</small></div>
      </a>`,
        )
        .join("\n")}
    </div>
  </section>`;

// Landing v2 — session-aware: se l'utente è loggato, la nav lo porta alla dashboard.
export async function LocalizedLandingPage({
  locale,
}: {
  locale: string;
}) {
  // Contenuti pubblicati dall'editor pagine (26/7). Fino a oggi si potevano
  // salvare e non li leggeva nessuno: si pubblicava e non cambiava niente.
  // `getPublishedPageContent` torna null se la tabella non c'è o è vuota, e
  // allora la landing resta esattamente quella di prima: la homepage non deve
  // MAI dipendere da questa tabella per esistere.
  const [session, templates, published] = await Promise.all([
    auth(),
    getLandingTemplates(),
    getPublishedPageContent("home").catch(() => null),
  ]);

  let html = fs.readFileSync(
    path.join(process.cwd(), "src/app/(marketing)/_landing.html"),
    "utf8",
  );

  if (session?.user) {
    html = html.replace(NAV_GUEST, NAV_LOGGED);
    // anche il CTA hero cambia invito
    html = html.replace(
      ">Crea gratis il tuo primo progetto</a>",
      ">Apri i tuoi progetti →</a>",
    );
    html = html.replace(
      'href="/sign-up" class="btn btn-magia btn-lg" data-od-id="hero-cta"',
      'href="/dashboard" class="btn btn-magia btn-lg" data-od-id="hero-cta"',
    );
  }

  const templateDestination = session?.user ? "/dashboard" : "/sign-up";
  // Forma a funzione: i nomi dei modelli arrivano dal database, cioè da chi
  // crea i progetti. Come stringa, un nome con `$&` o `$'` dentro finirebbe
  // interpretato da `String.replace` e si porterebbe in pagina pezzi di
  // landing duplicati.
  html = html.replace(
    /<section class="sec container" id="template"[\s\S]*?<\/section>/,
    () => renderTemplateSection(templates, templateDestination),
  );
  // VOCE 25 (lettera 436): il blocco «I numeri di Immaginia» — quattro cifre
  // contate dalle fonti del prodotto (mai scritte a mano), subito prima dei
  // template che le dimostrano.
  html = html.replace(
    /<section class="sec container" id="template"/,
    () => `${sezioneNumeriVeri(locale)}<section class="sec container" id="template"`,
  );
  html = html.replaceAll("4.000+ template", `${templates.count} template reali`);
  html = localizeLandingHtml(html, locale, templates.count);
  html = applicaEditorialeCompleto(html, locale as Parameters<typeof applicaEditorialeCompleto>[1]);
  html = applySectionOverrides(html, published);
  html = injectPageBlocks(html, published);
  // ── IL LINK ALLA ROADMAP SEGUE LA LINGUA DELLA HOME (19/8, visto da Marco) ──
  // Il template porta `href="/roadmap"`, e fino al 19/8 andava bene: quella
  // pagina era in italiano, quindi dalla home italiana il clic arrivava nel
  // posto giusto — e sbagliava per tutte le altre lingue senza che si vedesse.
  // Dal 19/8 `/roadmap` e' la versione INGLESE (voce 186), e lo stesso link ha
  // cominciato a portare un italiano su una pagina inglese. ⚠️ Il difetto e'
  // nato SENZA CHE NESSUNO TOCCASSE QUESTA RIGA: e' cambiata la pagina in fondo
  // al link. Per questo una prova deve seguire il PERCORSO che fa una persona,
  // non guardare le pagine una per una.
  //
  // ⚠️ E STA QUI, IN FONDO, NON DENTRO `localizeLandingHtml`. Primo tentativo:
  // era la', e funzionava soltanto per l'italiano — perche' subito dopo
  // `applicaEditorialeCompleto` ricostruisce il footer tradotto per ogni lingua
  // TRANNE l'italiano, che quell'elenco non ha, e cosi' cancellava la
  // riscrittura proprio dove serviva. Messa dopo l'ultima trasformazione vale
  // sempre, qualunque cosa succeda prima.
  html = html.replaceAll('href="/roadmap"', `href="/${locale}/roadmap"`);
  // VOCE 294 (lettera 229): la pagina dell'onestà segue il piede, stessa sorte
  html = html.replaceAll('href="/onesta"', `href="/${locale}/onesta"`);

  // Foto campagna (VOCE 25 — primo pezzo per mercato): la scelta è PURA
  // (urlFotoCampagna) e il risultato arriva al CSS come variabile
  // `--foto-campagna` scritta dal server sul contenitore. Vince la foto DEL
  // MERCATO (`hero-campaign-<locale>.png`), se non c'è quella comune; senza
  // nessuna, niente layer foto e resta il segnaposto.
  const urlCampagna = urlFotoCampagna(locale, (url) =>
    fs.existsSync(path.join(process.cwd(), `public${url}`)),
  );
  const hasCampaign = Boolean(urlCampagna);

  // ── VOCE 25, tranche 2 (incarico 4): IL CONTENUTO DELL'ESEMPIO per mercato ──
  // L'ec-promo nell'editor showcase («SALDI -40%») era identico in italiano
  // per tutti i mercati. La sostituzione è a stringa, come per il link alla
  // roadmap: il ripiego è il testo di oggi, quindi un mercato senza contenuto
  // dedicato non cambia un pixel.
  const promo = esempioPromoPerMercato(locale);
  html = html.replace(
    '<span class="ec-kick">Solo online</span>',
    `<span class="ec-kick">${promo.kick}</span>`,
  );
  html = html.replace(
    /<span class="ec-big">SALDI<br>FINO AL<br><b>-40%<\/b><\/span>/,
    () => `<span class="ec-big">${promo.big}</span>`,
  );
  html = html.replaceAll(">Acquista ora</span>", `>${promo.cta}</span>`);
  html = html.replace(
    '<span class="ec-fine">Offerta valida fino al 30/06</span>',
    `<span class="ec-fine">${promo.fine}</span>`,
  );
  // il telefono specchia solo il big e la cta
  html = html.replace(
    /SALDI<br>FINO AL<br>(<span[^>]*>-40%<\/span>)/,
    promo.big.replace("<b>", "<span style=\"color:var(--magia,#7C3AED);\">").replace("</b>", "</span>"),
  );
  html = html.replace(
    '>Acquista ora</span>',
    `>${promo.cta}</span>`,
  );

  // Le variabili del tema come oggetto style: React accetta le custom
  // property, e così non serve iniettare un tag <style> nella pagina.
  const themeVars = published?.theme
    ? (themeToCssVariables(published.theme) as React.CSSProperties)
    : undefined;

  const etichettePillola =
    ETICHETTE_PER_MERCATO[locale] ?? ETICHETTE_PER_MERCATO.en_us;

  return (
    <>
    <PillolaTemaHome etichette={etichettePillola} />
    <div
      lang={landingLocale(locale).language}
      dir={landingDirection(locale)}
      data-writing-system={
        landingLocale(locale).language.startsWith("ar-")
          ? "arabic"
          : /^(zh|ja|ko)-/.test(landingLocale(locale).language)
            ? "cjk"
            : "latin"
      }
      className={hasCampaign ? "has-campaign" : undefined}
      style={
        urlCampagna
          ? ({
              ...themeVars,
              "--foto-campagna": `url('${urlCampagna}')`,
            } as React.CSSProperties)
          : themeVars
      }
      dangerouslySetInnerHTML={{ __html: html }}
    />
    </>
  );
}
