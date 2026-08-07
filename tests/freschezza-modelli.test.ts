import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  GIORNI_FERMA,
  GIORNI_PROMESSA,
  freschezzaModelli,
  spiegaFreschezza,
} from "../src/features/templates/freschezza";

// ─────────────────────────────────────────────────────────────────────────────
// LA PROMESSA «NE NASCONO OGNI GIORNO» SI MISURA (voce 33)
//
// ⚠️ Marco ha deciso il 4/8 che **la frase resta**: è un impegno legato al
// flusso n8n, non una bugia. Chi riprende non riapra quella discussione.
// Quello che mancava è il modo di sapere se l'impegno è mantenuto — e senza,
// la frase non era né vera né falsa: era invisibile.
//
// Il tempo si passa come argomento, non si legge dall'orologio: altrimenti la
// soglia dei due giorni si proverebbe solo aspettando due giorni. Stessa
// ragione delle soglie dell'attesa sulle immagini (voce 55).
// ─────────────────────────────────────────────────────────────────────────────

const ORA = Date.UTC(2026, 7, 7, 12, 0, 0); // 7 agosto 2026, mezzogiorno
const giorniFa = (n: number) => new Date(ORA - n * 86_400_000).toISOString();

test("un modello di oggi tiene la promessa", () => {
  const f = freschezzaModelli([giorniFa(0)], ORA);
  assert.equal(f.stato, "mantenuta");
  assert.equal(f.giorni, 0);
});

test("conta il PIÙ RECENTE, non il primo dell'elenco", () => {
  // ⚠️ Se guardasse il primo, l'ordine della query deciderebbe il verdetto — e
  // una `orderBy` cambiata altrove renderebbe questa misura muta senza che
  // nessun controllo se ne accorga.
  const f = freschezzaModelli([giorniFa(40), giorniFa(1), giorniFa(90)], ORA);
  assert.equal(f.giorni, 1);
  assert.equal(f.stato, "mantenuta");
});

test("i confini delle due soglie, esatti", () => {
  assert.equal(freschezzaModelli([giorniFa(GIORNI_PROMESSA)], ORA).stato, "mantenuta");
  assert.equal(freschezzaModelli([giorniFa(GIORNI_PROMESSA + 1)], ORA).stato, "in-ritardo");
  assert.equal(freschezzaModelli([giorniFa(GIORNI_FERMA - 1)], ORA).stato, "in-ritardo");
  assert.equal(freschezzaModelli([giorniFa(GIORNI_FERMA)], ORA).stato, "ferma");
});

test("le mezze giornate non fanno invecchiare un modello", () => {
  // Nato dodici ore fa: è «di oggi», non «di ieri». Arrotondare per eccesso
  // farebbe scattare l'allarme mezza giornata prima del dovuto, e un allarme
  // che grida presto è un allarme che si smette di guardare.
  const f = freschezzaModelli([new Date(ORA - 12 * 3_600_000).toISOString()], ORA);
  assert.equal(f.giorni, 0);
});

test("senza date si dice «non lo sappiamo», non «è ferma»", () => {
  // ⚠️ È la stessa regola del piano risolto quando il database non risponde:
  // dichiarare un guasto che non si è misurato è inventare una notizia.
  const f = freschezzaModelli([null, undefined, ""], ORA);
  assert.equal(f.stato, "sconosciuta");
  assert.equal(f.giorni, null);
  assert.equal(f.conData, 0);
  assert.equal(f.totale, 3);
});

test("le date rotte si scartano invece di mandare tutto in «sconosciuta»", () => {
  const f = freschezzaModelli(["non-una-data", giorniFa(1), "2026-13-45"], ORA);
  assert.equal(f.stato, "mantenuta");
  assert.equal(f.conData, 1, "una sola data valida su tre");
  assert.equal(f.totale, 3);
});

test("la frase per il pannello dice il fatto, e cambia col caso", () => {
  assert.match(spiegaFreschezza(freschezzaModelli([giorniFa(0)], ORA)), /oggi/);
  assert.match(spiegaFreschezza(freschezzaModelli([giorniFa(1)], ORA)), /ieri/);
  assert.match(spiegaFreschezza(freschezzaModelli([giorniFa(5)], ORA)), /indietro/);
  assert.match(spiegaFreschezza(freschezzaModelli([giorniFa(30)], ORA)), /FERMA/);
  assert.match(spiegaFreschezza(freschezzaModelli([], ORA)), /non si può dire/);
});

test("la promessa è ancora scritta: se sparisse, questa misura non servirebbe", () => {
  // ⚠️ Il legame nell'altra direzione. Se un giorno qualcuno togliesse la
  // frase, questo modulo resterebbe a misurare una promessa che nessuno fa
  // più — e nessuno se ne accorgerebbe. Marco ha deciso che la frase RESTA:
  // finché è così, questa riga lo tiene scritto.
  // ⚠️ NON è sulla home, ed è questa prova ad averlo scoperto: la prima
  // stesura cercava in `_landing.html` ed è diventata rossa. La frase vive su
  // `/immaginia-vs-canva`, la pagina che confronta noi e Canva — cioè il posto
  // dove una riga gonfiata costa di più, perché quella pagina funziona proprio
  // perché ammette dove perdiamo.
  const confronto = readFileSync(
    new URL("../src/app/(marketing)/immaginia-vs-canva/page.tsx", import.meta.url),
    "utf8",
  );
  assert.ok(
    /ne nascono ogni giorno/i.test(confronto),
    "la promessa non è più su /immaginia-vs-canva: o è stata tolta, o è cambiata — allora questa misura va rivista",
  );
});

test("la sitemap usa la data VERA dei modelli, non l'istante di adesso", () => {
  // ⚠️ Fino al 7/8 ogni riga della sitemap diceva `lastModified: now`: 77
  // indirizzi che dichiarano di cambiare OGNI GIORNO, comprese le pagine legali
  // ferme da settimane. Una data che vale sempre non porta informazione, e un
  // motore che se ne accorge smette di leggerla — quindi il giorno in cui un
  // modello cambia DAVVERO non si distingue da ieri.
  //
  // ⚠️ Questa prova legge il SORGENTE e non la sitemap servita, e il motivo è
  // onesto: sulla macchina dove è stata scritta il database non risponde, e la
  // sitemap locale contiene solo i dieci modelli di sistema — che una data
  // propria non ce l'hanno. Un controllo sull'uscita sarebbe passato senza
  // guardare niente. Qui si verifica che il codice prenda la data giusta; che
  // in produzione le date siano diverse fra loro si vede aprendo la sitemap.
  const sitemap = readFileSync(new URL("../src/app/sitemap.ts", import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, "");
  assert.ok(
    /lastModified:\s*t\.aggiornatoIl\s*\?/.test(sitemap),
    "le pagine dei modelli sono tornate a dichiarare `now`: la data non dice più niente",
  );

  // E il catalogo deve continuare a portarla fuori: senza, la riga sopra
  // compilerebbe e leggerebbe `undefined`, ricadendo su `now` in silenzio.
  const catalogo = readFileSync(
    new URL("../src/features/templates/catalog.ts", import.meta.url),
    "utf8",
  );
  assert.ok(/aggiornatoIl:/.test(catalogo), "il catalogo non espone più la data");
  assert.ok(
    /updatedAt: projects\.updatedAt/.test(catalogo),
    "la query non legge più la data dal database",
  );
});
