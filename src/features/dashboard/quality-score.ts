// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLO QUALITÀ — il punteggio, e cosa può davvero dire (27/7).
//
// Il riferimento approvato mostra un widget «Controllo qualità 86/100» con una
// spunta verde accanto a «Immagini nitide», «Testo leggibile», «Colori
// equilibrati», «Brand applicato», «Dimensioni corrette».
//
// ── LA DECISIONE PIÙ IMPORTANTE DI QUESTO FILE ──
// **Non tutte quelle voci sono misurabili oggi, e nessuna è stata inventata.**
//
// Un motore di controllo qualità vero legge il contenuto del disegno: dove sta
// il testo, che contrasto ha, che risoluzione hanno le immagini. Quel motore
// non esiste ancora, e la Dashboard ha in mano solo i **metadati** dei
// progetti — nome, misure, anteprima, stato di pubblicazione.
//
// Quindi qui si calcola quello che i metadati permettono di sapere DAVVERO, e
// il resto viene marcato `"nd"` (non disponibile) invece che verde. Un numero
// verde accanto a «Colori equilibrati» calcolato senza guardare un solo colore
// non è ottimismo: è una bugia che l'utente non ha modo di smascherare, e che
// gli farebbe pubblicare un lavoro fidandosi di un controllo mai fatto.
//
// Le voci `"nd"` **non entrano nel punteggio**: 4 controlli su 4 superati fa
// 100, non 80 perché il quinto non si è potuto fare. Diluire il punteggio con
// ciò che non si è misurato lo renderebbe impossibile da portare a 100 e
// quindi da prendere sul serio.
//
// Quando arriverà il motore vero — è il blocco 2 della coda — le voci `"nd"`
// diventano `"ok"`/`"warn"` senza toccare né il widget né questo contratto.
// ─────────────────────────────────────────────────────────────────────────────

import type { ProjectLike } from "@/features/dashboard/project-health";

export type CheckState = "ok" | "warn" | "nd";

export type QualityCheckId =
  | "anteprima"
  | "nome"
  | "formato"
  | "verticale"
  | "brand";

export interface QualityCheck {
  id: QualityCheckId;
  state: CheckState;
  /** Quanti progetti non rispettano il controllo (0 se `ok`, assente se `nd`). */
  failing?: number;
}

export interface QualityReport {
  /** 0–100, oppure `null` quando non c'è nulla da valutare. */
  score: number | null;
  checks: QualityCheck[];
  /** Quanti controlli sono stati eseguiti davvero. */
  measured: number;
}

/** Un formato è «riconosciuto» se rientra in una proporzione d'uso comune. */
const RATIOS = [1, 9 / 16, 16 / 9, 3 / 4, 1200 / 628, 794 / 1123];
export const formatoRiconosciuto = (width: number, height: number) => {
  if (!width || !height) return false;
  const ratio = width / height;
  return RATIOS.some((atteso) => Math.abs(ratio - atteso) < 0.05);
};

/**
 * Il punteggio è la percentuale di progetti che superano i controlli
 * **eseguibili**, non una media di giudizi. Deterministico: gli stessi
 * progetti danno sempre lo stesso numero, oggi e domani.
 *
 * `untitled` è l'etichetta tradotta del nome predefinito: senza, i progetti
 * «Progetto senza titolo» risulterebbero nominati in trentuno lingue su
 * trentadue. È lo stesso difetto già pagato in `resumeStateKey`.
 */
export const qualityReport = (
  progetti: ProjectLike[],
  untitled: string[] = [],
): QualityReport => {
  if (!progetti.length) {
    return {
      score: null,
      checks: [
        { id: "anteprima", state: "nd" },
        { id: "nome", state: "nd" },
        { id: "formato", state: "nd" },
        { id: "verticale", state: "nd" },
        { id: "brand", state: "nd" },
      ],
      measured: 0,
    };
  }

  const senzaNome = untitled.map((label) => label.trim().toLowerCase());
  const conta = (predicato: (p: ProjectLike) => boolean) =>
    progetti.filter(predicato).length;

  const senzaAnteprima = conta((p) => !p.thumbnailUrl);
  const nonNominati = conta((p) => {
    const nome = (p.name ?? "").trim();
    return !nome || senzaNome.includes(nome.toLowerCase());
  });
  const formatoStrano = conta((p) => !formatoRiconosciuto(p.width, p.height));

  // Solo i pubblicati: un progetto privato non ha alcun motivo di avere una
  // versione verticale, e contarlo come mancanza sarebbe un rimprovero falso.
  const pubblicati = progetti.filter((p) => p.isPublic);
  const pubblicatiOrizzontali = pubblicati.filter(
    (p) => p.width >= p.height,
  ).length;

  const checks: QualityCheck[] = [
    stato("anteprima", senzaAnteprima),
    stato("nome", nonNominati),
    stato("formato", formatoStrano),
    pubblicati.length
      ? stato("verticale", pubblicatiOrizzontali)
      : { id: "verticale", state: "nd" },
    // Brand Kit non esiste: nessun logo, nessuna tavolozza, nessun carattere
    // salvato con cui confrontare. Resta dichiarato non valutabile finché non
    // c'è qualcosa da valutare.
    { id: "brand", state: "nd" },
  ];

  const misurati = checks.filter((check) => check.state !== "nd");
  const superati = misurati.filter((check) => check.state === "ok").length;
  // Il punteggio pesa quanto **poco** manca, non solo quanti controlli sono
  // interamente puliti: con 1 progetto su 50 senza anteprima, dire «hai fallito
  // un controllo su quattro» (75) sarebbe più severo del vero.
  const penalita = misurati.reduce((somma, check) => {
    const quota = (check.failing ?? 0) / progetti.length;
    return somma + quota;
  }, 0);
  const score = misurati.length
    ? Math.max(0, Math.round(100 - (penalita / misurati.length) * 100))
    : null;

  return { score, checks, measured: misurati.length };

  function stato(id: QualityCheckId, mancanti: number): QualityCheck {
    return {
      id,
      state: mancanti === 0 ? "ok" : "warn",
      failing: mancanti,
    };
  }
};

/** Frase di sintesi: dipende dal punteggio, non dall'umore. */
export const qualityMoodKey = (score: number | null) => {
  if (score === null) return "quality.mood.empty";
  if (score >= 90) return "quality.mood.great";
  if (score >= 70) return "quality.mood.good";
  return "quality.mood.work";
};

export const QUALITY_LABEL_KEY: Record<QualityCheckId, string> = {
  anteprima: "quality.check.thumb",
  nome: "quality.check.named",
  formato: "quality.check.size",
  verticale: "quality.check.vertical",
  brand: "quality.check.brand",
};
