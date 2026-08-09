// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA D'INGRESSO NON PUO' PROMETTERE PIU' DELLA PAGINA DEI PREZZI
//
// Il pannello del valore di `/sign-in` mostra tre righe. Sono le stesse di
// `COSA_RESTA_GRATIS`, l'elenco gia' approvato — ma passano dal dizionario,
// perche' quella pagina e' tradotta in 32 lingue. Due posti, una verita' sola:
// senza questa rete, il giorno che un limite cambia la pagina dei prezzi si
// aggiorna e la pagina d'ingresso continua a promettere quello di ieri.
//
// ⚠️ Non e' un caso teorico: la voce 88 ha tolto da quell'elenco DUE righe
// false — «8 immagini al minuto» quando il codice ne dava 8 ogni quindici, e
// uno sfondo «quante volte vuoi» che dal giorno dopo consumava quota. Se
// fossero state copiate anche qui, sarebbero rimaste.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import { COSA_RESTA_GRATIS } from "../src/features/prezzi/prezzi";
import { enAuth } from "../src/lib/i18n/en-auth";
import { it } from "../src/lib/i18n/it";

// Le tre righe scelte, con l'indice da cui vengono. L'indice e' esplicito
// apposta: se qualcuno riordina l'elenco, questo test lo dice invece di
// lasciare che la pagina mostri un'altra promessa.
const RIGHE = [
  { chiave: "auth.valore.uno", indice: 0 },
  { chiave: "auth.valore.due", indice: 3 },
  { chiave: "auth.valore.tre", indice: 7 },
] as const;

test("le tre righe della pagina d'ingresso sono quelle approvate dei prezzi", () => {
  const dizionario = it as unknown as Record<string, string>;
  for (const { chiave, indice } of RIGHE) {
    const attesa = COSA_RESTA_GRATIS[indice];
    assert.ok(attesa, `COSA_RESTA_GRATIS non ha piu' l'indice ${indice}`);
    assert.equal(
      dizionario[chiave],
      attesa,
      `«${chiave}» dice «${dizionario[chiave]}» mentre i prezzi dicono «${attesa}»`,
    );
  }
});

test("il titolo del pannello esiste in tutte e quattro le chiavi, anche in inglese", () => {
  const extra = enAuth as unknown as Record<string, string>;
  for (const chiave of ["auth.valore.titolo", ...RIGHE.map((r) => r.chiave)]) {
    assert.ok(extra[chiave], `manca «${chiave}» nel dizionario dell'autenticazione`);
    assert.ok(
      extra[chiave].trim().length > 5,
      `«${chiave}» e' troppo corta per essere una frase vera`,
    );
  }
});
