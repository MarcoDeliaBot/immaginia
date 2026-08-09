// ─────────────────────────────────────────────────────────────────────────────
// COME SI CHIAMA UN ATTESTATO, IN UN POSTO SOLO (30/7).
//
// Le etichette («Livello Artigiano», «Percorso Crea completato») servono in due
// superfici che devono dire la STESSA cosa: la pagina di verifica e l'immagine
// dell'anteprima social. Chi vede l'anteprima e poi apre il link deve
// riconoscere quello che ha appena visto; se le due si scrivono a mano in due
// file, il giorno che si aggiunge un livello se ne aggiorna uno.
//
// Non sono tradotte, ed è voluto: un attestato è un documento, e il suo testo
// non cambia con la lingua di chi lo guarda — come un diploma non si traduce
// perché lo legge uno straniero. La pagina intorno resta multilingua.
// ─────────────────────────────────────────────────────────────────────────────
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enQuest } from "@/lib/i18n/en-quest";

// Le stringhe di Quest stanno fuori dal pacchetto iniziale (voce 32): chi le
// usa se le porta dietro, cosi' l'editor non le scarica mai.
registraDizionarioExtra(enQuest);

import type { CertificateKind } from "@/lib/quest-certificate";

export const ETICHETTE_PERCORSO: Record<string, string> = {
  create: "Crea",
  explore: "Esplora",
  contribute: "Contribuisci",
  work: "Lavora",
};

export const ETICHETTE_LIVELLO: Record<string, string> = {
  "quest.level.spark": "Scintilla",
  "quest.level.explorer": "Esploratore",
  "quest.level.creator": "Creatore",
  "quest.level.artisan": "Artigiano",
  "quest.level.author": "Autore",
  "quest.level.master": "Maestro",
  "quest.level.icon": "Icona",
};

/**
 * La frase dell'attestato.
 *
 * `completo` distingue le due superfici: la pagina scrive «Percorso Crea
 * **completato**», l'immagine no — su un'immagine larga 1200 il titolo è enorme
 * e una parola in più manda a capo. Il soggetto sconosciuto **non** diventa un
 * errore: si mostra così com'è, perché un attestato vecchio firmato con un
 * livello che nel frattempo abbiamo rinominato resta un attestato valido.
 */
export const descriviAttestato = (
  kind: CertificateKind,
  subject: string,
  { completo = true }: { completo?: boolean } = {},
): string =>
  kind === "level"
    ? `Livello ${ETICHETTE_LIVELLO[subject] ?? subject}`
    : `Percorso ${ETICHETTE_PERCORSO[subject] ?? subject}${completo ? " completato" : ""}`;
