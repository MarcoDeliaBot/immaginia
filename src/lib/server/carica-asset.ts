// ─────────────────────────────────────────────────────────────────────────────
// SALVARE UN ASSET DAL SERVER (31/7) — il pezzo che permette a un assistente di
// mandare un'immagine e un progetto **nella stessa chiamata**.
//
// ── PERCHE' NON SI INCOLLA L'IMMAGINE DENTRO IL PROGETTO ──
// La strada corta sarebbe mettere un `data:` URI dentro il JSON del documento.
// Funziona, e costa caro per sempre: quel JSON viaggia **per intero a ogni
// apertura e a ogni salvataggio automatico**. Una foto da 300 kB su un progetto
// aperto venti volte sono sei megabyte che non si vedono da nessuna parte — e'
// scritto nell'audit dell'egress del 26/7, quando la quota di Neon e' finita
// per meno di questo. E il tetto sul `json` e' 3 MB: due foto e il progetto non
// si salva piu'.
//
// Quindi il file va dove vanno gli altri file, e nel documento resta un
// indirizzo.
//
// ── PERCHE' `UTApi` E NON UNA ROTTA NUOVA ──
// `uploadthing` e' gia' una dipendenza e la sua API server esiste: nessun
// pacchetto nuovo, nessun bucket nuovo, e i file finiscono nello stesso posto
// di quelli caricati dal browser — cioe' vengono serviti, cancellati e contati
// come tutti gli altri.
// ─────────────────────────────────────────────────────────────────────────────

import { UTApi } from "uploadthing/server";

export interface AssetDaCaricare {
  id: string;
  nome: string;
  mime: string;
  byte: Buffer;
}

export interface AssetCaricato {
  id: string;
  url: string;
}

/** Istanza pigra: crearla all'import farebbe fallire il build senza la chiave. */
let api: UTApi | null = null;
const client = (): UTApi => {
  if (!api) api = new UTApi();
  return api;
};

/**
 * Carica gli asset e torna gli indirizzi, nell'ordine ricevuto.
 *
 * Lancia se anche uno solo fallisce, e **di proposito**: chi chiama scrive la
 * riga del progetto solo dopo. Salvare un progetto che punta a un'immagine mai
 * caricata lascerebbe in dashboard una grafica rotta che nessuno sa perche' e'
 * rotta — e il difetto si scoprirebbe aprendola, cioe' tardi.
 */
export const caricaAssetProgetto = async (
  file: AssetDaCaricare[],
): Promise<AssetCaricato[]> => {
  if (!file.length) return [];
  if (!process.env.UPLOADTHING_SECRET && !process.env.UPLOADTHING_TOKEN) {
    // Si dice il nome della variabile che manca. «Errore di configurazione»
    // manda a cercare per mezz'ora una cosa che si sistema in dieci secondi:
    // e' la stessa lezione della diagnostica storage (24/7).
    throw new Error(
      "manca UPLOADTHING_SECRET (o UPLOADTHING_TOKEN): senza, gli asset non si possono salvare",
    );
  }
  const esiti = await client().uploadFiles(
    file.map((f) => new File([new Uint8Array(f.byte)], f.nome, { type: f.mime })),
  );
  const caricati: AssetCaricato[] = [];
  esiti.forEach((esito, i) => {
    if (esito.error || !esito.data?.url) {
      throw new Error(
        `asset «${file[i].id}»: ${esito.error?.message ?? "il servizio non ha restituito un indirizzo"}`,
      );
    }
    caricati.push({ id: file[i].id, url: esito.data.url });
  });
  return caricati;
};
