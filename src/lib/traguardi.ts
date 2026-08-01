// ─────────────────────────────────────────────────────────────────────────────
// LA CRONOLOGIA DEI TRAGUARDI (1/8, voce 3 della coda).
//
// Il confine scritto in coda: *«il singolo attestato si condivide dal 30/7 e il
// pannello Quest sta nella Dashboard: manca la pagina che li RACCOGLIE»*.
//
// ── COSA AGGIUNGE DAVVERO UNA PAGINA ──
// Ricopiare il pannello della Dashboard in una pagina non sarebbe raccogliere
// niente: sarebbe la stessa cosa due volte. Quello che nessuna superficie
// mostra è **quando** le cose sono successe — e il dato esiste già, nella
// tabella `quest_notice`: una riga per traguardo, con la data.
//
// ── ⚠️ LA DATA NON È LA DATA DEL TRAGUARDO, E VA DETTO ──
// `quest_notice` nasce il 30/7 e la riga si scrive la **prima volta che il
// sistema vede** il traguardo, non quando è stato raggiunto. Chi aveva già il
// livello Artigiano il 25/7 ha una riga datata 30/7.
//
// Scrivere «raggiunto il 30 luglio» sarebbe **falso**, e falso in un modo che
// nessuno potrebbe correggere: la data vera non ce l'ha nessuno. Quindi la
// parola è «registrato», e la pagina spiega da quando si registra. Una data
// approssimata spacciata per esatta è peggio di una data assente, perché quella
// assente si vede.
// ─────────────────────────────────────────────────────────────────────────────

import { ETICHETTE_LIVELLO, ETICHETTE_PERCORSO } from "@/lib/quest-certificate-labels";
import { CHALLENGE_CATALOG } from "@/lib/quest-challenges";

/** Il giorno in cui `quest_notice` ha cominciato a registrare. */
export const REGISTRA_DA = "2026-07-30";

export type GenereTraguardo = "livello" | "percorso" | "sfida";

export interface Traguardo {
  /** La chiave grezza di `quest_notice`: `level:…`, `path:…`, `challenge:…`. */
  chiave: string;
  genere: GenereTraguardo;
  /**
   * Come si chiama, in parole. Per livelli e percorsi è il testo definitivo:
   * quelle etichette **non si traducono** di proposito — un attestato è un
   * documento, e il suo testo non cambia con la lingua di chi lo guarda
   * (`quest-certificate-labels.ts`, 30/7).
   */
  titolo: string;
  /**
   * ⚠️ Solo per le sfide: la chiave i18n del nome, da tradurre **nel
   * componente**. Il modulo puro non traduce, ed è una regola già pagata in
   * questo progetto: chi conosce la lingua è chi ha `t`, e una stringa tradotta
   * cotta qui dentro tornerebbe in italiano a chi usa l'inglese.
   */
  chiaveTesto?: string;
  /** La settimana ISO di una sfida, se è una sfida. */
  settimana?: string;
  /** Quando la riga è stata scritta (ISO), non quando è stato raggiunto. */
  registratoIl: string | null;
}

/**
 * Da chiave a frase. Una chiave che non si riconosce **non sparisce**: si
 * mostra com'è. Un traguardo vecchio, con un livello che nel frattempo abbiamo
 * rinominato, resta un traguardo raggiunto — nasconderlo sarebbe togliere
 * qualcosa a chi l'ha fatto.
 */
export const leggiTraguardo = (chiave: string, registratoIl: string | null): Traguardo => {
  const taglio = chiave.indexOf(":");
  const tipo = taglio < 0 ? chiave : chiave.slice(0, taglio);
  const resto = taglio < 0 ? "" : chiave.slice(taglio + 1);

  if (tipo === "level") {
    return {
      chiave,
      genere: "livello",
      titolo: `Livello ${ETICHETTE_LIVELLO[resto] ?? resto}`,
      registratoIl,
    };
  }
  if (tipo === "path") {
    return {
      chiave,
      genere: "percorso",
      titolo: `Percorso ${ETICHETTE_PERCORSO[resto] ?? resto} completato`,
      registratoIl,
    };
  }
  if (tipo === "challenge") {
    // `challenge:2026-W31:weekly.projects.2` → settimana + id della sfida.
    const taglioSfida = resto.indexOf(":");
    const settimana = taglioSfida < 0 ? "" : resto.slice(0, taglioSfida);
    const id = taglioSfida < 0 ? resto : resto.slice(taglioSfida + 1);
    const def = CHALLENGE_CATALOG.find((c) => c.id === id);
    return {
      chiave,
      genere: "sfida",
      // Il titolo di riserva è l'id, non una frase inventata: se un giorno una
      // sfida sparisce dal catalogo, chi l'aveva vinta la vede comunque.
      titolo: id,
      ...(def ? { chiaveTesto: def.titleKey } : {}),
      ...(settimana ? { settimana } : {}),
      registratoIl,
    };
  }
  return { chiave, genere: "sfida", titolo: chiave, registratoIl };
};

/**
 * La cronologia, **dalla più recente**. Le righe senza data finiscono in fondo:
 * sono comunque traguardi, ma non sanno dire quando — e metterle in cima
 * fingerebbe che siano le ultime.
 */
export const cronologia = (
  righe: { chiave: string; registratoIl: string | null }[],
): Traguardo[] =>
  righe
    .map((r) => leggiTraguardo(r.chiave, r.registratoIl))
    .sort((a, b) => {
      if (!a.registratoIl && !b.registratoIl) return 0;
      if (!a.registratoIl) return 1;
      if (!b.registratoIl) return -1;
      return b.registratoIl.localeCompare(a.registratoIl);
    });

export interface ContoTraguardi {
  livelli: number;
  percorsi: number;
  sfide: number;
}

export const conta = (traguardi: Traguardo[]): ContoTraguardi => ({
  livelli: traguardi.filter((t) => t.genere === "livello").length,
  percorsi: traguardi.filter((t) => t.genere === "percorso").length,
  sfide: traguardi.filter((t) => t.genere === "sfida").length,
});
