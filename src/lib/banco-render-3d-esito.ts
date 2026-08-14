// ─────────────────────────────────────────────────────────────────────────────
// LE REGOLE DI UNA CORSA DEL BANCO — esito, verdetti, confronto (voce 110).
//
// Sta fuori dallo script per una ragione sola: sono **regole**, e le regole si
// provano. Qui dentro non c'è né rete né disco né immagini, quindi ogni guardia
// può essere messa alla prova con una copia guasta in un decimo di secondo.
//
// Tre cose, in ordine di importanza:
//   1. **quando una corsa è completa** — e una corsa incompleta non può essere
//      né una baseline né un termine di paragone;
//   2. **il verdetto umano**, che è una tabella rigida: una cella per
//      scena × lingua × variante × seme × criterio, né una di più né una di meno;
//   3. **il confronto**, che rifiuta assi diversi e fallisce su qualunque
//      criterio che passa da promosso a bocciato.
// ─────────────────────────────────────────────────────────────────────────────

import { improntaAssi, type AssiCorsa, type CriterioBanco, type LinguaBanco } from "@/lib/banco-render-3d";
import { confrontaMisure, type EsitoMisura } from "@/lib/proporzioni-immagine";
import { ratioSize } from "@/lib/image-prompt";

// ── 1. L'ESITO DELLA CORSA ───────────────────────────────────────────────────

/** Una casella della corsa: un'immagine sola, con quello che se ne è misurato. */
export interface RigaCorsa {
  readonly scena: string;
  readonly lingua: LinguaBanco;
  readonly variante: string;
  readonly seme: number;
  /** Il nome del file prodotto, o `null` se non è stato prodotto niente. */
  readonly file: string | null;
  /** Le misure lette sui byte, o `null` se il file non era misurabile. */
  readonly ricevute: { readonly width: number; readonly height: number } | null;
  /**
   * L'esito del confronto sui **pixel**, non sulla forma.
   *
   * ⚠️ Qui prima c'era `proporzioneOk`, cioè soltanto il rapporto. È la
   * domanda che la voce 106 ha dimostrato insufficiente: «Cartolina 4:3»
   * chiesta 1184 × 896 e ricevuta 1024 × 768 ha uno scarto dello 0,90 % —
   * dentro la tolleranza — con circa il 26 % di pixel in meno; e 592 × 448, la metà
   * esatta, ha scarto **zero**. Il banco accettava tutte e due.
   *
   * Adesso l'esito è quello di `confrontaMisure`, che è la stessa funzione
   * usata dalla rotta: `esatta`, oppure i due modi diversi di sbagliare —
   * `forma-diversa` (il fornitore ha ignorato la richiesta) e
   * `taglia-diversa` (l'ha capita e ha consegnato un'altra misura). Sono due
   * fatti diversi da riferire, e restano separati fino al verdetto.
   */
  readonly misura: EsitoMisura["stato"] | null;
  /**
   * Il fornitore ha **confermato** il seme che gli abbiamo dato?
   *
   * `true` solo se ha risposto con quel numero. `null` vuol dire «non l'ha
   * detto», e non è la stessa cosa di `false`: la strada del fornitore
   * ufficiale non restituisce il seme, quindi una corsa fatta di lì non può
   * fare da baseline — non perché sia sbagliata, ma perché non è ripetibile.
   */
  readonly semeConfermato: boolean | null;
  readonly errore: string | null;
}

export interface ChiaveImmagine {
  readonly scena: string;
  readonly lingua: LinguaBanco;
  readonly variante: string;
  readonly seme: number;
}

/** Tutte le immagini che una corsa **deve** produrre, in ordine canonico. */
export const immaginiAttese = (assi: AssiCorsa): ChiaveImmagine[] => {
  const chiavi: ChiaveImmagine[] = [];
  for (const scena of assi.scene) {
    for (const lingua of assi.lingue) {
      for (const variante of assi.varianti) {
        for (const seme of assi.semi) {
          chiavi.push({ scena: scena.id, lingua, variante: variante.id, seme });
        }
      }
    }
  }
  return chiavi;
};

export const chiaveInRiga = (c: ChiaveImmagine): string =>
  `${c.scena}/${c.lingua}/${c.variante}/${c.seme}`;

export interface EsitoCorsa {
  /**
   * ⚠️ **Completa non vuol dire confrontabile.** Una corsa può avere tutte le
   * immagini e le misure giuste e non essere una baseline: succede quando il
   * fornitore non conferma i semi, cioè quando la corsa non è ripetibile.
   * Tenere i due concetti separati evita la trappola peggiore — usare come
   * «prima» una corsa che nessuno saprebbe rifare uguale.
   */
  readonly baseline: boolean;
  /**
   * ⚠️ **Il campo che decide tutto il resto.** Una corsa a secco o parziale ha
   * `completa: false`, e da quel momento non può essere usata né come baseline
   * né dentro un confronto: sarebbe come misurare due volte con mezzo metro.
   */
  readonly completa: boolean;
  readonly codice: 0 | 1;
  readonly motivi: readonly string[];
  readonly prodotte: number;
  readonly attese: number;
}

/**
 * Una corsa è verde **solo** se ha prodotto e misurato tutto quello che si era
 * proposta, e se ogni immagine ha **esattamente i pixel chiesti**: la sola forma
 * accetterebbe la metà esatta di un'immagine.
 *
 * ⚠️ La versione precedente di questa regola diceva «rossa se non ho prodotto
 * NIENTE»: nove scene su dieci mancanti passavano per buone, e una proporzione
 * sbagliata pure. Un cancello così non è indulgente, è rotto.
 *
 * `--consenti-parziale` non rende verde una corsa storta: la lascia passare
 * **dicendo che è parziale**, perché a volte si vuole guardare quello che c'è.
 * `completa` resta `false`, e le regole a valle se ne accorgono.
 */
export const esitoDaManifesto = (dati: {
  readonly righe: readonly RigaCorsa[];
  readonly assi: AssiCorsa;
  readonly secco?: boolean;
  readonly consentiParziale?: boolean;
}): EsitoCorsa => {
  const { righe, assi } = dati;
  const attese = immaginiAttese(assi);
  const opzioni = { secco: dati.secco, consentiParziale: dati.consentiParziale };
  const motivi: string[] = [];

  if (opzioni.secco) {
    return {
      completa: false,
      baseline: false,
      codice: 0,
      motivi: ["corsa a secco: nessuna immagine, quindi nessuna misura"],
      prodotte: 0,
      attese: attese.length,
    };
  }

  // ⚠️ Prima si costruiva direttamente una mappa chiave → riga, e una riga
  // **doppia** spariva in silenzio: la seconda copriva la prima e il conto
  // tornava lo stesso. Due immagini per la stessa casella vogliono dire che
  // qualcosa è stato generato due volte, e nel verdetto diventerebbero una cella
  // sola con due immagini dietro.
  const conteggio = new Map<string, number>();
  for (const riga of righe) {
    const chiave = chiaveInRiga(riga);
    conteggio.set(chiave, (conteggio.get(chiave) ?? 0) + 1);
  }
  for (const [chiave, quante] of conteggio) {
    if (quante > 1) motivi.push(`${chiave}: ${quante} righe per la stessa casella`);
  }

  const perChiave = new Map(righe.map((r) => [chiaveInRiga(r), r]));
  let prodotte = 0;
  let semiConfermati = 0;
  let semiAttesi = 0;

  for (const attesa of attese) {
    const riga = perChiave.get(chiaveInRiga(attesa));
    const dove = chiaveInRiga(attesa);
    if (!riga) {
      motivi.push(`${dove}: manca del tutto`);
      continue;
    }
    if (!riga.file) {
      motivi.push(`${dove}: nessuna immagine${riga.errore ? ` (${riga.errore})` : ""}`);
      continue;
    }
    prodotte += 1;
    if (!riga.ricevute) {
      motivi.push(`${dove}: immagine non misurabile`);
      continue;
    }
    // ⚠️ L'ETICHETTA NON È UNA MISURA. `riga.misura` è quello che la corsa ha
    // scritto: alla rilettura non ci si fida, si **ricalcola** dalle dimensioni
    // che gli assi pretendono per quella scena e dai pixel ricevuti. Un
    // manifesto ritoccato — 592 × 448 con scritto `misura: "esatta"` — sarebbe
    // altrimenti completo e baseline, cioè la garanzia della voce 106 aggirata
    // scrivendo una parola.
    const scena = assi.scene.find((s) => s.id === riga.scena);
    const misuraAttesa = scena ? ratioSize(scena.ratio) : null;
    const ricalcolata = misuraAttesa
      ? confrontaMisure({ width: misuraAttesa.width, height: misuraAttesa.height }, riga.ricevute).stato
      : null;
    if (!misuraAttesa) {
      motivi.push(`${dove}: la scena non è fra quelle degli assi, non so che misura pretendere`);
    } else if (ricalcolata !== "esatta") {
      const chi =
        ricalcolata === "forma-diversa"
          ? "forma diversa da quella chiesta"
          : "forma giusta ma TAGLIA diversa";
      motivi.push(
        `${dove}: ${chi} (${riga.ricevute.width}×${riga.ricevute.height} invece di ${misuraAttesa.width}×${misuraAttesa.height})`,
      );
    }
    // E se l'etichetta salvata dice un'altra cosa, quello è un fatto da riferire
    // a parte: vuol dire che il file è stato scritto da qualcosa che non ha
    // misurato, o toccato dopo.
    if (misuraAttesa && riga.misura !== null && riga.misura !== ricalcolata) {
      motivi.push(
        `${dove}: il manifesto dice «${riga.misura}» ma i pixel dicono «${ricalcolata}»`,
      );
    }
    semiAttesi += 1;
    if (riga.semeConfermato === true) semiConfermati += 1;
  }

  const inPiu = righe.filter((r) => !attese.some((a) => chiaveInRiga(a) === chiaveInRiga(r)));
  for (const riga of inPiu) motivi.push(`${chiaveInRiga(riga)}: riga che non era attesa`);

  const completa = motivi.length === 0;
  // La baseline chiede una cosa in più della completezza: che ogni immagine sia
  // rifacibile, cioè che il fornitore abbia confermato il seme che gli abbiamo
  // dato. Non è un errore se non lo fa — è un limite, e va scritto.
  //
  // ⚠️ La baseline si calcola **dagli stessi dati che finiscono nel manifesto**,
  // e si calcola QUI — al momento di scrivere, non alla rilettura. Prima il
  // conto guardava soltanto i semi: una corsa con le revisioni di modello e
  // Space a `null` veniva scritta `baseline: true`, spostata in `banco/corse/`
  // e stampata come buona; la smentita arrivava solo a chi la rileggeva, cioè
  // forse mai. Tre condizioni, tutte necessarie:
  //   · completa;
  //   · ogni immagine con il seme confermato dal fornitore;
  //   · **le revisioni di modello e Space lette davvero** — senza, non si sa
  //     nemmeno che cosa si è misurato, e fra due mesi non lo saprà nessuno.
  const revisioniLette =
    assi.provenienza.modelloSha !== null && assi.provenienza.spazioSha !== null;
  const semiTuttiConfermati = semiAttesi > 0 && semiConfermati === semiAttesi;
  const baseline = completa && semiTuttiConfermati && revisioniLette;
  if (completa && !semiTuttiConfermati) {
    motivi.push(
      `semi confermati ${semiConfermati}/${semiAttesi}: la corsa è completa ma NON è una baseline confrontabile`,
    );
  }
  if (completa && semiTuttiConfermati && !revisioniLette) {
    motivi.push(
      "revisioni del modello o dello Space non lette: la corsa è completa ma NON è una baseline confrontabile",
    );
  }
  return {
    completa,
    baseline,
    codice: completa || opzioni.consentiParziale ? 0 : 1,
    motivi,
    prodotte,
    attese: attese.length,
  };
};

/**
 * Dove finisce una corsa.
 *
 * ⚠️ Non è una questione di ordine: è **come si tiene git pulito senza
 * chiederlo a nessuno**. Le corse a secco e quelle parziali finiscono in
 * cartelle ignorate; solo una corsa completa arriva in una cartella
 * committabile. Così «in repository ci sono solo corse vere» smette di essere
 * una raccomandazione e diventa una proprietà.
 */
export const destinazioneCorsa = (stato: {
  readonly secco: boolean;
  readonly completa: boolean;
}): string => {
  if (stato.secco) return "banco/secco";
  return stato.completa ? "banco/corse" : "banco/parziali";
};

// ── 2. IL VERDETTO UMANO ─────────────────────────────────────────────────────

export interface CellaVerdetto {
  readonly scena: string;
  readonly lingua: LinguaBanco;
  readonly variante: string;
  readonly seme: number;
  readonly criterio: string;
  readonly giudice: "persona" | "macchina";
  /** `si`, `no`, oppure vuoto finché nessuno ha guardato. */
  readonly verdetto: "si" | "no" | "";
  readonly note: string;
}

export const INTESTAZIONE_VERDETTO =
  "scena,lingua,variante,seme,criterio,giudice,verdetto,note";

/**
 * Le celle che il verdetto **deve** avere, in ordine canonico.
 *
 * Una per immagine e per criterio: con dieci scene, una lingua, due varianti,
 * un seme e sette criteri fanno 140 celle, di cui 120 le compila una persona.
 * Il numero è alto e va detto chiaro invece di scoprirlo dopo — vedi
 * `docs/BANCO-RENDER-3D.md`.
 */
export const celleAttese = (assi: AssiCorsa): CellaVerdetto[] => {
  const celle: CellaVerdetto[] = [];
  for (const chiave of immaginiAttese(assi)) {
    for (const criterio of assi.criteri) {
      celle.push({
        ...chiave,
        criterio: criterio.id,
        giudice: criterio.giudice,
        verdetto: "",
        note: "",
      });
    }
  }
  return celle;
};

export const chiaveCella = (c: {
  scena: string;
  lingua: string;
  variante: string;
  seme: number;
  criterio: string;
}): string => `${c.scena}/${c.lingua}/${c.variante}/${c.seme}/${c.criterio}`;

const CAMPI_VIETATI = /[",\r\n]/;

export const serializzaVerdetto = (celle: readonly CellaVerdetto[]): string =>
  [
    INTESTAZIONE_VERDETTO,
    ...celle.map((c) =>
      [c.scena, c.lingua, c.variante, String(c.seme), c.criterio, c.giudice, c.verdetto, c.note].join(","),
    ),
  ].join("\n") + "\n";

export interface LetturaVerdetto {
  readonly ok: boolean;
  readonly errori: readonly string[];
  readonly celle: readonly CellaVerdetto[];
}

/**
 * Legge un `verdetto.csv` e lo **valida contro le celle attese**.
 *
 * Rigido di proposito: intestazione esatta, stesso numero di righe, stesse
 * chiavi nello stesso ordine, valori solo `si`/`no`, niente virgole nelle note.
 * Un lettore tollerante qui sarebbe il difetto: accetterebbe un file a metà e
 * il confronto lo userebbe come se fosse intero.
 *
 * ⚠️ Le celle della **macchina** possono restare vuote soltanto se il file non
 * è mai passato da una corsa; quelle della **persona** vuote rendono il verdetto
 * non valido — è esattamente la differenza fra «non giudicato» e «bocciato»,
 * e confonderle vorrebbe dire dichiarare promossa una cosa che nessuno ha visto.
 */
export const leggiVerdetto = (
  testo: string,
  attese: readonly CellaVerdetto[],
): LetturaVerdetto => {
  const errori: string[] = [];
  const righe = testo.replace(/\r\n/g, "\n").split("\n").filter((r) => r.length > 0);

  if (!righe.length) return { ok: false, errori: ["il file è vuoto"], celle: [] };
  if (righe[0] !== INTESTAZIONE_VERDETTO) {
    return {
      ok: false,
      errori: [`intestazione diversa da quella attesa:\n  attesa: ${INTESTAZIONE_VERDETTO}\n  trovata: ${righe[0]}`],
      celle: [],
    };
  }

  const corpo = righe.slice(1);
  if (corpo.length !== attese.length) {
    errori.push(`righe: ${corpo.length} invece di ${attese.length}`);
  }

  const celle: CellaVerdetto[] = [];
  for (let i = 0; i < corpo.length; i += 1) {
    const campi = corpo[i].split(",");
    if (campi.length !== 8) {
      errori.push(`riga ${i + 2}: ${campi.length} campi invece di 8 (le virgole nelle note non sono ammesse)`);
      continue;
    }
    const [scena, lingua, variante, seme, criterio, giudice, verdetto, note] = campi;
    const cella: CellaVerdetto = {
      scena,
      lingua: lingua as LinguaBanco,
      variante,
      seme: Number(seme),
      criterio,
      // ⚠️ Niente `=== "macchina" ? … : "persona"`: quella riga trasformava
      // QUALUNQUE cosa — un refuso, una colonna spostata, una cella vuota — in
      // «persona», e il file passava. Un lettore che corregge in silenzio è
      // peggio di un lettore che non c'è.
      giudice: giudice === "macchina" ? "macchina" : "persona",
      verdetto: verdetto === "si" || verdetto === "no" ? verdetto : "",
      note,
    };
    const attesa = attese[i];
    if (attesa && chiaveCella(cella) !== chiaveCella(attesa)) {
      errori.push(`riga ${i + 2}: attesa ${chiaveCella(attesa)}, trovata ${chiaveCella(cella)}`);
    }
    if (giudice !== "macchina" && giudice !== "persona") {
      errori.push(`riga ${i + 2}: giudice «${giudice}» (ammessi soltanto: macchina, persona)`);
    }
    if (!Number.isInteger(cella.seme)) errori.push(`riga ${i + 2}: seme non numerico («${seme}»)`);
    if (verdetto !== "si" && verdetto !== "no" && verdetto !== "") {
      errori.push(`riga ${i + 2}: verdetto «${verdetto}» (ammessi: si, no, vuoto)`);
    }
    if (CAMPI_VIETATI.test(note)) errori.push(`riga ${i + 2}: la nota contiene un carattere vietato`);
    if (attesa && cella.giudice !== attesa.giudice) {
      errori.push(`riga ${i + 2}: giudice «${cella.giudice}» invece di «${attesa.giudice}»`);
    }
    celle.push(cella);
  }

  return { ok: errori.length === 0, errori, celle };
};

/** Le celle che una persona deve ancora guardare. */
export const celleDaCompilare = (celle: readonly CellaVerdetto[]): CellaVerdetto[] =>
  celle.filter((c) => c.giudice === "persona" && c.verdetto === "");

/**
 * **Tutte** le celle vuote, non solo quelle umane.
 *
 * ⚠️ Una cella della macchina vuota non è «non ancora guardata»: vuol dire che
 * quell'immagine non è stata misurata — la corsa ha un buco. Canonizzare un
 * verdetto che contiene un buco vorrebbe dire dargli la forma della cosa
 * definitiva, ed è la stessa famiglia del difetto delle 120 celle vuote.
 */
export const celleVuote = (celle: readonly CellaVerdetto[]): CellaVerdetto[] =>
  celle.filter((c) => c.verdetto === "");

/**
 * La forma canonica del verdetto: è questa che si confronta e si conserva.
 *
 * Il CSV serve a una persona per **scrivere**; il JSON serve alla macchina per
 * **confrontare**. Tenere le due cose separate evita l'errore classico di far
 * dipendere un confronto dall'ordine delle colonne di un foglio di calcolo.
 */
export interface VerdettoCanonico {
  readonly versioneBanco: string;
  readonly improntaAssi: string;
  readonly completa: boolean;
  readonly celle: readonly CellaVerdetto[];
}

export const verdettoCanonico = (
  dati: { versioneBanco: string; improntaAssi: string; completa: boolean },
  celle: readonly CellaVerdetto[],
): VerdettoCanonico => ({
  versioneBanco: dati.versioneBanco,
  improntaAssi: dati.improntaAssi,
  completa: dati.completa,
  celle: [...celle].sort((a, b) => chiaveCella(a).localeCompare(chiaveCella(b))),
});

// ── 3. IL CONFRONTO ──────────────────────────────────────────────────────────

export interface CorsaDaConfrontare {
  readonly nome: string;
  readonly versioneBanco: string;
  /** L'impronta **registrata nel manifesto**, non ricalcolata dai valori di oggi. */
  readonly improntaAssi: string;
  /**
   * Gli assi **registrati nel manifesto**.
   *
   * ⚠️ Servono a ricalcolare l'impronta e confrontarla con quella scritta: è
   * l'unico modo di accorgersi di un manifesto modificato a mano. E servono a
   * sapere quali celle aspettarsi **senza ricostruirle dai valori correnti** —
   * che era il difetto: se qualcuno cambiava una scena, il confronto si
   * aspettava le celle di oggi e giudicava un file di ieri.
   */
  readonly assi: AssiCorsa | null;
  readonly completa: boolean;
  readonly baseline: boolean;
  readonly verdetto: VerdettoCanonico | null;
}

export interface EsitoConfronto {
  readonly ok: boolean;
  readonly errori: readonly string[];
  readonly regressioni: readonly string[];
  readonly migliorie: readonly string[];
  readonly confrontate: number;
}

/**
 * Due corse si confrontano **solo** se hanno gli stessi assi e sono complete.
 *
 * ⚠️ Le due condizioni non sono formalità:
 *   · assi diversi vuol dire scene, semi, lingue, varianti, ricetta o versione
 *     diverse — il confronto direbbe «peggiorato» dando la colpa al preset per
 *     una cosa che abbiamo cambiato noi;
 *   · una corsa incompleta ha buchi, e un buco confrontato con un'immagine
 *     produce un verdetto inventato.
 * In tutti e due i casi la risposta giusta è **fermarsi**, non stimare.
 */
export const confrontaCorse = (
  prima: CorsaDaConfrontare,
  dopo: CorsaDaConfrontare,
): EsitoConfronto => {
  const errori: string[] = [];

  if (!prima.completa) errori.push(`«${prima.nome}» non è completa: non può fare da baseline`);
  if (!dopo.completa) errori.push(`«${dopo.nome}» non è completa: non può essere confrontata`);
  if (!prima.baseline) errori.push(`«${prima.nome}» non è una baseline: semi non confermati`);
  if (!dopo.baseline) errori.push(`«${dopo.nome}» non è una baseline: semi non confermati`);
  for (const corsa of [prima, dopo]) {
    if (!corsa.assi) {
      errori.push(`«${corsa.nome}»: il manifesto non porta gli assi, quindi non si può verificare niente`);
      continue;
    }
    const ricalcolata = improntaAssi(corsa.assi);
    if (ricalcolata !== corsa.improntaAssi) {
      errori.push(
        `«${corsa.nome}»: l'impronta scritta nel manifesto non corrisponde agli assi che porta con sé (${corsa.improntaAssi.slice(0, 12)}… contro ${ricalcolata.slice(0, 12)}…)`,
      );
    }
  }
  if (prima.improntaAssi !== dopo.improntaAssi) {
    errori.push(
      `assi diversi: ${prima.improntaAssi} contro ${dopo.improntaAssi} — scene, criteri, lingue, semi, varianti, ricetta o versione non coincidono`,
    );
  }
  if (prima.versioneBanco !== dopo.versioneBanco) {
    errori.push(`versione del banco diversa: ${prima.versioneBanco} contro ${dopo.versioneBanco}`);
  }
  if (!prima.verdetto) errori.push(`«${prima.nome}»: manca il verdetto`);
  if (!dopo.verdetto) errori.push(`«${dopo.nome}»: manca il verdetto`);
  if (errori.length) return { ok: false, errori, regressioni: [], migliorie: [], confrontate: 0 };

  const celleP = new Map(prima.verdetto!.celle.map((c) => [chiaveCella(c), c]));
  const celleD = new Map(dopo.verdetto!.celle.map((c) => [chiaveCella(c), c]));

  if (celleP.size !== celleD.size) {
    errori.push(`celle: ${celleP.size} contro ${celleD.size}`);
  }

  const regressioni: string[] = [];
  const migliorie: string[] = [];
  let confrontate = 0;

  for (const [chiave, cellaP] of celleP) {
    const cellaD = celleD.get(chiave);
    if (!cellaD) {
      errori.push(`${chiave}: presente prima e assente dopo`);
      continue;
    }
    if (cellaP.verdetto === "" || cellaD.verdetto === "") {
      errori.push(`${chiave}: verdetto non compilato — un vuoto non è un «sì»`);
      continue;
    }
    confrontate += 1;
    if (cellaP.verdetto === "si" && cellaD.verdetto === "no") regressioni.push(chiave);
    if (cellaP.verdetto === "no" && cellaD.verdetto === "si") migliorie.push(chiave);
  }
  for (const chiave of celleD.keys()) {
    if (!celleP.has(chiave)) errori.push(`${chiave}: assente prima e presente dopo`);
  }

  return {
    ok: errori.length === 0 && regressioni.length === 0,
    errori,
    regressioni,
    migliorie,
    confrontate,
  };
};

/**
 * Base contro proposta **dentro la stessa corsa**: è l'unico confronto in cui
 * le due colonne sono state generate con gli stessi semi, la stessa ricetta e
 * lo stesso giorno.
 *
 * Non è un cancello: è una tabella. La decisione se adottare la proposta la
 * prende una persona guardando questi numeri, non uno script guardando se stesso.
 */
export interface RigaConfrontoVarianti {
  readonly criterio: string;
  readonly base: number;
  readonly proposta: number;
  readonly totale: number;
}

export const confrontoVarianti = (
  celle: readonly CellaVerdetto[],
  criteri: readonly CriterioBanco[],
): RigaConfrontoVarianti[] =>
  criteri.map((criterio) => {
    const suo = celle.filter((c) => c.criterio === criterio.id);
    const base = suo.filter((c) => c.variante === "base");
    const proposta = suo.filter((c) => c.variante === "proposta");
    return {
      criterio: criterio.id,
      base: base.filter((c) => c.verdetto === "si").length,
      proposta: proposta.filter((c) => c.verdetto === "si").length,
      totale: Math.max(base.length, proposta.length),
    };
  });
