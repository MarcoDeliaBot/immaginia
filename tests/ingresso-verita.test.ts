// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA D'INGRESSO NON PUO' PROMETTERE PIU' DELLA PAGINA DEI PREZZI
//
// Il pannello del valore di `/sign-in` mostra tre righe. Sono le stesse di
// `COSA_RESTA_GRATIS`, l'elenco gia' approvato — ma passano dal dizionario,
// perche' quella pagina e' tradotta in tutte le lingue. Due posti, una verita'
// sola: senza questa rete, il giorno che un limite cambia la pagina dei prezzi
// si aggiorna e la pagina d'ingresso continua a promettere quello di ieri.
//
// ⚠️ Non e' un caso teorico: la voce 88 ha tolto da quell'elenco DUE righe
// false — «8 immagini al minuto» quando il codice ne dava 8 ogni quindici, e
// uno sfondo «quante volte vuoi» che dal giorno dopo consumava quota. Se
// fossero state copiate anche qui, sarebbero rimaste.
//
// ── LA SECONDA META' DEL FILE: IL TITOLO E IL SOTTOTITOLO (voce 116, 13/8) ──
// Il titolo diceva «Tutto quello che Canva ti fa pagare, gratis». Marco ha
// approvato il 12/8 due frasi che non nominano nessun concorrente, e le prove
// qui sotto le tengono ferme: il testo esatto, l'assenza di Canva, la presenza
// in OGNI lingua e il fatto che il componente non abbia una parola scritta a
// mano. L'elenco delle lingue si DERIVA da `CODICI_LINGUA`: una lingua nuova
// entra da sola in questa prova, invece di restare fuori senza che si veda.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { COSA_RESTA_GRATIS } from "../src/features/prezzi/prezzi";
import { enAuth } from "../src/lib/i18n/en-auth";
import { it } from "../src/lib/i18n/it";
import { CODICI_LINGUA } from "../src/lib/i18n/lingue";

// Le tre righe scelte, con l'indice da cui vengono. L'indice e' esplicito
// apposta: se qualcuno riordina l'elenco, questo test lo dice invece di
// lasciare che la pagina mostri un'altra promessa.
const RIGHE = [
  { chiave: "auth.valore.uno", indice: 0 },
  { chiave: "auth.valore.due", indice: 3 },
  { chiave: "auth.valore.tre", indice: 7 },
] as const;

// ── LE DUE FRASI APPROVATE, LETTERALI ───────────────────────────────────────
// Copiate dalla decisione di Marco del 12/8 riportata in `ROADMAP.md`, voce
// 116. Sono scritte qui col carattere esatto — apostrofo tipografico compreso —
// perche' «esattamente» vuol dire esattamente.
const TITOLO_IT = "Il tuo studio creativo. Intelligente, collaborativo, davvero tuo.";
const SOTTOTITOLO_IT =
  "Crea, collabora e automatizza con un’AI che comprende davvero il tuo progetto.";

const PANNELLO = "src/features/auth/components/pannello-valore.tsx";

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

test("il titolo del pannello esiste in tutte e cinque le chiavi, anche in inglese", () => {
  const extra = enAuth as unknown as Record<string, string>;
  for (const chiave of [
    "auth.valore.titolo",
    "auth.valore.sottotitolo",
    ...RIGHE.map((r) => r.chiave),
  ]) {
    assert.ok(extra[chiave], `manca «${chiave}» nel dizionario dell'autenticazione`);
    assert.ok(
      extra[chiave].trim().length > 5,
      `«${chiave}» e' troppo corta per essere una frase vera`,
    );
  }
});

// ── VOCE 116 ────────────────────────────────────────────────────────────────

test("l'italiano di /sign-in e' esattamente il testo approvato il 12/8", () => {
  const dizionario = it as unknown as Record<string, string>;
  assert.equal(dizionario["auth.valore.titolo"], TITOLO_IT);
  assert.equal(dizionario["auth.valore.sottotitolo"], SOTTOTITOLO_IT);
});

test("il vecchio slogan e' sparito: nessuna lingua nomina Canva sul pannello", async () => {
  const nominano: string[] = [];
  for (const lang of CODICI_LINGUA) {
    const modulo = lang === "en" ? "en-auth" : lang;
    const dizionario = (await import(`../src/lib/i18n/${modulo}`)) as Record<
      string,
      Record<string, string>
    >;
    const voce = dizionario[lang === "en" ? "enAuth" : lang];
    assert.ok(voce, `«${modulo}» non esporta il dizionario atteso`);
    for (const chiave of ["auth.valore.titolo", "auth.valore.sottotitolo"]) {
      if (/canva/i.test(voce[chiave] ?? "")) nominano.push(`${lang} · ${chiave}`);
    }
  }
  assert.deepEqual(nominano, [], `il confronto con Canva e' rimasto in: ${nominano.join(", ")}`);
});

test("titolo e sottotitolo esistono, tradotti, in ogni lingua dichiarata", async () => {
  const mancanti: string[] = [];
  const inglesi: string[] = [];
  const inglese = enAuth as unknown as Record<string, string>;
  let contate = 0;
  for (const lang of CODICI_LINGUA) {
    const modulo = lang === "en" ? "en-auth" : lang;
    const dizionario = (await import(`../src/lib/i18n/${modulo}`)) as Record<
      string,
      Record<string, string>
    >;
    const voce = dizionario[lang === "en" ? "enAuth" : lang];
    contate++;
    for (const chiave of ["auth.valore.titolo", "auth.valore.sottotitolo"]) {
      const v = voce[chiave];
      if (!v || !v.trim()) {
        mancanti.push(`${lang} · ${chiave}`);
        continue;
      }
      // Una riga identica all'inglese non e' una traduzione: e' un ripiego che
      // sullo schermo sembra a posto. L'inglese e' l'unico che puo' esserlo.
      if (lang !== "en" && v === inglese[chiave]) inglesi.push(`${lang} · ${chiave}`);
    }
  }
  assert.deepEqual(mancanti, [], `chiavi mancanti o vuote: ${mancanti.join(", ")}`);
  assert.deepEqual(inglesi, [], `rimaste in inglese: ${inglesi.join(", ")}`);
  assert.equal(
    contate,
    CODICI_LINGUA.length,
    `provate ${contate} lingue su ${CODICI_LINGUA.length} dichiarate`,
  );
});

test("il pannello legge le due frasi dal dizionario e non le ha scritte dentro", () => {
  const sorgente = readFileSync(PANNELLO, "utf8");
  assert.match(sorgente, /t\("auth\.valore\.titolo"\)/);
  assert.match(sorgente, /t\("auth\.valore\.sottotitolo"\)/);
  // ⚠️ Il difetto che questa riga previene non e' teorico: incollare la frase
  // italiana nel JSX «funziona» — in italiano. Le altre 35 lingue vedrebbero
  // l'italiano, e nessun cancello se ne accorgerebbe.
  for (const frase of [TITOLO_IT, SOTTOTITOLO_IT]) {
    assert.ok(
      !sorgente.includes(frase),
      `«${frase}» e' scritta dentro ${PANNELLO} invece di passare dal dizionario`,
    );
  }
  assert.ok(!/Canva/i.test(sorgente.split("export const PannelloValore")[1] ?? ""));
});
