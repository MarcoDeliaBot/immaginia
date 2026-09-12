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
import { leggiAudit, type IdControllo } from "@/features/quality/design-audit";
import { enDashboard } from "@/lib/i18n/en-dashboard";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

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
/**
 * I VERDETTI DEI DISEGNI (28/7, blocco 1b): `id progetto → audit serializzato`.
 * Arrivano da `/api/quality`, li calcola l'editor dove il canvas è in memoria.
 *
 * Un progetto SENZA verdetto non conta come «va bene»: conta come non
 * misurato. È la differenza fra «l'ho guardato e va» e «non l'ho ancora
 * aperto», e appiattirle darebbe una spunta verde a chi non l'ha guadagnata.
 */
export type AuditsPerProgetto = Record<string, string>;

/** Controllo del disegno → voce del pannello. */
const VOCE_DA_CONTROLLO: Record<string, IdControllo> = {
  nome: "testo",
  verticale: "colori",
  brand: "brand",
};

/**
 * Conta i progetti bocciati da un controllo del motore, e quanti sono stati
 * davvero misurati. Zero misurati ⇒ la voce resta "nd".
 */
const daiVerdetti = (
  progetti: ProjectLike[],
  audits: AuditsPerProgetto,
  controllo: IdControllo,
): { misurati: number; bocciati: number } => {
  let misurati = 0;
  let bocciati = 0;
  for (const progetto of progetti) {
    const audit = leggiAudit(audits[String((progetto as { id?: string }).id ?? "")]);
    const voce = audit?.controlli.find((c) => c.id === controllo);
    if (!voce) continue;
    misurati += 1;
    if (voce.esito === "warn") bocciati += 1;
  }
  return { misurati, bocciati };
};

export const qualityReport = (
  progetti: ProjectLike[],
  untitled: string[] = [],
  audits: AuditsPerProgetto = {},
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

  const conta = (predicato: (p: ProjectLike) => boolean) =>
    progetti.filter(predicato).length;

  const senzaAnteprima = conta((p) => !p.thumbnailUrl);
  const formatoStrano = conta((p) => !formatoRiconosciuto(p.width, p.height));

  // Solo i pubblicati: un progetto privato non ha alcun motivo di avere una
  // versione verticale, e contarlo come mancanza sarebbe un rimprovero falso.
  const checks: QualityCheck[] = [
    stato("anteprima", senzaAnteprima),
    // «Testo leggibile» e «Colori equilibrati» hanno bisogno del contenuto del
    // disegno, che qui non c'e': restano dichiarati non verificati.
    daVerdetto("nome", "testo"),
    stato("formato", formatoStrano),
    daVerdetto("verticale", "colori"),
    // Il Brand Kit ORA ESISTE (28/7, blocco 1c): logo, colori e caratteri
    // salvati ci sono. Ma «Brand applicato» non chiede se il kit esiste —
    // chiede se il DISEGNO lo rispetta, e per saperlo bisogna aprire il foglio
    // e guardare i colori usati. Quello è il motore del blocco 2.
    // Quindi resta "nd", e il motivo è cambiato: non manca più il termine di
    // paragone, manca chi guarda il disegno. Metterci una spunta adesso
    // vorrebbe dire dire «il tuo brand è applicato» a chi ha appena riempito
    // un modulo — la bugia più facile da raccontare e più difficile da
    // smascherare.
    daVerdetto("brand", "brand"),
  ];

  const misurati = checks.filter((check) => check.state !== "nd");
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

  /**
   * La voce che ORA sa misurarsi, quando ci sono verdetti; "nd" quando nessun
   * progetto è ancora stato aperto dopo l'arrivo del motore. Il verdetto si
   * scrive al salvataggio: finché non si riapre un progetto, non esiste — e
   * dirlo è più onesto che dare per buono ciò che non si è guardato.
   */
  function daVerdetto(id: QualityCheckId, controllo: IdControllo): QualityCheck {
    const { misurati, bocciati } = daiVerdetti(progetti, audits, controllo);
    if (!misurati) return { id, state: "nd" };
    return { id, state: bocciati ? "warn" : "ok", failing: bocciati };
  }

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

/**
 * LE ETICHETTE DEL MOCKUP (27/7, correttivo). Marco: «puoi usare controlli
 * reali, ma le categorie devono essere presentate in modo coerente con il
 * mockup». Quindi i nomi sono i suoi cinque, e ogni nome e' agganciato al
 * controllo vero che gli somiglia di piu':
 *
 * · «Immagini nitide»    ← esiste l'anteprima del progetto (verificabile)
 * · «Dimensioni corrette» ← il formato e' fra quelli riconosciuti (verificabile)
 * · «Testo leggibile»    ← richiede di aprire il disegno: NON verificato
 * · «Colori equilibrati» ← idem: NON verificato
 * · «Brand applicato»    ← richiede il Brand Kit, che non esiste: NON verificato
 *
 * I tre non verificati lo DICONO in chiaro e non entrano nel punteggio. Il
 * mockup mostra spunte verdi su tutti e cinque; metterle senza aver guardato
 * niente sarebbe una bugia che chi legge non puo' smascherare, ed e' l'unico
 * punto in cui non replico il riferimento alla lettera.
 */
export const QUALITY_LABEL_KEY: Record<QualityCheckId, string> = {
  anteprima: "quality.check.sharp",
  nome: "quality.check.readable",
  formato: "quality.check.size",
  verticale: "quality.check.colors",
  brand: "quality.check.brand",
};
