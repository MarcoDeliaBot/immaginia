// ─────────────────────────────────────────────────────────────────────────────
// LA STRADA DEL BANCO — derivata dal contratto canonico, non ricopiata.
//
// ⚠️ QUI PRIMA C'ERA UNA COPIA, E LA COPIA ERA IL DIFETTO.
// Il banco è nato su `9503c276` e si portava dietro un file suo con modello,
// passi e indirizzo dello Space scritti a mano. Due difetti in uno: fingeva di
// essere condiviso con la rotta (non lo era) e **duplicava** valori che nel
// frattempo la produzione aveva imparato a dire meglio. Sul main corrente
// (`887e1797`, voce 106) quei valori non sono più tre stringhe: sono un
// **contratto** — `src/lib/fornitori-immagine.ts` — che porta l'identità del
// fornitore, il suo modello, la traduzione della misura nella sua lingua e la
// prova di dove è stato letto.
//
// Adesso il banco importa **quel** contratto e ne deriva tutto:
//   · l'identità con cui si presenta nel manifesto → `SPACE.id`;
//   · l'indirizzo di base → costruito da `SPACE.modello`, che è l'host;
//   · la misura da mandare → `SPACE.misuraIn(size)`, e se torna `null` non si
//     genera: è la domanda «questo fornitore sa fare questa misura?» fatta
//     **prima** di spendere, invece che scoperta misurando il file tornato.
//
// ⚠️ **FAL non compare, ed è voluto.** La strada del fornitore è stata
// eliminata dal banco: finché non torna, il contratto di FAL qui non serve, e
// nominarlo darebbe l'idea che il banco lo eserciti.
//
// ⚠️ **Il banco NON è la rotta.** Condivide questo contratto e basta: manda un
// seme che la rotta non manda, non applica quota né limiti, non conserva
// niente. Le differenze stanno in `banco-render-3d.ts`, dichiarate una per una.
// ─────────────────────────────────────────────────────────────────────────────

import { SPACE } from "@/lib/fornitori-immagine";
import type { Misura } from "@/lib/proporzioni-immagine";

/**
 * Da dove viene il contratto che il banco usa.
 *
 * ⚠️ È un dato e non un commento perché una prova possa pretenderlo: il file
 * `src/lib/fornitori-immagine.ts` è arrivato in questo ramo **verbatim** dal
 * commit qui sotto, non riscritto. Quando il ramo sarà portato su quel main,
 * quel file sparisce dal confronto perché è identico — e questa dichiarazione
 * resta a dire perché c'era.
 */
export const ISOLAMENTO = {
  natura: "contratto-canonico" as const,
  /** Il commit su cui il banco è nato. */
  baseCommit: "9503c276309f27d94da83739488b89f502495b4f",
  /** Il commit da cui viene, identico, il contratto dei fornitori. */
  contrattoDa: "887e179704be56e84f40726b2d227f543df7f789",
  /**
   * ⚠️ **Il file da OMETTERE nel trapianto.**
   *
   * `src/lib/fornitori-immagine.ts` è in questo ramo come **duplicato
   * canonico**: byte identico a quello di `contrattoDa`, non una nostra
   * versione. Sta qui solo perché il ramo è nato su una base che non ce
   * l'aveva. Quando il lavoro verrà trapiantato sul main corrente quel file
   * **non si porta dietro**: c'è già, ed è lo stesso.
   *
   * Scritto come dato e non come commento perché una prova possa pretenderlo,
   * e perché chi farà il trapianto lo legga senza dover ricostruire la storia.
   */
  duplicatoDaOmettere: "src/lib/fornitori-immagine.ts",
  comeSiIntegra:
    "portare il ramo su quel main OMETTENDO src/lib/fornitori-immagine.ts, che è già identico lì: il banco continua a importare SPACE da @/lib/fornitori-immagine senza cambiare una riga",
} as const;

/** L'identità della strada, come la scrive il manifesto. */
export const STRADA_BANCO = {
  provider: SPACE.id,
  /** L'indirizzo di base, **derivato** dall'host del contratto. */
  base: `https://${SPACE.modello}`,
} as const;

/**
 * I passi di calcolo.
 *
 * Non stanno nel contratto — lì c'è **come si nomina il fornitore e come gli si
 * dice la misura**, non quanto lavoro fargli fare — e qui sono un parametro
 * della corsa, dichiarato. Quattro è il valore che la pagina dichiara alle
 * persone («schnell significa pochi passi»).
 */
export const PASSI_BANCO = 4;

/**
 * Il nome del repository su Hugging Face, per chiedere le due revisioni.
 *
 * ⚠️ Non è l'indirizzo (quello è `STRADA_BANCO.base`, derivato dal contratto):
 * è il nome con cui le API di Hugging Face conoscono **sia il modello sia lo
 * Space** — `/api/models/<repo>` e `/api/spaces/<repo>`, stesso nome in due
 * spazi di nomi diversi. Sono gli indirizzi **info**: è lì che sta la revisione
 * del repository, mentre `/runtime` dice stato e macchina. Gli indirizzi li
 * costruisce `banco-render-3d-rete.ts`, che li prova senza rete.
 *
 * Il contratto non porta questo nome; il giorno in cui lo porterà, questa riga
 * sparisce.
 */
export const REPO_HF = "black-forest-labs/FLUX.1-schnell";

/**
 * La misura nella lingua dello Space, o `null` se non la sa esprimere.
 *
 * È `SPACE.misuraIn` e basta: il banco non riscrive la traduzione, la chiede al
 * contratto. Se un domani lo Space cambiasse firma, cambierebbe lì — e il banco
 * si fermerebbe invece di mandare due numeri che nessuno guarda.
 */
export const misuraPerLoSpazio = (misura: Misura) => SPACE.misuraIn(misura);

/**
 * La ricetta in una riga, per impronte e manifesti: **derivata dal contratto**.
 *
 * Se cambia l'identità del fornitore o il suo modello, due corse smettono di
 * essere confrontabili — ed è proprio il caso in cui un confronto direbbe
 * «peggiorato» dando la colpa alla cosa sbagliata.
 */
export const ricettaInRiga = (
  contratto: { id: string; modello: string } = SPACE,
  passi: number = PASSI_BANCO,
): string => `${contratto.id}|${contratto.modello}|${passi}`;

/** La dichiarazione di provenienza è completa? Si prova con copie guaste. */
export const validaIsolamento = (dichiarazione: {
  natura: string;
  baseCommit: string;
  contrattoDa: string;
  duplicatoDaOmettere: string;
  comeSiIntegra: string;
}): string[] => {
  const errori: string[] = [];
  if (dichiarazione.natura !== "contratto-canonico") {
    errori.push(
      `il banco si dichiara «${dichiarazione.natura}»: l'unica natura ammessa è «contratto-canonico»`,
    );
  }
  for (const [nome, valore] of [
    ["baseCommit", dichiarazione.baseCommit],
    ["contrattoDa", dichiarazione.contrattoDa],
  ] as const) {
    if (!/^[0-9a-f]{40}$/.test(valore)) errori.push(`${nome} non è un commit intero: «${valore}»`);
  }
  if (dichiarazione.baseCommit === dichiarazione.contrattoDa) {
    errori.push("base e contratto coincidono: allora la dichiarazione non serve");
  }
  if (!/fornitori-immagine/.test(dichiarazione.comeSiIntegra)) {
    errori.push("la dichiarazione non dice da dove viene il contratto");
  }
  if (!dichiarazione.duplicatoDaOmettere.endsWith(".ts")) {
    errori.push("la dichiarazione non nomina il file duplicato da omettere nel trapianto");
  }
  if (!dichiarazione.comeSiIntegra.includes(dichiarazione.duplicatoDaOmettere)) {
    errori.push(
      "la dichiarazione nomina il duplicato ma non dice, nelle istruzioni di trapianto, che va omesso",
    );
  }
  return errori;
};
