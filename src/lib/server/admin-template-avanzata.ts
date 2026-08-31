import { and, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { projects } from "@/db/schema";
import { miniaturaAccettabile, type MotivoMiniatura } from "@/lib/miniatura";

// ─────────────────────────────────────────────────────────────────────────────
// GESTIONE TEMPLATE AVANZATA (voce 275, 31/8) — il lavoro sui DATI delle tre
// operazioni nuove dell'Admin: Modifica il contenuto, Clona, Crea nuovo.
//
// ── PERCHÉ STA IN UN FILE SUO ──
// Stessa regola della gemella `admin-templates.ts` (2/8): `admin.ts` ha un
// tetto a 1.040 righe che si paga estraendo, e la divisione del lavoro è la
// stessa — qui il lavoro sui dati, nella rotta solo il permesso. Nessuna
// funzione qui dentro decide chi può fare cosa.
//
// ── LE TRE DECISIONI GIÀ CHIUSE (non riaprirle) ──
// · **Modifica è RIMPIAZZO, non fork**: il bottone dell'Admin apre il
//   template nell'editor collegato al progetto-template, e il salvataggio
//   passa dall'autosave normale (`PATCH /api/projects/:id`), che già
//   rigenera la miniatura e applica la legge della voce 193. Qui non serve
//   nessuna rotta di scrittura del contenuto: sarebbe un secondo posto dove
//   scrivere un template, e i posti doppi divergono.
// · **Clona copia, non riforma**: il json viaggia byte-per-byte (un clone
//   ricomposto con JSON.parse→stringify NON è un clone: le chiavi si
//   riordinano e il «byte-per-byte intatto» della prova diventerebbe una
//   definizione negotiabile). L'originale non viene toccato, nemmeno letto
//   per riscriverlo: si legge una volta, si inserisce una riga nuova.
// · **Crea nuovo nasce dal formato**: le categorie del catalogo sono dedotte
//   dal rapporto larghezza/altezza (`categorySlugOf`), nessuna colonna
//   categoria esiste. Chiedere «categoria» vuol dire scegliere il formato di
//   partenza; la tabella qui sotto tiene allineati gli slug a `CATEGORIES`
//   di `features/templates/catalog.ts`, e la prova unitaria li confronta.
// ─────────────────────────────────────────────────────────────────────────────

/** Il suffisso è la promessa «questo è un derivato», visibile ovunque il nome
 * sia mostrato: catalogo, pannello, editor. Al tetto di 200 il posto lo paga
 * il NOME, non il suffisso: un clone che per il taglio perde «(copia)» è un
 * clone che non si riconosce. */
export const nomeClone = (nome: string): string => {
  const suffisso = " (copia)";
  return nome.trim().slice(0, 200 - suffisso.length) + suffisso;
};

/** La riga che serve a clonare: il disegno e i metadati, mai il pubblico. */
export interface RigaTemplate {
  id: string;
  name: string;
  json: string | null;
  width: number;
  height: number;
  thumbnailUrl: string | null;
  isPro: boolean | null;
  userId: string | null;
}

export interface MiniaturaClone {
  /** Il valore da copiare sul clone; `null` = il clone nasce senza miniatura
   * (la rigenera il primo salvataggio nell'editor). */
  valore: string | null;
  /** Perché la miniatura NON è stata copiata; `null` se copiata o assente. */
  motivo: MotivoMiniatura | null;
}

/**
 * La legge della voce 193 applicata alla copia: una miniatura accettabile
 * viaggia intatta sul clone; una malata (un SVG storico, una stringa strana)
 * NON viene propagata — il clone nasce senza e la rigenera al primo salvataggio.
 * Pura: si prova senza database e senza browser.
 */
export const miniaturaPerClone = (
  riga: Pick<RigaTemplate, "thumbnailUrl">,
): MiniaturaClone => {
  if (!riga.thumbnailUrl) return { valore: null, motivo: null };
  const esito = miniaturaAccettabile(riga.thumbnailUrl);
  return esito.ok
    ? { valore: riga.thumbnailUrl, motivo: null }
    : { valore: null, motivo: esito.motivo };
};

/**
 * Il payload d'inserimento del clone. Pura, perché la garanzia «l'originale
 * non viene toccato, nemmeno nel json» si prova SENZA database: il json in
 * uscita è lo stesso identico valore in entrata.
 *
 * `motivoMiniatura` torna alla rotta perché il pannello lo DICA: una copia
 * nata senza miniatura non è un guasto silenzioso, è la legge della 193 che
 * passa di qui.
 */
export const valoriClone = (
  riga: RigaTemplate,
  /** CHI CLONA (voce 275-bis, decisione Marco 1/9): il clone appartiene a
   * chi lo crea, non a chi possiede l'originale — altrimenti l'Admin che
   * clona il template di un altro non potrebbe mai aprirlo (l'editor apre
   * solo i progetti PROPRI, projects.ts:971). */
  clonerId: string,
): {
  name: string;
  json: string;
  width: number;
  height: number;
  thumbnailUrl: string | null;
  isPro: boolean;
  userId: string;
  motivoMiniatura: MotivoMiniatura | null;
} => {
  const miniatura = miniaturaPerClone(riga);
  return {
    name: nomeClone(riga.name),
    json: riga.json ?? "",
    width: riga.width,
    height: riga.height,
    thumbnailUrl: miniatura.valore,
    isPro: riga.isPro ?? false,
    userId: clonerId,
    motivoMiniatura: miniatura.motivo,
  };
};

export type EsitoClona =
  | { ok: true; data: { id: string; name: string; motivoMiniatura: MotivoMiniatura | null } }
  | { ok: false; errore: "not-found" };

/** Legge la riga template viva e ne inserisce la copia.
 *
 * ⚠️ DECISIONE MARCO 1/9 (voce 275-bis): il clone va a CHI LO CLONA. Prima
 * qui c'era la scelta opposta — «l'owner resta quello dell'originale:
 * cambiarlo sarebbe una riassegnazione travestita» — ed era scritta per il
 * caso in cui il clone dovesse STARE AL POSTO dell'originale nello stesso
 * spazio di catalogo. Il caso d'uso vero dell'Admin è l'opposto: clonare il
 * template di un altro per LAVORARLO, e l'editor apre solo i progetti
 * proprietari (projects.ts:971) — con l'owner dell'originale il clone era
 * un luminoso 404. La preoccupazione originale resta valida dove resta vero
 * quell'assunto: la RIASSEGNAZIONE (portare a sé una riga ESISTENTE) ha
 * ancora la sua rotta dedicata e non passa da qui. Il clone ora nasce con
 * il proprietario di chi clona: nessuno perde nulla, e chi clona può
 * modificare. */
export const clonaTemplate = async (
  projectId: string,
  clonerId: string,
): Promise<EsitoClona> => {
  const righe = await db
    .select({
      id: projects.id,
      name: projects.name,
      json: projects.json,
      width: projects.width,
      height: projects.height,
      thumbnailUrl: projects.thumbnailUrl,
      isPro: projects.isPro,
      userId: projects.userId,
    })
    .from(projects)
    .where(
      and(
        eq(projects.id, projectId),
        eq(projects.isTemplate, true),
        isNull(projects.deletedAt),
      ),
    )
    .limit(1);
  const riga = righe[0];
  if (!riga) return { ok: false, errore: "not-found" };

  const v = valoriClone(riga, clonerId);
  const inserted = await db
    .insert(projects)
    .values({
      name: v.name,
      json: v.json,
      width: v.width,
      height: v.height,
      thumbnailUrl: v.thumbnailUrl,
      isPro: v.isPro,
      userId: clonerId,
      isTemplate: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning({ id: projects.id, name: projects.name });
  const data = inserted[0];
  if (!data) return { ok: false, errore: "not-found" };
  return { ok: true, data: { ...data, motivoMiniatura: v.motivoMiniatura } };
};

// Gli slug SONO quelli di `CATEGORIES` in `features/templates/catalog.ts`:
// «le stesse categorie del catalogo» è la decisione chiusa della voce. I
// formati sono i rappresentanti canonici di ogni categoria (quello che
// `categorySlugOf` riconduce allo slug giusto — la prova unitaria lo verifica).
export const FORMATI_DA_CATEGORIA = {
  "post-instagram": { width: 1080, height: 1080 },
  "storie-e-reel": { width: 1080, height: 1920 },
  "poster-e-volantini": { width: 794, height: 1123 },
  "presentazioni-e-banner": { width: 1920, height: 1080 },
} as const;

export type CategoriaTemplate = keyof typeof FORMATI_DA_CATEGORIA;

export const SLUG_CATEGORIE = Object.keys(
  FORMATI_DA_CATEGORIA,
) as CategoriaTemplate[];

/** Fallback per l'Admin entrato SOLO con la chiave di setup (niente sessione):
 * il template di un pannello senza padrone sarebbe una riga orfana. */
export const idSuperuser = async (): Promise<string | null> => {
  try {
    const r: any = await db.execute(
      sql`SELECT "id" FROM "user" WHERE "role" = 'superuser' LIMIT 1`,
    );
    return ((r?.rows ?? r ?? []) as any[])[0]?.id ?? null;
  } catch {
    return null;
  }
};

export type EsitoCrea =
  | { ok: true; data: { id: string; name: string; width: number; height: number } }
  | { ok: false; errore: "no-owner" };

/** Il foglio bianco del «Crea nuovo»: `json: ""` come il bottone «Crea» della
 * dashboard — l'editor apre la tela vuota, il primo autosave porta il
 * contenuto e la miniatura rigenerata. */
export const creaTemplateVuoto = async ({
  name,
  categoria,
  ownerId,
}: {
  name: string;
  categoria: CategoriaTemplate;
  ownerId: string | null;
}): Promise<EsitoCrea> => {
  if (!ownerId) return { ok: false, errore: "no-owner" };
  const { width, height } = FORMATI_DA_CATEGORIA[categoria];
  const inserted = await db
    .insert(projects)
    .values({
      name: name.trim().slice(0, 200),
      json: "",
      width,
      height,
      thumbnailUrl: null,
      isPro: false,
      userId: ownerId,
      isTemplate: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning({
      id: projects.id,
      name: projects.name,
      width: projects.width,
      height: projects.height,
    });
  const data = inserted[0];
  if (!data) return { ok: false, errore: "no-owner" };
  return { ok: true, data };
};
