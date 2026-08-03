"use client";

// ─────────────────────────────────────────────────────────────────────────────
// BARCODE — LA PIPELINE, IN UN POSTO SOLO (2/8).
//
// Dodici passi, in ordine, da un valore digitato a un SVG pronto:
// valida → normalizza → genera canonico → estrai geometria → costruisci la
// sagoma → intersecala con le barre → colora → componi.
//
// ── PERCHÉ ESISTE QUESTO FILE ──
// Perché **l'anteprima e l'inserimento nel foglio chiamino la stessa funzione**.
// Due strade diverse per lo stesso risultato è il modo in cui l'anteprima
// smette di corrispondere a ciò che finisce nel progetto — il difetto che
// questo progetto ha già pagato altrove, e che qui è tolto per costruzione:
// non c'è un secondo posto dove si disegni un barcode.
// ─────────────────────────────────────────────────────────────────────────────

import { disegnaBarcode } from "./disegna";
import { areaArtistica, estraiGeometria, type GeometriaBarcode } from "./geometria";
import {
  diagnosiSagoma,
  impedisceInserimento,
  type DiagnosiSagoma,
  type SorgenteSagoma,
} from "./maschera";
import {
  collocaMaschera,
  espandiMaschera,
  mascheraDaSvg,
  mascheraDaTracciato,
} from "./logo-raster";
import { sagomaPerId } from "./sagome";
import { validaValore, type MotivoNonValido } from "./validazione";
import {
  MASCHERA_ALTEZZA,
  MASCHERA_LARGHEZZA_MAX,
  altezzaArteValida,
  distanzaArteValida,
  type ConfigBarcode,
} from "./tipi";

export type EsitoGenerazione =
  | {
      ok: true;
      svg: string;
      /** Il valore davvero codificato: può avere la cifra di controllo aggiunta. */
      normalizzato: string;
      completato: boolean;
      diagnosi: DiagnosiSagoma | null;
      /** `true` quando la sagoma è talmente vuota che inserirla sarebbe un errore. */
      bloccante: boolean;
      geometria: GeometriaBarcode;
    }
  | { ok: false; motivo: MotivoNonValido | "generazione" };

/**
 * ⚠️ LA PROPORZIONE DELL'AREA ERA UNA COSTANTE, E ERA SBAGLIATA (3/8).
 *
 * Qui c'era `512 / 160` = 3,2 — le misure della GRIGLIA della maschera, che
 * non c'entrano niente con la forma dello spazio in cui il disegno finisce.
 * Con `contain` e le proporzioni conservate la sagoma veniva adattata a un
 * rettangolo immaginario: un gatto usciva schiacciato in una striscia centrale,
 * e la colpa sembrava della sagoma. Adesso arriva quella VERA, misurata sul
 * disegno: larghezza del codice diviso altezza dell'area artistica.
 */
const proporzioneDi = (larghezza: number, altezzaArte: number): number =>
  altezzaArte > 0 ? larghezza / altezzaArte : MASCHERA_LARGHEZZA_MAX / MASCHERA_ALTEZZA;

/**
 * Costruisce la sorgente della sagoma dalla configurazione.
 *
 * ⚠️ Torna `null` in modalità standard, ed è quello che tiene la modalità
 * esistente identica a prima: senza sorgente il renderer disegna le barre
 * intere, sullo stesso percorso di sempre.
 */
const costruisciSorgente = async (
  config: ConfigBarcode,
  proporzioneArea: number,
): Promise<SorgenteSagoma | null> => {
  if (config.mode !== "artistic") return null;

  // ── Logo personalizzato ──
  const forma = config.customShape;
  if (config.styleId === "custom-logo" && forma) {
    let base = null as Awaited<ReturnType<typeof mascheraDaSvg>> | null;
    if (forma.mascheraCompatta) {
      base = { ok: true, maschera: espandiMaschera(forma.mascheraCompatta) };
    } else if (forma.sanitizedSvg) {
      base = await mascheraDaSvg(forma.sanitizedSvg, { larghezza: 512, altezza: 512 });
    }
    if (!base || !base.ok) return null;
    const collocata = collocaMaschera(base.maschera, {
      fit: forma.fit,
      scale: forma.scale,
      offsetX: forma.offsetX,
      offsetY: forma.offsetY,
      padding: forma.padding,
      preserveAspectRatio: forma.preserveAspectRatio,
      proporzioneArea,
    });
    if (!collocata) return null;
    return {
      tipo: "maschera",
      maschera: collocata,
      soglia: forma.threshold,
      invert: forma.invert,
    };
  }

  // ── Sagoma del registro ──
  const sagoma = sagomaPerId(config.styleId);
  if (!sagoma) return null;
  if (sagoma.famiglia === "envelope" && sagoma.altezzaA) {
    return { tipo: "profilo", altezzaA: sagoma.altezzaA };
  }
  if (!sagoma.path) return null;
  const base = await mascheraDaTracciato(sagoma.path);
  if (!base.ok) return null;
  // ⚠️ SCALA 1 E MARGINE ZERO (3/8), e non è una svista.
  // C'erano `scale: 0.95` e `padding: 0.02`: un vuoto fisso del 5% attorno alla
  // sagoma, che sommato alla distanza dal codice avrebbe reso il numero mostrato
  // dal cursore diverso dalla distanza vera. Lo spazio sotto il disegno lo
  // decide `artGap` e nient'altro — a zero si toccano davvero, come chiesto.
  // La maschera è già ritagliata al contenuto da `stringi`, quindi «riempie
  // l'area» vuol dire che la sagoma tocca i propri bordi, non la sua cornice.
  const collocata = collocaMaschera(base.maschera, {
    fit: "contain",
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    padding: 0,
    preserveAspectRatio: true,
    proporzioneArea,
  });
  return collocata
    ? { tipo: "maschera", maschera: collocata, soglia: 128, invert: false }
    : null;
};

/**
 * Genera il barcode. `JsBarcode` si carica a richiesta: chi non apre questo
 * pannello non ne paga i byte.
 */
export const generaBarcode = async (
  config: ConfigBarcode,
): Promise<EsitoGenerazione> => {
  const esito = validaValore(config.value, config.format);
  if (!esito.ok) return { ok: false, motivo: esito.motivo };

  let markup = "";
  try {
    const { default: JsBarcode } = await import("jsbarcode");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    let valido = true;
    JsBarcode(svg, esito.normalizzato, {
      format: config.format,
      width: 3,
      height: 120,
      margin: 14,
      // Il colore vero lo mette il nostro renderer: qui serve solo che le
      // barre esistano. Chiedere già il colore giusto non cambierebbe niente e
      // legherebbe la geometria a una scelta di stile.
      lineColor: "#000000",
      background: config.backgroundColor ?? "#ffffff",
      displayValue: config.displayValue,
      font: "Arial",
      fontSize: 24,
      textMargin: 8,
      valid: (v: boolean) => {
        valido = v;
      },
    });
    if (!valido || !svg.childNodes.length) return { ok: false, motivo: "generazione" };
    markup = new XMLSerializer().serializeToString(svg);
  } catch {
    return { ok: false, motivo: "generazione" };
  }

  const geometria = estraiGeometria(markup, (m) =>
    new DOMParser().parseFromString(m, "image/svg+xml"),
  );
  if (!geometria) return { ok: false, motivo: "generazione" };

  // La proporzione vera dell'area del disegno, non una costante: la sagoma va
  // adattata allo spazio in cui finisce davvero.
  const areaDisegno = areaArtistica(
    geometria,
    config.protectedZoneRatio,
    altezzaArteValida(config.artHeight),
    distanzaArteValida(config.artGap),
  );
  const sorgente = await costruisciSorgente(
    config,
    proporzioneDi(geometria.larghezza, areaDisegno.altezzaArtistica),
  );
  const diagnosi = sorgente ? diagnosiSagoma(sorgente) : null;

  const svg = disegnaBarcode({
    geometria,
    config: { ...config, normalizedValue: esito.normalizzato },
    // Una sagoma vuota non si disegna: darebbe un barcode senza parte alta,
    // cioè un risultato che nessuno ha chiesto. Si mostra lo standard e si
    // dice perché.
    sorgente: diagnosi && impedisceInserimento(diagnosi) ? null : sorgente,
    modoApplicazione: config.customShape?.applicationMode ?? "silhouette",
  });

  return {
    ok: true,
    svg,
    normalizzato: esito.normalizzato,
    completato: esito.completato,
    diagnosi,
    bloccante: Boolean(diagnosi && impedisceInserimento(diagnosi)),
    geometria,
  };
};
