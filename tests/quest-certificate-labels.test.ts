// Prove delle ETICHETTE DELL'ATTESTATO (30/7).
//
// Sono nate duplicate: le avevo scritte una volta nella pagina di verifica e
// una volta nella rotta che disegna l'immagine social. Due copie della stessa
// tabella vogliono dire che il giorno in cui si aggiunge un livello se ne
// aggiorna una — e le due superfici cominciano a raccontare cose diverse dello
// stesso documento, che e' esattamente cio' che un attestato non puo' fare.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  ETICHETTE_LIVELLO,
  ETICHETTE_PERCORSO,
  descriviAttestato,
} from "../src/lib/quest-certificate-labels";

test("un livello si scrive col suo nome, non con la chiave", () => {
  assert.equal(descriviAttestato("level", "quest.level.artisan"), "Livello Artigiano");
  assert.equal(descriviAttestato("level", "quest.level.icon"), "Livello Icona");
});

test("un percorso dice «completato» sulla pagina e no sull'immagine", () => {
  // Sull'immagine il titolo e' enorme: una parola in piu' manda a capo e la
  // frase perde una riga di respiro. Stessa informazione, due misure.
  assert.equal(descriviAttestato("path", "create"), "Percorso Crea completato");
  assert.equal(
    descriviAttestato("path", "create", { completo: false }),
    "Percorso Crea",
  );
});

test("un soggetto sconosciuto NON diventa un errore", () => {
  // Un attestato firmato mesi fa con un livello che nel frattempo abbiamo
  // rinominato resta un attestato valido: mostrarlo grezzo e' meglio che
  // mostrare «undefined» o rifiutarlo. La firma vale, il nome e' un dettaglio.
  assert.equal(descriviAttestato("level", "quest.level.mai-visto"), "Livello quest.level.mai-visto");
  assert.equal(descriviAttestato("path", "boh", { completo: false }), "Percorso boh");
});

test("tutti i livelli del prodotto hanno un nome in italiano", () => {
  // Se domani si aggiunge un livello e ci si dimentica dell'etichetta, la
  // pagina mostra la chiave interna a una persona: brutto, e sembra un guasto.
  const chiavi = Object.keys(ETICHETTE_LIVELLO);
  assert.ok(chiavi.length >= 7, `livelli ${chiavi.length}`);
  for (const k of chiavi) {
    assert.ok(k.startsWith("quest.level."), k);
    assert.ok(ETICHETTE_LIVELLO[k] && !ETICHETTE_LIVELLO[k].includes("."), k);
  }
  for (const k of Object.keys(ETICHETTE_PERCORSO)) {
    assert.ok(ETICHETTE_PERCORSO[k]?.length > 2, k);
  }
});
