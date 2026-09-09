"use client";

import type { AzioneDemo } from "@/lib/demo";

// ─────────────────────────────────────────────────────────────────────────────
// IL BLOCCO DELLA DEMO, IN UN INTERRUTTORE SOLO (voce 105)
//
// ── ⚠️ PERCHÉ È STATO DI MODULO E NON UN PROP ──
// Le vie da cui il lavoro esce dall'editor stanno in posti che non si parlano:
// la barra in alto, la tavolozza dei comandi, i pannelli Hero, Anima, Blocco e
// codice a barre, «I miei blocchi», gli appunti, la copia di soccorso
// dell'uscita e il ponte degli export. Tre di quei pannelli arrivano a
// **caricamento differito**, montati da `editor-tool-panels.tsx` con
// un'interfaccia di props FISSA e condivisa da tutti: aggiungere `demo` lì
// avrebbe voluto dire toccare ogni pannello per una cosa che ne riguarda
// alcuni.
//
// E la via alternativa — far scendere il flag dentro `use-editor.ts` fino al
// ponte — avrebbe allargato un file che è **già oltre il proprio tetto** di
// righe. Un tetto che si alza per far passare una guardia non è più un tetto.
//
// ⚠️ L'ELENCO DELLE VIE NON STA SCRITTO QUI, e non è pigrizia: un elenco in un
// commento invecchia al primo pulsante nuovo restando autorevole — è già
// successo due volte in questo file. Sta in `tests/demo-inventario-sink.test.ts`,
// che lo **misura** sul sorgente e diventa rosso se ne compare uno che nessuno
// ha classificato.
//
// Qui l'interruttore è uno, lo accende l'editor quando la pagina è la demo, e
// ogni via lo interroga. È lo stesso schema che `i18n/extra.ts` usa già per i
// pezzi di dizionario: un modulo che una superficie accende quando si monta.
//
// ── ⚠️ CHI LO ACCENDE, E QUANDO ──
// Lo fa `editor.tsx` dentro un `useLayoutEffect`, che gira **dopo** che React
// ha scritto il DOM e **prima** che il browser disegni: quindi non esiste un
// istante in cui un pulsante è visibile, cliccabile, e non ancora protetto.
// Lo spegnimento è il `return` dello stesso effetto — accensione e cleanup
// nella stessa riga di codice, perché due metà in due effetti diversi è
// esattamente il modo in cui il blocco resta acceso su un progetto vero (da
// `/demo` si arriva a `/editor/<id>` senza ricaricare il browser).
// La controprova che nessuno separi le due metà è statica, in
// `tests/demo-policy.test.ts`.
//
// ── DOVE VIENE INTERROGATO ──
// In parte nei pulsanti, e in parte sotto di loro. I due punti che valgono
// come **garanzia**, perché non dipendono da chi si ricorda di chiamarli, sono:
//   · `utils.ts → downloadFile` — l'imbuto: PNG, JPG, WebP, SVG, il JSON del
//     foglio e la copia di soccorso ci passano tutti;
//   · `editor-export-bridge.ts → giro()` — perché PDF e PPTX **non** passano da
//     `downloadFile` (jsPDF e pptxgenjs scrivono il file da sé), e perché qui
//     il rifiuto arriva PRIMA di scaricare i loro motori.
// Tutti gli altri sono guardie sul pulsante, e servono per una ragione
// diversa: senza, il divieto arriverebbe **dopo** il lavoro (registrare un
// filmato, generare uno zip) oppure produrrebbe un messaggio falso. Quali
// siano, e che ci siano ancora, lo dice l'inventario.
// ─────────────────────────────────────────────────────────────────────────────

let attivo = false;
let avvisa: ((azione: AzioneDemo) => void) | null = null;

/**
 * Accende il blocco e dice a chi mostrare il rifiuto.
 *
 * ⚠️ È idempotente perché chi la chiama potrebbe rieseguirla (React può
 * rimontare un effetto): riaccendere una cosa accesa non deve significare
 * niente. Ma **non va chiamata durante il render** — è una scrittura su stato
 * globale, e il render è una funzione che React può ripetere, interrompere e
 * buttare via. Il posto giusto è `useLayoutEffect`, insieme al suo cleanup.
 */
export const accendiBloccoDemo = (
  onVietato: (azione: AzioneDemo) => void,
): void => {
  attivo = true;
  avvisa = onVietato;
};

/** Lo spegnimento: è il `return` dell'effetto che ha acceso il blocco. */
export const spegniBloccoDemo = (): void => {
  attivo = false;
  avvisa = null;
};

/** Accende e restituisce lo spegnimento. Comoda nelle prove. */
export const attivaBloccoDemo = (
  onVietato: (azione: AzioneDemo) => void,
): (() => void) => {
  accendiBloccoDemo(onVietato);
  return spegniBloccoDemo;
};

/** true se questa pagina è la demo. Per chi deve solo DECIDERE, non rifiutare. */
export const inDemo = (): boolean => attivo;

/**
 * Il rifiuto. Torna `true` se l'azione è stata bloccata — chi chiama esce
 * subito — e in quel caso ha già fatto comparire la spiegazione.
 *
 * ⚠️ TORNA `true` PER «BLOCCATO», non per «puoi procedere». È il verso che
 * rende la riga alla chiamata leggibile senza negazioni: `if (bloccaInDemo(…))
 * return;`. Il verso opposto si scrive uguale e si legge al contrario, ed è
 * così che una guardia finisce invertita.
 */
export const bloccaInDemo = (azione: AzioneDemo): boolean => {
  // ⚠️ Marco, 9/9: l'esenzione «esporta» nata coi sei percorsi SI TOGLE —
  // in demo non si scarica senza registrarsi (voce 105). La versione che
  // lasciava passare l'export faceva dire al cartellino «puoi scaricare»
  // mentre il download doveva essere bloccato: bug segnalato da Marco con
  // screenshot. Publishing, sharing and cloud writes still require auth.
  if (!attivo) return false;
  avvisa?.(azione);
  return true;
};

/**
 * Solo per le prove: rimette il modulo com'era appena importato.
 *
 * ⚠️ Serve perché lo stato di modulo sopravvive fra un test e l'altro dentro
 * lo stesso processo: senza, la seconda prova erediterebbe l'interruttore
 * della prima e sarebbe verde per il motivo sbagliato.
 */
export const azzeraBloccoDemo = (): void => {
  attivo = false;
  avvisa = null;
};
