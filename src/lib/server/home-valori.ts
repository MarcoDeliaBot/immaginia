// ─────────────────────────────────────────────────────────────────────────────
// CHE COSA C'È ADESSO SULLA HOME, IN UNA LINGUA (voce 44).
//
// Serve al pannello Admin, e serve per una ragione precisa: i campi non devono
// aprirsi **vuoti**. Un modulo con venti caselle bianche non dice a nessuno che
// cosa sta cambiando, e chi scrive dentro una casella bianca sta scrivendo alla
// cieca. Qui si rende la homepage esattamente come la renderebbe il sito, in
// quella lingua, e si legge che cosa contiene ogni campo.
//
// ⚠️ **Il testo predefinito NON si copia in un elenco a parte.** Sarebbe la
// scorciatoia ovvia — una tabella di stringhe da mostrare nel pannello — ed è
// la stessa scorciatoia che nel resto di questo progetto è già costata due
// volte: una copia diverge dall'originale il giorno in cui qualcuno cambia
// l'originale, e nessuno se ne accorge finché non lo guarda. Leggendo dalla
// pagina vera, il pannello non può mostrare un testo diverso da quello che c'è.
//
// ⚠️ **Non tutte le sezioni esistono in tutte le lingue**, ed è la ragione per
// cui questo modulo restituisce anche l'elenco di quelle presenti. Misurato il
// 13/8: «Come funziona» c'è **solo in italiano** — la riscrittura editoriale
// per le altre trentasei lingue sostituisce in un colpo solo tutto ciò che sta
// fra i vantaggi e i modelli, e se la porta via. Senza questo elenco il
// pannello offrirebbe di riscrivere dieci campi che in quella lingua non
// arriveranno mai a un browser.
// ─────────────────────────────────────────────────────────────────────────────

import fs from "fs";
import path from "path";

import { applicaEditorialeCompleto } from "@/lib/landing-editorial";
import {
  isLandingLocale,
  localizeLandingHtml,
  type LandingLocale,
} from "@/lib/landing-locales";
import { leggiValoriCorrenti, type ValoreCorrente } from "@/lib/home-sezioni-html";
import { SEZIONI_HOME } from "@/lib/home-sezioni";

/**
 * Un numero di modelli qualsiasi: serve solo perché la sezione dei modelli si
 * scriva per intero. Il conteggio vero lo mette la pagina a ogni visita, e non
 * è un campo modificabile proprio per questo — una cifra scelta a mano dal
 * pannello sarebbe ferma al giorno in cui è stata scritta.
 */
const MODELLI_FINTI = 10;

let cache: string | null = null;

const landingGrezza = (): string => {
  // Una lettura da disco per richiesta del pannello non sarebbe un problema,
  // ma il file non cambia mai a processo acceso: si legge una volta.
  cache ??= fs.readFileSync(
    path.join(process.cwd(), "src/app/(marketing)/_landing.html"),
    "utf8",
  );
  return cache;
};

/** La home come la vedrebbe chi apre quella lingua, senza sessione né database. */
export const homeResaPerLingua = (lingua: LandingLocale): string => {
  let html = landingGrezza();
  html = html.replaceAll("4.000+ template", `${MODELLI_FINTI} template reali`);
  html = localizeLandingHtml(html, lingua, MODELLI_FINTI);
  html = applicaEditorialeCompleto(html, lingua);
  return html;
};

export interface QuadroLingua {
  lingua: LandingLocale;
  /** Le sezioni che questa lingua ha davvero, nell'ordine del documento. */
  sezioni: string[];
  /** Il contenuto attuale di ogni campo presente. */
  valori: Record<string, ValoreCorrente>;
  /**
   * I campi dichiarati che in questa lingua **non esistono**, con il perché.
   * Il pannello li mostra spenti invece di nasconderli: sapere che una sezione
   * manca è un'informazione, non un dettaglio da nascondere.
   */
  assenti: string[];
}

export const quadroPerLingua = (valore: string): QuadroLingua => {
  const lingua: LandingLocale = isLandingLocale(valore) ? valore : "en_us";
  const html = homeResaPerLingua(lingua);
  const valori = leggiValoriCorrenti(html);
  const sezioni = [
    ...html.matchAll(/<section[^>]*data-od-id="([^"]+)"/g),
  ].map((m) => m[1]);
  const noti = new Set(SEZIONI_HOME.map((s) => s.id));
  const assenti = SEZIONI_HOME.flatMap((sezione) =>
    sezione.campi
      .filter((campo) => !campo.variabileCss && !valori[campo.chiave])
      .map((campo) => campo.chiave),
  );
  return {
    lingua,
    sezioni: sezioni.filter((id) => noti.has(id)),
    valori,
    assenti,
  };
};
