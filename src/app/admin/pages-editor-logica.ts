// ─────────────────────────────────────────────────────────────────────────────
// LE DECISIONI DELL'EDITOR PAGINE, FUORI DAL COMPONENTE (voce 90).
//
// Il pannello è un componente client di ~600 righe: per provarne il
// comportamento servirebbe un browser, e infatti l'unica prova che esisteva
// mockava tutta l'API e guardava che ci fosse una linguetta per pagina — con
// quella verde, due pagine su tre non servivano niente per settimane.
//
// Qui stanno le tre decisioni che contano davvero, come funzioni pure:
//  · di che fidarsi in una risposta del server (`normalizzaRisposta`);
//  · se mostrare i comandi del tema (`temaVisibile`);
//  · che cosa mandare alla pubblicazione (`payloadDaPubblicare`).
//
// Sono le tre in cui un errore diventa una bugia a schermo: un campo mostrato
// che il server scarta, un colore che si cambia e non si vede, un «Pubblicato»
// su qualcosa che non è stato salvato.
// ─────────────────────────────────────────────────────────────────────────────
import {
  cSonoContenuti,
  sanitizePageContent,
  type EditablePage,
  type PageBlock,
  type PageContent,
  type PageTheme,
  type SectionOverride,
} from "@/lib/page-content";
import type { SezioneStorica, SezioniHome } from "@/lib/home-sezioni";
import type { AssetHome } from "@/lib/server/home-asset";

export interface PageOption {
  key: string;
  label: string;
  path: string;
}

/** Una lingua fra le 37 home di marketing, come la nomina il pannello. */
export interface LinguaHome {
  codice: string;
  etichetta: string;
}

/** Una riga della storia, con lo stato in cui è nata (voce 44). */
export interface VersioneHome {
  id: string;
  createdAt: string;
  blocks: number;
  stato: "bozza" | "pubblicata";
}

export interface PagePayload {
  ok: boolean;
  page: string;
  label: string;
  path: string;
  pages: PageOption[];
  content: PageContent | null;
  /**
   * Le sezioni riscrivibili **di questa pagina**, dette dal server.
   *
   * Non è una costante importata di proposito: l'elenco che conta è quello che
   * il server userà per scartare, e tenerne una copia qui vorrebbe dire poterla
   * far divergere. Se il server ne conserva una sola, il pannello ne deve
   * mostrare una sola.
   */
  sezioni: { id: string; label: string }[];
  /** `true` solo dove il tema viene davvero applicato dalla pagina. */
  tema: boolean;
  /**
   * La bozza in lavorazione (voce 44). Uguale a `content` se non ce n'è una: il
   * pannello riparte da ciò che è pubblicato invece che da un foglio bianco.
   */
  bozza: PageContent | null;
  /**
   * ⚠️ **Non si deduce confrontando `bozza` e `content`**: due contenuti
   * possono essere uguali e provenire da due righe diverse. Lo dice la storia,
   * che è l'unica a sapere qual è l'ultima riga e com'è nata.
   */
  bozzaViva: boolean;
  /** Il registro delle sezioni storiche: vuoto sulle pagine che non le hanno. */
  sezioniHome: SezioneStorica[];
  lingue: LinguaHome[];
  immagini: AssetHome[];
  history: VersioneHome[];
}

/**
 * Non ci si fida della forma della risposta.
 *
 * Non è pedanteria: questo componente vive DENTRO il pannello Admin, e un
 * accesso a `data.history.length` su un oggetto senza `history` non rompe
 * l'editor — fa crollare l'INTERA pagina, coda antifrode e migrazione
 * comprese. È successo davvero: il gate e2e ha visto sparire il pannello
 * perché una rotta rispondeva con una forma diversa (25/7).
 */
export const normalizzaRisposta = (body: unknown, key: string): PagePayload => {
  const raw = (body ?? {}) as Partial<PagePayload>;
  const pages = Array.isArray(raw.pages) ? raw.pages : [];
  return {
    ok: true,
    page: typeof raw.page === "string" ? raw.page : key,
    label: typeof raw.label === "string" ? raw.label : key,
    path: typeof raw.path === "string" && raw.path.startsWith("/") ? raw.path : "/",
    pages: pages.filter(
      (option): option is PageOption =>
        !!option &&
        typeof option.key === "string" &&
        typeof option.label === "string",
    ),
    content: raw.content ?? null,
    sezioni: Array.isArray(raw.sezioni)
      ? raw.sezioni.filter(
          (s): s is { id: string; label: string } =>
            !!s && typeof s.id === "string" && typeof s.label === "string",
        )
      : [],
    // Prudente: senza risposta chiara si assume che il tema NON valga. Meglio
    // un comando in meno che un comando che non fa niente.
    tema: raw.tema === true,
    bozza: raw.bozza ?? null,
    bozzaViva: raw.bozzaViva === true,
    sezioniHome: Array.isArray(raw.sezioniHome) ? raw.sezioniHome : [],
    lingue: Array.isArray(raw.lingue) ? raw.lingue : [],
    immagini: Array.isArray(raw.immagini) ? raw.immagini : [],
    history: Array.isArray(raw.history) ? raw.history : [],
  };
};

/**
 * Si mostrano i comandi del tema?
 *
 * Solo se il server ha detto di sì. Il pannello **non** deve dedurlo da un
 * elenco suo: su una pagina che il tema non lo applica, quei comandi
 * cambierebbero un colore, «Pubblica» direbbe successo, e il pubblico
 * resterebbe identico.
 */
export const temaVisibile = (
  risposta: Pick<PagePayload, "tema"> | null | undefined,
): boolean => risposta?.tema === true;

/**
 * Che cosa esce dal pannello quando si preme «Pubblica».
 *
 * Il tema viaggia **solo** dove vale: il server lo scarterebbe comunque, e
 * mandarlo lo stesso vorrebbe dire che pannello e server raccontano due cose
 * diverse su che cosa è stato salvato.
 *
 * ⚠️ **Il corpo porta SEMPRE tutti i pezzi** — blocchi, tema, riscritture
 * vecchie e sezioni storiche — anche quando se ne è toccato uno solo. Il
 * salvataggio scrive una riga nuova **per intero**: mandarne metà vorrebbe dire
 * cancellare l'altra metà senza averlo chiesto.
 */
export const payloadDaPubblicare = ({
  blocks,
  sections,
  theme,
  tema,
  home,
}: {
  blocks: PageBlock[];
  sections: Record<string, SectionOverride>;
  theme: PageTheme;
  tema: boolean;
  home?: SezioniHome | null;
}): { content: Record<string, unknown> } => ({
  content: {
    blocks,
    sections,
    ...(tema ? { theme } : {}),
    ...(home ? { home } : {}),
  },
});

/**
 * «Pubblica» si può premere?
 *
 * Usa la **stessa** regola del server (`cSonoContenuti`) applicata al contenuto
 * ripulito **per quella pagina**: se le due divergessero, o il pulsante
 * resterebbe spento su un contenuto valido, o si accenderebbe su uno che il
 * server rifiuta — e in entrambi i casi il pannello mentirebbe.
 */
export const siPuoPubblicare = ({
  page,
  blocks,
  sections,
  theme,
  tema,
  home,
}: {
  page: EditablePage;
  blocks: PageBlock[];
  sections: Record<string, SectionOverride>;
  theme: PageTheme;
  tema: boolean;
  home?: SezioniHome | null;
}): boolean =>
  cSonoContenuti(
    sanitizePageContent(
      payloadDaPubblicare({ blocks, sections, theme, tema, home }).content,
      page,
    ),
  );
