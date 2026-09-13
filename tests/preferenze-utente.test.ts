import assert from "node:assert/strict";
import test from "node:test";

import {
  CHIAVI_PREFERENZA,
  MAX_VALORE,
  eChiavePreferenza,
} from "../src/lib/server/preferenze-utente";
import { ripuliscePreferenze } from "../src/features/editor/hooks/use-rail-prefs";
import { EDITOR_CONFIGURABLE_RAIL_PLUGINS } from "../src/features/editor/plugins/editor-plugin-manifest";

// ─────────────────────────────────────────────────────────────────────────────
// LE PREFERENZE CHE SEGUONO L'ACCOUNT (9/8)
//
// Due cose sole si possono provare senza un database, e sono le due che
// contano: **quali chiavi il browser puo' scrivere** e **che cosa si fa di un
// valore che arriva da un altro computer**. Il resto — che l'INSERT scriva — lo
// dice solo la produzione, e sta scritto nella consegna.
// ─────────────────────────────────────────────────────────────────────────────

test("l'elenco delle chiavi e' chiuso, e una chiave inventata non passa", () => {
  // ⚠️ Senza questo elenco la rotta e' un archivio chiave-valore che chiunque
  // abbia un account puo' riempire dal browser: nessun limite al numero di
  // righe, e il database di produzione si riempie di roba che non abbiamo
  // scritto noi.
  assert.ok(eChiavePreferenza("barra-editor"));
  assert.ok(eChiavePreferenza("tema"));
  for (const finta of ["", "altro", "barra-editor2", "BARRA-EDITOR", "../x", "__proto__"]) {
    assert.ok(!eChiavePreferenza(finta), `«${finta}» non doveva passare`);
  }
  assert.ok(!eChiavePreferenza(null));
  assert.ok(!eChiavePreferenza(42));
  // ⚠️ L'ELENCO PER INTERO, non la sua lunghezza. Contare diceva «sono
  // cambiate»; cosi' si legge QUALI, e aggiungerne una resta una decisione da
  // scrivere qui a mano invece di un numero da incrementare.
  // `tema` e' entrata con la voce 132 (15/8): la scelta Giorno/Notte/Sistema
  // deve seguire la persona da un computer all'altro, non restare chiusa nel
  // browser in cui e' stata fatta.
  // `elementi-vista` entra con la lettera 375 (13/9): la vista del pannello
  // Elementi (lista semplice | vista Canva) segue la persona, stessa ragione
  // della barra.
  assert.deepEqual([...CHIAVI_PREFERENZA], ["barra-editor", "contatti", "tema", "elementi-vista"]);
  assert.ok(eChiavePreferenza("contatti"));
  assert.ok(eChiavePreferenza("elementi-vista"));
  // ⚠️ Si confronta l'ELENCO, non la sua lunghezza. Un numero va ritoccato a
  // ogni chiave nuova e non dice quali siano: resterebbe verde anche il giorno
  // in cui una chiave sparisce e un'altra prende il suo posto — che e' il
  // giorno in cui una preferenza smette di salvarsi senza che nessuno lo veda.
  assert.deepEqual([...CHIAVI_PREFERENZA], ["barra-editor", "contatti", "tema", "elementi-vista"]);
});

test("il tetto sul valore c'e' ed e' abbondante per quello che serve davvero", () => {
  // Il valore vero e' un oggetto di booleani, uno per pulsante configurabile.
  // Se un giorno i pulsanti diventassero tanti da sfiorare il tetto, questa
  // prova lo direbbe prima che una preferenza smetta di salvarsi in silenzio.
  const vero = JSON.stringify(
    Object.fromEntries(EDITOR_CONFIGURABLE_RAIL_PLUGINS.map(({ rail }) => [rail.key, true])),
  );
  assert.ok(
    vero.length < MAX_VALORE / 2,
    `la preferenza vera occupa ${vero.length} caratteri su ${MAX_VALORE}: il tetto sta diventando stretto`,
  );
});

test("quello che arriva dall'account si ripulisce: puo' venire da un'altra versione", () => {
  // ⚠️ Il valore lo ha scritto un altro browser, che puo' avere una versione
  // diversa dell'applicazione — con una voce in piu' o in meno. Fidarsene vuol
  // dire far comparire nella barra una chiave che qui non esiste, o far sparire
  // un pulsante perche' il valore e' `"si"` invece di `true`.
  const chiaveVera = EDITOR_CONFIGURABLE_RAIL_PLUGINS[0].rail.key;
  const pulito = ripuliscePreferenze({
    [chiaveVera]: false,
    strumentoDelFuturo: true,
    qr: "si",
    frames: null,
  });
  assert.equal(pulito[chiaveVera], false);
  assert.ok(!("strumentoDelFuturo" in pulito));
  assert.ok(!("qr" in pulito), "una stringa non e' un booleano");
  assert.ok(!("frames" in pulito), "null non e' un booleano");
});

test("una risposta rotta non fa sparire la barra", () => {
  // Il caso peggiore non e' il valore sbagliato: e' l'oggetto vuoto o assente
  // che, applicato, spegnerebbe tutto. Deve tornare vuoto, cosi' chi chiama
  // lascia le preferenze locali dove sono.
  for (const rotta of [null, undefined, "", 0, [], "non-json"]) {
    assert.deepEqual(ripuliscePreferenze(rotta), {});
  }
});
