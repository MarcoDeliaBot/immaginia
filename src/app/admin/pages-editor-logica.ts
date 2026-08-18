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

export interface PageOption {
  key: string;
  label: string;
  path: string;
}

export interface PagePayload {
  ok: boolean;
  page: string;
  label: string;
  path: string;
  pages: PageOption[];
  content: PageContent | null;
  /**
   * L'id dell'ultima versione pubblicata quando il pannello ha letto.
   * `null` = non c'era ancora niente. Torna al server con «Pubblica».
   */
  revisione: string | null;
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
  history: { id: string; createdAt: string; blocks: number }[];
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
    revisione: typeof raw.revisione === "string" ? raw.revisione : null,
    sezioni: Array.isArray(raw.sezioni)
      ? raw.sezioni.filter(
          (s): s is { id: string; label: string } =>
            !!s && typeof s.id === "string" && typeof s.label === "string",
        )
      : [],
    // Prudente: senza risposta chiara si assume che il tema NON valga. Meglio
    // un comando in meno che un comando che non fa niente.
    tema: raw.tema === true,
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
 */
export const payloadDaPubblicare = ({
  blocks,
  sections,
  theme,
  tema,
  revisione,
}: {
  blocks: PageBlock[];
  sections: Record<string, SectionOverride>;
  theme: PageTheme;
  tema: boolean;
  revisione?: string | null;
}): { content: Record<string, unknown>; revision: string | null } => ({
  content: {
    blocks,
    sections,
    ...(tema ? { theme } : {}),
  },
  // Viaggia sempre, anche `null`: è la versione che l'utente aveva sotto gli
  // occhi, e il server la confronta con l'ultima pubblicata.
  revision: revisione ?? null,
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
}: {
  page: EditablePage;
  blocks: PageBlock[];
  sections: Record<string, SectionOverride>;
  theme: PageTheme;
  tema: boolean;
}): boolean =>
  cSonoContenuti(
    sanitizePageContent(
      payloadDaPubblicare({ blocks, sections, theme, tema }).content,
      page,
    ),
  );
