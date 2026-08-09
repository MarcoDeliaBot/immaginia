import assert from "node:assert/strict";
import test from "node:test";

import {
  COSA_C_E_NEL_PRO,
  COSA_C_E_NELL_ULTRA,
  COSA_RESTA_GRATIS,
} from "../src/features/prezzi/prezzi";
import { KIT_PER_PIANO, MAX_KIT } from "../src/features/brand/brand-kit";
import { QUOTE } from "../src/features/prezzi/listino";
import { quotaMensile } from "../src/features/ai/quota";
import { PIANI } from "../src/features/subscriptions/piani";
import { spazioDelPiano } from "../src/features/storage/quota";

// ─────────────────────────────────────────────────────────────────────────────
// IL LISTINO NON PUÒ TORNARE A VENDERE CIÒ CHE È GIÀ GRATIS (5/8).
//
// ── PERCHÉ ESISTE ──
// Marco ha chiesto «cosa promettiamo?». Cercando nel codice dove qualcosa è
// davvero riservato agli abbonati si è trovato **un punto solo** — i modelli
// `isPro` — e la scheda Pro ne elencava **sei**, di cui due false e tre già
// gratis. Nessun controllo se ne era accorto in tre giorni: il gate della
// roadmap verifica che una voce ESISTA, non che il suo testo sia vero.
//
// Questo file non può giudicare se una promessa sia vera — nessun controllo
// può. Fa la cosa che si può fare a macchina: impedisce alle **frasi già
// smascherate** di tornare, e tiene il listino agganciato ai numeri veri.
//
// ⚠️ NON È UN TEST DI STILE. Ogni riga qui sotto corrisponde a un difetto che
// è stato **vivo su www.immaginia.com**, non a un'ipotesi.
// ─────────────────────────────────────────────────────────────────────────────

const pro = COSA_C_E_NEL_PRO.join(" | ");
const gratis = COSA_RESTA_GRATIS.join(" | ");
// Le frasi dei tre piani insieme: serve alla rete sulle quote AI, che deve
// trovare il numero **dovunque** stia scritto, senza sapere in quale elenco.
const testoDiTuttiIPiani = [pro, gratis, COSA_C_E_NELL_ULTRA.join(" | ")].join(" | ");

test("il Pro non promette più di togliere vincoli che non esistono", () => {
  // Un tetto giornaliero sulle immagini non è mai stato costruito: l'unico
  // limite è 8 al minuto, e vale per chiunque.
  assert.doesNotMatch(pro, /limite giornaliero/i);
  // Nessun paywall sul menu Scarica, e l'unica filigrana nel codice è lo
  // strumento con cui l'utente ne mette una sua.
  assert.doesNotMatch(pro, /senza filigrana/i);
});

test("il Pro non vende ciò che la stessa pagina dichiara gratis", () => {
  // ⚠️ Il difetto peggiore dei tre, perché il listino si smentiva DA SOLO:
  // «Rimozione dello sfondo» stava nel Pro e, trenta righe più sotto,
  // «Rimuovere lo sfondo dalle foto, quante volte vuoi» stava fra le cose
  // gratis. Chi leggeva tutta la pagina vedeva le due frasi insieme.
  assert.doesNotMatch(pro, /rimozione dello sfondo/i);
  assert.match(gratis, /rimuovere lo sfondo/i);
});

test("il Pro nomina la cosa che è DAVVERO riservata agli abbonati", () => {
  // In tutto il codice c'è un solo controllo che riserva qualcosa: i modelli
  // `isPro` (`projects.ts`, 402). Se sparisce da qui, il listino torna a
  // tacere l'unica cosa vera che ha.
  assert.match(pro, /modelli riservati/i);
});

// ⚠️ QUESTO TEST È L'UNICO LEGAME FRA I DUE POSTI, ED È VOLUTO.
// `prezzi.ts` scrive i numeri **a mano** invece di importarli da
// `features/brand/brand-kit`: quell'import è stato misurato e costa **1.245
// byte** sul pacchetto iniziale dell'editor (424.745 su 423.500, build rossa),
// perché trascina il listino in un chunk condiviso che l'editor scarica pur non
// mostrando mai i prezzi.
//
// Un numero scritto in due posti diverge — sempre, e in silenzio. Qui non può:
// un test importa **entrambi** (cosa che il pacchetto non fa, perché i test non
// ci finiscono) e confronta. È la stessa forma del controllo di parità fra i due
// cataloghi di icone, nato per lo stesso motivo.
test("i Brand Kit del listino sono i numeri veri, non un desiderio", () => {
  assert.match(
    pro,
    new RegExp(`Fino a ${KIT_PER_PIANO.pro} Brand Kit`),
    `il listino non dice «Fino a ${KIT_PER_PIANO.pro} Brand Kit»: il numero scritto a mano in prezzi.ts è divergente da KIT_PER_PIANO`,
  );
  assert.match(
    COSA_C_E_NELL_ULTRA.join(" | "),
    new RegExp(`Fino a ${KIT_PER_PIANO.ultra} Brand Kit`),
    `l'Ultra non dice «Fino a ${KIT_PER_PIANO.ultra} Brand Kit»`,
  );
  assert.match(gratis, /Un Brand Kit/);
  assert.equal(KIT_PER_PIANO.gratis, 1);
  assert.equal(KIT_PER_PIANO.pro, 5);
  // ⚠️ L'Ultra è il tetto TECNICO, e il listino non lo chiama «illimitato»:
  // un tetto c'è, e scriverlo diversamente sarebbe la stessa classe di frase
  // che questo file esiste per impedire.
  assert.equal(KIT_PER_PIANO.ultra, MAX_KIT);
  assert.doesNotMatch(COSA_C_E_NELL_ULTRA.join(" | "), /illimitat/i);
});

test("⚠️ e le quote del listino canonico coincidono col codice che le applica", () => {
  // L'anello che mancava. Dall'8/8 la sorgente canonica delle quote e'
  // `listino.ts`, ma `KIT_PER_PIANO` vive in `features/brand` e `SPAZIO_*` in
  // `features/storage`: i numeri sono in tre posti, e nessuno dei due moduli
  // puo' importare il listino senza portarselo dentro un pacchetto del
  // browser (misurato: 1.245 byte). Un test invece puo' importarli tutti, e
  // questa e' la sola cosa che impedisce ai tre di divergere in silenzio —
  // che e' esattamente come e' nata la voce 84: «100 GB» sul listino e due
  // soli livelli nel codice, per giorni, senza che niente diventasse rosso.
  for (const piano of PIANI) {
    assert.equal(
      KIT_PER_PIANO[piano],
      QUOTE[piano].brandKit,
      `${piano}: il listino promette ${QUOTE[piano].brandKit} Brand Kit, il codice ne da' ${KIT_PER_PIANO[piano]}`,
    );
    assert.ok(
      spazioDelPiano(piano) >= QUOTE[piano].spazioMB * 1_000_000,
      `${piano}: il listino promette ${QUOTE[piano].spazioMB} MB, il codice ne da' ${Math.round(spazioDelPiano(piano) / 1_000_000)}`,
    );
    // ⚠️ E LA QUOTA AI, dall'8/8 (voce 88). Stessa rete degli altri due: il
    // numero e' scritto a mano dentro le frasi di `prezzi.ts` perche' li'
    // `QUOTE` e' ri-esportato e non importato, quindi solo un test puo'
    // guardare i due posti insieme. Senza questa riga, cambiare la quota nel
    // listino lascerebbe la pagina a dire il numero di prima — cioe' il modo
    // esatto in cui e' nata la voce 84.
    assert.equal(
      quotaMensile(piano),
      QUOTE[piano].aiMese,
      `${piano}: il listino promette ${QUOTE[piano].aiMese} operazioni AI, il codice ne da' ${quotaMensile(piano)}`,
    );
    assert.ok(
      testoDiTuttiIPiani.includes(String(QUOTE[piano].aiMese).replace(/\B(?=(\d{3})+(?!\d))/g, ".")),
      `${piano}: le ${QUOTE[piano].aiMese} operazioni AI non sono scritte da nessuna parte nelle frasi della pagina`,
    );
  }
});

test("ciò che è in lavorazione è dichiarato tale, non spacciato per presente", () => {
  // Bacheche condivise e Studio Video: Marco li ha dichiarati in lavorazione il
  // 5/8. Finché non ci sono, la riga deve dirlo — altrimenti una promessa
  // futura si legge come una funzione presente.
  for (const attesa of [/Bacheche condivise/i, /Studio Video/i]) {
    const riga = COSA_C_E_NEL_PRO.find((r) => attesa.test(r));
    assert.ok(riga, `manca la riga ${attesa}`);
    assert.match(riga, /in arrivo/i, `«${riga}» non dichiara di essere in lavorazione`);
  }
});

test("nessuna riga del Pro è vuota o duplicata", () => {
  const pulite = COSA_C_E_NEL_PRO.map((r) => r.trim());
  assert.ok(pulite.every((r) => r.length > 10), "una riga di listino troppo corta non dice niente");
  assert.equal(new Set(pulite).size, pulite.length, "righe duplicate nel Pro");
});
