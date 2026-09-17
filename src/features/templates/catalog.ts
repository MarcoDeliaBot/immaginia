// ─────────────────────────────────────────────────────────────────────────────
// CATALOGO TEMPLATE per la SEO (LEVA 1, 22/7) — la fonte unica per le pagine
// pubbliche /modelli. Unisce i template BUILT-IN (dal file, o dalla loro riga
// di database una volta seminati — voce 192, vedi buildCatalog) e quelli
// DINAMICI del DB (project con isTemplate=true), li raggruppa in categorie
// dedotte dal FORMATO (nessun campo categoria esiste ancora) e genera gli
// slug. Server-only: usa `db`. Avvolto in unstable_cache (ISR) come la landing.
// ─────────────────────────────────────────────────────────────────────────────
import { unstable_cache } from "next/cache";
import { and, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { projects } from "@/db/schema";
import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";
import { mercatoDi } from "@/lib/griglia-mercato";

// ── LE CATEGORIE VIVO IN `categorie.ts` (voce 275, 31/8) ─────────────────────
// Tipi, CATEGORIES, getCategory, categorySlugOf, slugify e dimLabel sono puri
// e da oggi stanno nel file loro, importabile anche dalle prove unitarie senza
// drizzle finto. Qui restano RIESPORTATI: ogni chiamante di questo modulo non
// cambia una riga, e la fonte unica per le pagine /modelli resta questo file.
import {
  CATEGORIES,
  slugCategoriaDi,
  categorySlugOf,
  dimLabel,
  getCategory,
  slugify,
  type Category,
  type TemplateFaq,
} from "./categorie";

export type { Category, TemplateFaq };
export { CATEGORIES, categorySlugOf, dimLabel, getCategory, slugify };

export type CatalogTemplate = {
  id: string;
  name: string;
  width: number;
  height: number;
  isPro: boolean;
  /** URL immagine anteprima (built-in: /templates/*.png; db: preview API) */
  thumb: string;
  categorySlug: string;
  /** slug del template (unico dentro la categoria) */
  slug: string;
  source: "builtin" | "db";
  /**
   * Nome da usare in titolo e descrizione. Coincide con `name`, tranne quando
   * due modelli della stessa categoria si chiamano uguale: in quel caso porta
   * un ordinale, così le due pagine non si presentano a Google con lo STESSO
   * titolo — cioè non competono fra loro (audit SEO 25/7).
   */
  metaName: string;
  /** true se il nome è duplicato: utile a segnalarlo in Admin. */
  duplicateName?: boolean;
  /** La categoria di MERCATO (voce 261) per i template della griglia:
   * undefined per i built-in storici e per i template degli utenti. */
  mercato?: string;
  /**
   * Quando è stato toccato l'ultima volta, in ISO. `null` per i built-in, che
   * non hanno una data: nascono col codice.
   *
   * ⚠️ SERVE A DUE COSE, ed è nata perché mancavano entrambe (7/8, voce 33).
   * (1) La **sitemap**: fino a oggi scriveva `lastModified: now` su ogni
   * pagina, cioè dichiarava a Google che tutte e settantasette cambiano ogni
   * giorno — una data che non porta informazione è una data che si smette di
   * leggere. (2) La **promessa pubblica**: `/immaginia-vs-canva` dice «Decine,
   * e ne nascono ogni giorno», e senza una data quella frase non è né vera né falsa: è
   * invisibile. Con la data si può misurare, e quindi difendere.
   */
  aggiornatoIl?: string | null;
};

// ── FAQ comuni riusabili ──────────────────────────────────────────────
// (voce 275: il blocco puro — FAQ, CATEGORIES, getCategory, categorySlugOf,
// slugify, dimLabel — è in `./categorie`, che questo file riesporta.)

const buildCatalog = async (): Promise<CatalogTemplate[]> => {
  // ── LA RIGA DEL DATABASE GOVERNA IL BUILT-IN, QUANDO ESISTE (voce 192) ──
  // La semina (`POST /api/templates/seed-builtins`) porta i built-in nella
  // tabella `project` con gli stessi id, così il pannello admin li può
  // rinominare, riservare o togliere. Da quel momento la verità è la riga:
  // il file resta il ripiego per chi non è ancora stato seminato e per quando
  // il database non risponde. Tre vincoli, tutti qui:
  //   • gli INDIRIZZI non si sdoppiano e non si spostano: il built-in tiene
  //     il suo posto in fila (ordine del file) anche quando i dati vengono
  //     dalla riga, e finché il nome non cambia lo slug è lo stesso;
  //   • niente doppioni: le righe con id da built-in NON rientrano fra i
  //     dinamici;
  //   • «tolto dal pannello» vale davvero: la riga esiste ma è cancellata o
  //     spubblicata → il modello sparisce dal catalogo, il file non lo
  //     resuscita. Per questo la domanda sulle righe built-in NON filtra su
  //     `deletedAt`/`isTemplate`: deve vedere anche chi è stato tolto.
  const builtinIds = BUILTIN_TEMPLATES.map((t) => t.id);
  const righeBuiltin = new Map<
    string,
    {
      name: string;
      width: number;
      height: number;
      isPro: boolean | null;
      tolto: boolean;
      thumbPercorso: string | null;
      updatedAt: Date | null;
    }
  >();
  let dynamic: CatalogTemplate[] = [];
  try {
    const perBuiltin = await db
      .select({
        id: projects.id,
        name: projects.name,
        width: projects.width,
        height: projects.height,
        isPro: projects.isPro,
        tolto: sql<boolean>`(${projects.deletedAt} IS NOT NULL OR ${projects.isTemplate} IS NOT TRUE)`,
        // Solo un PERCORSO nostro viaggia fino al catalogo: una miniatura
        // data-URL (autosave dall'editor) resta nel database e la serve
        // `/api/img/template/:id` — mai megabyte di base64 dentro l'HTML.
        thumbPercorso: sql<string | null>`CASE
          WHEN ${projects.thumbnailUrl} LIKE '/%' AND ${projects.thumbnailUrl} NOT LIKE '//%'
          THEN ${projects.thumbnailUrl} ELSE NULL END`,
        updatedAt: projects.updatedAt,
      })
      .from(projects)
      .where(inArray(projects.id, builtinIds));
    for (const r of perBuiltin) righeBuiltin.set(r.id, r);

    const rows = await db
      .select({
        id: projects.id,
        name: projects.name,
        width: projects.width,
        height: projects.height,
        isPro: projects.isPro,
        updatedAt: projects.updatedAt,
      })
      .from(projects)
      .where(
        and(
          eq(projects.isTemplate, true),
          isNull(projects.deletedAt),
          isNotNull(projects.thumbnailUrl),
        ),
      )
      .orderBy(desc(projects.updatedAt))
      .limit(500);
    dynamic = rows
      .filter((t) => !righeBuiltin.has(t.id))
      .map((t) => ({
        id: t.id,
        name: t.name,
        width: t.width,
        height: t.height,
        isPro: !!t.isPro,
        thumb: `/api/img/template/${encodeURIComponent(t.id)}`,
        categorySlug: slugCategoriaDi(undefined, t.width, t.height),
        slug: slugify(t.name),
        source: "db" as const,
        metaName: t.name,
        aggiornatoIl: t.updatedAt ? new Date(t.updatedAt).toISOString() : null,
        mercato: mercatoDi.get(t.id),
      }));
  } catch {
    // Neon irraggiungibile (es. build con URL fittizia): solo i built-in.
  }

  const builtins: CatalogTemplate[] = [];
  for (const t of BUILTIN_TEMPLATES) {
    const riga = righeBuiltin.get(t.id);
    if (riga?.tolto) continue; // tolto dal pannello: il file non lo resuscita
    builtins.push(
      riga
        ? {
            id: t.id,
            name: riga.name,
            width: riga.width,
            height: riga.height,
            isPro: !!riga.isPro,
            thumb:
              riga.thumbPercorso ??
              `/api/img/template/${encodeURIComponent(t.id)}`,
            categorySlug: slugCategoriaDi(t.categoriaMercato, riga.width, riga.height),
            slug: slugify(riga.name),
            source: "db" as const,
            metaName: riga.name,
            aggiornatoIl: riga.updatedAt
              ? new Date(riga.updatedAt).toISOString()
              : null,
          }
        : {
            id: t.id,
            name: t.name,
            width: t.width,
            height: t.height,
            isPro: t.isPro,
            thumb: t.thumbnailUrl,
            categorySlug: slugCategoriaDi(t.categoriaMercato, t.width, t.height),
            slug: slugify(t.name),
            source: "builtin" as const,
            metaName: t.name,
          },
    );
  }

  // slug unico dentro la stessa categoria: in caso di collisione, suffisso id.
  // Lo slug bastava a non far collidere gli URL, ma NON i metadati: due
  // modelli omonimi producevano titolo e descrizione identici e le due pagine
  // finivano a competere fra loro nei risultati (audit 25/7). Qui numeriamo
  // anche il nome usato nei metadati, senza toccare il nome vero del progetto.
  const seen = new Set<string>();
  const nameCount = new Map<string, number>();
  const all = [...builtins, ...dynamic];
  for (const t of all) {
    let key = `${t.categorySlug}/${t.slug}`;
    if (seen.has(key)) {
      const suffix = t.id.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 6) || "x";
      t.slug = `${t.slug}-${suffix}`;
      key = `${t.categorySlug}/${t.slug}`;
    }
    seen.add(key);

    const nameKey = `${t.categorySlug}/${t.name.toLowerCase()}`;
    const occurrence = (nameCount.get(nameKey) ?? 0) + 1;
    nameCount.set(nameKey, occurrence);
    t.metaName = occurrence > 1 ? `${t.name} (${occurrence})` : t.name;
    t.duplicateName = occurrence > 1;
  }
  return all;
};

// ISR: rigenera al massimo ogni 2 minuti; tag revalidabile su misura.
const loadCatalog = unstable_cache(buildCatalog, ["templates-catalog-v1"], {
  revalidate: 120,
  tags: ["templates-catalog"],
});

export const getAllTemplates = (): Promise<CatalogTemplate[]> => loadCatalog();

export const getTemplatesByCategory = async (
  slug: string,
): Promise<CatalogTemplate[]> =>
  (await loadCatalog()).filter((t) => t.categorySlug === slug);

export const getTemplate = async (
  categorySlug: string,
  slug: string,
): Promise<CatalogTemplate | undefined> =>
  (await loadCatalog()).find(
    (t) => t.categorySlug === categorySlug && t.slug === slug,
  );

/** Categorie che hanno almeno un template (evita pagine "vuote" thin). */
export const getNonEmptyCategories = async (): Promise<Category[]> => {
  const all = await loadCatalog();
  return CATEGORIES.filter((c) => all.some((t) => t.categorySlug === c.slug));
};
