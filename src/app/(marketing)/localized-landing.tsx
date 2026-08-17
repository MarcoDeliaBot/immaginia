import fs from "fs";
import path from "path";
import { unstable_cache } from "next/cache";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { auth } from "@/auth";
import {
  getDraftPageContent,
  getPublishedPageContent,
} from "@/lib/server/page-content-store";
import {
  applySectionOverrides,
  injectPageBlocks,
} from "@/lib/page-content-html";
import { themeToCssVariables } from "@/lib/page-content";
import { applicaSezioniHome } from "@/lib/home-sezioni-html";
import { CAMPO_PER_CHIAVE, type SezioniHome } from "@/lib/home-sezioni";
import { applicaEditorialeCompleto } from "@/lib/landing-editorial";
import { db } from "@/db/drizzle";
import { projects } from "@/db/schema";
import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";
import {
  landingDirection,
  landingLocale,
  localizeLandingHtml,
} from "@/lib/landing-locales";

import "./immaginia-landing.css";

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
        <span class="eyebrow" data-od-slot="template.eyebrow">Parti da un template vero</span>
        <h2 style="margin-top:14px;">${templates.count} modelli reali, gratuiti e modificabili.</h2>
      </div>
      <a href="/modelli" class="btn btn-ghost btn-arrow" data-od-slot="template.cta">Vedi tutti i modelli</a>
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
  anteprima = false,
  sezioniHomeForzate,
}: {
  locale: string;
  /**
   * Un modello di sezioni imposto da fuori, **solo per le prove del browser**
   * (`/dev/home-sezioni-preview`, che in produzione non esiste). Serve a
   * guardare con gli occhi ciò che le prove unitarie verificano sulle stringhe:
   * che un titolo riscritto esca davvero grande in cima e che una sezione
   * nascosta sparisca dallo schermo, non solo dall'HTML.
   */
  sezioniHomeForzate?: SezioniHome | null;
  /**
   * Rende la **bozza** invece di ciò che è pubblicato.
   *
   * ⚠️ Chi può passare `true` lo decide la pagina che chiama, non questa
   * funzione: l'unica che lo fa è `/admin/anteprima/[locale]`, che controlla
   * la sessione superuser sul server. Qui non arriva niente dalla stringa di
   * richiesta, e non deve arrivarci mai: un `?anteprima=1` leggibile da
   * chiunque mostrerebbe al pubblico un testo non ancora approvato.
   */
  anteprima?: boolean;
}) {
  // Contenuti pubblicati dall'editor pagine (26/7). Fino a oggi si potevano
  // salvare e non li leggeva nessuno: si pubblicava e non cambiava niente.
  // `getPublishedPageContent` torna null se la tabella non c'è o è vuota, e
  // allora la landing resta esattamente quella di prima: la homepage non deve
  // MAI dipendere da questa tabella per esistere.
  const [session, templates, published] = await Promise.all([
    auth(),
    getLandingTemplates(),
    (anteprima
      ? getDraftPageContent("home")
      : getPublishedPageContent("home")
    ).catch(() => null),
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
  html = html.replace(
    /<section class="sec container" id="template"[\s\S]*?<\/section>/,
    renderTemplateSection(templates, templateDestination),
  );
  html = html.replaceAll("4.000+ template", `${templates.count} template reali`);
  html = localizeLandingHtml(html, locale, templates.count);
  html = applicaEditorialeCompleto(html, locale as Parameters<typeof applicaEditorialeCompleto>[1]);
  html = applySectionOverrides(html, published);

  // ── LE SEZIONI STORICHE, MODIFICABILI (voce 44, 13/8) ──────────────────────
  //
  // ⚠️ **Va DOPO la traduzione, e non è un dettaglio d'ordine.** Le riscritture
  // sono salvate per lingua: applicarle prima vorrebbe dire vederle sostituire
  // dalla traduzione un attimo dopo. Applicarle dopo vuol dire che ogni home
  // riceve **solo** la riscrittura scritta per la SUA lingua — e che una frase
  // battuta in italiano non compare sulla home giapponese.
  //
  // (È esattamente il difetto della riga qui sopra, `applySectionOverrides` del
  // 26/7, che vale invece per tutte le lingue insieme. Resta al suo posto
  // perché i contenuti già salvati continuino a comportarsi come prima: la
  // migrazione al modello nuovo li copia lingua per lingua, e da lì in poi si
  // correggono uno alla volta dal pannello.)
  const sezioniHome = sezioniHomeForzate ?? published?.home ?? null;
  html = applicaSezioniHome(html, sezioniHome, locale);
  html = injectPageBlocks(html, published);

  // Foto campagna: se il file esiste, attiva il layer foto nel mockup editor
  // (classe `has-campaign`). Senza file, nessuna richiesta 404 e resta il
  // segnaposto. Basta caricare public/hero-campaign.png perché appaia.
  //
  // ⚠️ Dal 13/8 la classe si accende **anche** quando il pannello ha scelto
  // un'altra foto (voce 44): senza, chi sceglie un'immagine dal catalogo la
  // vedrebbe sparire nel nulla perché il file predefinito non c'è.
  //
  // ⚠️ **Niente `!` su questa strada.** Il nome della variabile CSS si legge dal
  // registro, e se un giorno quel campo cambiasse nome un'asserzione di
  // non-nullità farebbe esplodere **la homepage**, non il pannello. Qui una
  // chiave mancante vale «nessuna foto scelta», che è il comportamento di
  // sempre: la pagina resta in piedi.
  const campoFoto = CAMPO_PER_CHIAVE.get("hero.foto")?.campo;
  const fotoScelta = campoFoto?.variabileCss
    ? sezioniHome?.immagini["hero.foto"]
    : undefined;
  const hasCampaign =
    Boolean(fotoScelta) ||
    fs.existsSync(path.join(process.cwd(), "public/hero-campaign.png"));

  // Le variabili del tema come oggetto style: React accetta le custom
  // property, e così non serve iniettare un tag <style> nella pagina.
  //
  // La foto della campagna viaggia con loro: è una variabile e non un `style`
  // sul singolo elemento perché quella foto la dipingono **tre** regole del
  // CSS — il livello sulla tela e le due miniature del pannello rimuovi-sfondo
  // — e cambiarne una sola lascerebbe le altre due sulla foto vecchia.
  const themeVars: React.CSSProperties | undefined =
    published?.theme || fotoScelta
      ? {
          ...(published?.theme
            ? (themeToCssVariables(published.theme) as React.CSSProperties)
            : {}),
          ...(fotoScelta && campoFoto?.variabileCss
            ? { [campoFoto.variabileCss]: `url('${fotoScelta}')` }
            : {}),
        }
      : undefined;

  return (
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
      style={themeVars}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
