import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  RISERVA_CLASS_A,
  RISERVA_CLASS_B,
  TETTI,
  ambiguaDaSegnalare,
  chiaveAsset,
  chiaveCaricamento,
  chiaveFitBox,
  chiaveGenerata,
  chiaveMiniatura,
  controllaTetti,
  deltaDaPrenotare,
  esitoDalFallimento,
  periodoDi,
  tettoClassA,
  tettoClassB,
  verdettoRaccoglitore,
} from "../src/features/storage/prenotazione-logica";

// ─────────────────────────────────────────────────────────────────────────────
// IL TETTO DELLO STORAGE (8/8, ordine esecutivo di Marco)
//
// ⚠️ Perche' queste prove non toccano il database: su questo computer NON C'E'
// (`.env.local` non ha `DATABASE_URL`). Le tre decisioni che reggono la
// correttezza — quanto prenotare, che fare quando il PUT fallisce, che
// concludere quando il raccoglitore guarda R2 — vivono apposta in un modulo
// puro, e si provano tutte qui. Le prove che richiedono Postgres vero (corse
// simultanee sul lock di riga) sono elencate nella consegna come NON eseguibili
// da qui: dirlo e' meglio che fingere di averle fatte.
// ─────────────────────────────────────────────────────────────────────────────

import { BACINO_GRATUITO, capacitaTotale } from "@/features/storage/capacita";
import { SPAZIO_PRO } from "@/features/storage/quota";

const GB = 1024 * 1024 * 1024;
const vuoto = { byteConfermati: 0, bytePrenotati: 0 };
const base = {
  scrittureBloccate: false,
  globale: vuoto,
  utente: vuoto,
  quotaUtente: 500 * 1024 * 1024,
  // ⚠️ DAL 10/8 LA CAPACITÀ È UN PARAMETRO, non una costante: bacino gratuito
  // più lo spazio venduto a ogni abbonato attivo. Qui il caso «nessun
  // abbonato», cioè il solo bacino — che è anche il valore del vecchio tetto.
  capacitaTotale: capacitaTotale({ pro: 0, ultra: 0 }),
  pianoRichiedente: "gratis",
  delta: 1000,
  classAUsate: 0,
  chi: "utente" as const,
};

// ── LO STATO INIZIALE ──────────────────────────────────────────────────────

test("le scritture nascono BLOCCATE, e nessun conto le apre", () => {
  // ⚠️ E' l'invariante piu' importante di tutto il lavoro: il bucket contiene
  // gia' oggetti che non stanno in `user_file`, quindi un contatore a zero con
  // le scritture aperte direbbe «vuoto» di un bucket pieno.
  const e = controllaTetti({ ...base, scrittureBloccate: true });
  assert.equal(e.ok, false);
  assert.equal(e.ok === false && e.motivo, "bloccato");
});

test("la migrazione crea la riga con le scritture chiuse", () => {
  const mig = readFileSync(
    new URL("../src/lib/server/admin-migrations.ts", import.meta.url),
    "utf8",
  );
  assert.match(mig, /"scritture_bloccate" boolean NOT NULL DEFAULT true/);
  assert.match(mig, /ON CONFLICT \("id"\) DO NOTHING/,
    "rieseguire la migrazione non deve azzerare i contatori");
});

// ── I TETTI ────────────────────────────────────────────────────────────────

test("il tetto globale ferma anche chi ha quota personale libera", () => {
  const e = controllaTetti({
    ...base,
    globale: { byteConfermati: TETTI.BYTE_GLOBALE, bytePrenotati: 0 },
  });
  assert.equal(e.ok === false && e.motivo, "globale");
});

test("i byte PRENOTATI contano quanto quelli confermati", () => {
  // Senza questo, due richieste simultanee vedrebbero lo stesso spazio libero.
  const e = controllaTetti({
    ...base,
    globale: { byteConfermati: 0, bytePrenotati: TETTI.BYTE_GLOBALE },
  });
  assert.equal(e.ok === false && e.motivo, "globale");
});

test("la quota dell'utente ferma prima del tetto globale", () => {
  const e = controllaTetti({ ...base, utente: { byteConfermati: 500 * 1024 * 1024, bytePrenotati: 0 } });
  assert.equal(e.ok === false && e.motivo, "utente");
});

test("il tetto Class A esiste e vale per gli utenti, non per il sistema", () => {
  const pieno = { ...base, classAUsate: TETTI.CLASS_A_UTENTI };
  assert.equal(controllaTetti(pieno).ok, false);
  assert.equal(controllaTetti({ ...pieno, chi: "sistema" }).ok, true,
    "il raccoglitore deve poter lavorare quando gli utenti hanno finito");
});

test("la riserva operativa esiste davvero, su entrambe le classi", () => {
  // ⚠️ Se fosse zero, gli utenti potrebbero consumare tutto e poi impedire al
  // raccoglitore di risolvere le ambigue: uno stallo coi soldi gia' spesi.
  assert.ok(RISERVA_CLASS_A > 0, "Class A senza riserva");
  assert.ok(RISERVA_CLASS_B > 0, "Class B senza riserva");
  assert.ok(tettoClassA("sistema") > tettoClassA("utente"));
  assert.ok(tettoClassB("sistema") > tettoClassB("utente"));
});

test("i tetti applicativi stanno SOTTO le soglie ufficiali, non sopra", () => {
  // Ufficiali: 10 GB-mese, 1 M Class A, 10 M Class B.
  assert.ok(TETTI.BYTE_GLOBALE < 10 * 1000 * 1000 * 1000, "byte: nessun margine");
  assert.ok(TETTI.CLASS_A_TOTALE < 1_000_000, "Class A: nessun margine");
  assert.ok(TETTI.CLASS_B_TOTALE < 10_000_000, "Class B: nessun margine");
});

// ── QUANTO PRENOTARE ───────────────────────────────────────────────────────

test("con le chiavi immutabili il delta e' il peso intero", () => {
  // Non si sovrascrive mai: una chiave nuova sono byte nuovi. Il vecchio si
  // libera solo quando viene davvero cancellato.
  assert.equal(deltaDaPrenotare(1234), 1234);
  assert.equal(deltaDaPrenotare(0), 0);
  assert.equal(deltaDaPrenotare(-5), 0, "mai negativo");
});

// ── IL PUT CHE FALLISCE ────────────────────────────────────────────────────

test("richiesta gia' partita → AMBIGUO, i byte restano prenotati", () => {
  // ⚠️ E' il caso che ha rotto due disegni prima di questo: un timeout non
  // dimostra che il PUT sia fallito.
  assert.equal(esitoDalFallimento({ inviata: true, errore: new Error("ETIMEDOUT") }), "ambiguo");
  assert.equal(esitoDalFallimento({ inviata: true, errore: new Error("socket hang up") }), "ambiguo");
});

test("errore certamente PRIMA dell'invio → annullabile", () => {
  assert.equal(
    esitoDalFallimento({ inviata: false, errore: new Error("Missing credentials") }),
    "annullato",
  );
});

test("non inviata ma errore sconosciuto → AMBIGUO, non annullato", () => {
  // Nel dubbio si tiene occupato: liberare per errore e' il difetto peggiore.
  assert.equal(esitoDalFallimento({ inviata: false, errore: new Error("boh") }), "ambiguo");
});

// ── IL RACCOGLITORE ────────────────────────────────────────────────────────

test("trova il contenuto atteso → conferma", () => {
  const v = verdettoRaccoglitore({
    trovato: { peso: 100, sha256: "aaa" },
    pesoAtteso: 100, sha256Atteso: "aaa", r2Raggiungibile: true,
  });
  assert.equal(v.azione, "conferma");
});

test("NON trova niente → resta ambigua, MAI annullata", () => {
  // ⚠️ Il caso che Marco ha trovato: «non lo vedo» non significa «non
  // arrivera' piu'». Annullare qui libererebbe byte che un PUT in volo sta per
  // occupare, e l'oggetto resterebbe pagato e invisibile.
  const v = verdettoRaccoglitore({
    trovato: null, pesoAtteso: 100, sha256Atteso: "aaa", r2Raggiungibile: true,
  });
  assert.equal(v.azione, "lascia-ambigua");
});

test("R2 irraggiungibile → resta ambigua", () => {
  const v = verdettoRaccoglitore({
    trovato: null, pesoAtteso: 100, sha256Atteso: "aaa", r2Raggiungibile: false,
  });
  assert.equal(v.azione, "lascia-ambigua");
});

test("contenuto diverso → allarme, non decisione automatica", () => {
  const v = verdettoRaccoglitore({
    trovato: { peso: 999, sha256: "bbb" },
    pesoAtteso: 100, sha256Atteso: "aaa", r2Raggiungibile: true,
  });
  assert.equal(v.azione, "allarme");
});

test("nessun verdetto puo' produrre un annullamento", () => {
  // L'unica uscita verso «annullato» e' quella dello scrittore, e solo se la
  // richiesta non e' mai partita. Qui si prova che il raccoglitore non ce l'ha.
  const casi = [
    { trovato: null, r2Raggiungibile: true },
    { trovato: null, r2Raggiungibile: false },
    { trovato: { peso: 1, sha256: null }, r2Raggiungibile: true },
    { trovato: { peso: 1, sha256: "x" }, r2Raggiungibile: true },
  ];
  for (const c of casi) {
    const v = verdettoRaccoglitore({ ...c, pesoAtteso: 100, sha256Atteso: "aaa" });
    assert.notEqual(v.azione as string, "annulla");
  }
});

test("un'ambigua vecchia si SEGNALA, non si libera", () => {
  const ora = Date.UTC(2026, 7, 8, 12, 0, 0);
  assert.equal(ambiguaDaSegnalare(ora - 25 * 3600_000, ora), true);
  assert.equal(ambiguaDaSegnalare(ora - 1 * 3600_000, ora), false);
});

// ── LE CHIAVI ──────────────────────────────────────────────────────────────

test("le chiavi sono immutabili e portano il checksum o la prenotazione", () => {
  assert.equal(chiaveMiniatura("p1", "abc", "webp"), "thumbs/p1/abc.webp");
  assert.equal(chiaveAsset("p1", "abc", "png"), "assets/p1/abc.png");
  assert.equal(chiaveCaricamento("u1", "abc", "jpg"), "uploads/u1/abc.jpg");
  assert.equal(chiaveFitBox("u1", "r1"), "fit-box/u1/r1.png");
  assert.equal(chiaveGenerata("u1", "r1", "png"), "generate/u1/r1.png");
});

test("lo stesso contenuto produce la STESSA chiave: zero PUT al secondo giro", () => {
  assert.equal(chiaveMiniatura("p1", "abc", "webp"), chiaveMiniatura("p1", "abc", "webp"));
  assert.notEqual(chiaveMiniatura("p1", "abc", "webp"), chiaveMiniatura("p1", "abd", "webp"));
});

test("il caricamento tiene la deduplica DENTRO un utente", () => {
  // Senza il prefisso, due persone con la stessa foto si contenderebbero la
  // proprieta' della chiave — il conflitto che la conferma rifiuta.
  assert.notEqual(chiaveCaricamento("u1", "abc", "jpg"), chiaveCaricamento("u2", "abc", "jpg"));
});

// ── I PERCORSI NON SCRIVONO PIU' DA SOLI ───────────────────────────────────

test("nessuna delle cinque porte chiama piu' storage.put direttamente", () => {
  // ⚠️ E' l'invariante che tiene in piedi tutto il resto: se una porta
  // ricomincia a scrivere da sola, il tetto non la vede e il contatore mente.
  const porte = [
    "../src/app/api/upload/route.ts",
    "../src/app/api/[[...route]]/projects.ts",
    "../src/app/api/fit-box/route.ts",
    "../src/lib/server/immagini-generate.ts",
  ];
  for (const rel of porte) {
    const testo = readFileSync(new URL(rel, import.meta.url), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/^\s*\/\/.*$/gm, "");
    assert.ok(
      !/\bstorage\.put\(|getStorage\(\)\.put\(/.test(testo),
      `${rel} scrive ancora direttamente su R2`,
    );
    assert.match(testo, /scriviConTetto/, `${rel} non passa dal tetto`);
  }
});

test("spazioUsato e registraFile non ingoiano piu' gli errori", () => {
  const testo = readFileSync(new URL("../src/lib/server/spazio.ts", import.meta.url), "utf8");
  assert.ok(!/catch\s*\{\s*\n\s*return 0;/.test(testo), "spazioUsato torna ancora 0");
  const conf = testo.slice(testo.indexOf("export const registraFile"), testo.indexOf("export const dimenticaFile"));
  assert.ok(!/catch\s*\{\s*\}/.test(conf), "registraFile ingoia ancora");
});

test("la prova di scrittura pubblica e' protetta", () => {
  const testo = readFileSync(
    new URL("../src/app/api/storage-status/route.ts", import.meta.url), "utf8");
  assert.match(testo, /eAmministratore/);
  assert.match(testo, /status: 401/);
});

test("/api/files ha la cache CDN e mantiene CORS", () => {
  const testo = readFileSync(
    new URL("../src/lib/server/file-headers.ts", import.meta.url), "utf8");
  assert.match(testo, /"cdn-cache-control"/);
  assert.match(testo, /"access-control-allow-origin": "\*"/,
    "senza CORS il foglio si sporca e l'export muore");
});

test("il periodo si calcola in UTC, non nel fuso del server", () => {
  // ⚠️ Aggiornata il 9/8: il periodo NON e' piu' il mese di calendario. Il
  // pannello Cloudflare dichiara «July 16 – August 16», quindi il ciclo si
  // rinnova il 16 — vedi `tests/storage-riconciliazione.test.ts`. Quello che
  // questa prova difende resta l'altra cosa: che il confine si legga in UTC e
  // non nel fuso di chi esegue, altrimenti due istanze in continenti diversi
  // azzererebbero i contatori in momenti diversi.
  const seraTardi = periodoDi(new Date("2026-08-20T23:30:00Z"));
  const mattinaPresto = periodoDi(new Date("2026-08-20T00:30:00Z"));
  assert.equal(seraTardi, mattinaPresto, "lo stesso giorno UTC deve dare lo stesso periodo");
  assert.equal(seraTardi, "2026-08");
  // Un istante appena prima del confine, in UTC, appartiene ancora al ciclo
  // precedente: se venisse letto nel fuso locale cadrebbe dall'altra parte.
  assert.equal(periodoDi(new Date("2026-08-15T23:59:59Z")), "2026-07");
});

// ── LE TRANSAZIONI VERE (8/8 sera, richiesta di Marco) ─────────────────────

test("la prenotazione gira dentro una transazione, non a istruzioni sciolte", () => {
  const g = readFileSync(new URL("../src/lib/server/storage-guard.ts", import.meta.url), "utf8");
  assert.match(g, /tx\.transaction\(async \(t\)/, "prenota() non apre una transazione");
  assert.ok(
    !/compensaGlobale|compensaUtente/.test(g),
    "le compensazioni non servono piu': se la transazione fallisce, Postgres annulla tutto",
  );
});

test("l'ordine dei lock e' globale -> utente, in OGNI transazione", () => {
  // ⚠️ Due transazioni che prendessero gli stessi lock in ordine diverso si
  // aspetterebbero a vicenda per sempre. Qui si prova che in ogni blocco che
  // blocca entrambe le righe, il globale viene per primo.
  const g = readFileSync(new URL("../src/lib/server/storage-guard.ts", import.meta.url), "utf8");
  const blocchi = g.split("tx.transaction(");
  for (const b of blocchi.slice(1)) {
    const iGlob = b.indexOf("storage_budget");
    const iUt = b.indexOf("storage_utente");
    if (iGlob >= 0 && iUt >= 0) {
      assert.ok(iGlob < iUt, "il lock utente viene prima del globale: abbraccio mortale");
    }
  }
});

test("ogni lock e' un FOR UPDATE, non una lettura qualsiasi", () => {
  const g = readFileSync(new URL("../src/lib/server/storage-guard.ts", import.meta.url), "utf8");
  const forUpdate = (g.match(/FOR UPDATE/g) ?? []).length;
  assert.ok(forUpdate >= 5, `solo ${forUpdate} FOR UPDATE: qualche percorso non prende il lock`);
});

test("la connessione transazionale e' SEPARATA da quella del resto del prodotto", () => {
  // Sostituire `db` avrebbe fatto passare ogni query dell'applicazione da un
  // WebSocket con pool: una modifica al modo in cui il prodotto parla col
  // database, non una modifica allo storage.
  const tx = readFileSync(new URL("../src/db/drizzle-tx.ts", import.meta.url), "utf8");
  assert.match(tx, /drizzle-orm\/neon-serverless/);
  assert.match(tx, /new Pool\(/);
  const http = readFileSync(new URL("../src/db/drizzle.ts", import.meta.url), "utf8");
  assert.match(http, /drizzle-orm\/neon-http/, "la connessione storica e' cambiata");
});

test("il pool nasce pigro: aprirlo all'import romperebbe il build", () => {
  const tx = readFileSync(new URL("../src/db/drizzle-tx.ts", import.meta.url), "utf8");
  const primaDiGetDbTx = tx.slice(0, tx.indexOf("export const getDbTx"));
  assert.ok(!/new Pool\(/.test(primaDiGetDbTx), "il pool si apre al caricamento del modulo");
});

test("una prenotazione senza riga di budget CHIUDE, non apre", () => {
  const g = readFileSync(new URL("../src/lib/server/storage-guard.ts", import.meta.url), "utf8");
  assert.match(g, /if \(!g\) throw new StorageBloccato/,
    "senza la riga del tetto la scrittura passerebbe");
});

// ── LA CAPACITÀ CRESCE CON CHI PAGA (10/8) ─────────────────────────────────
// Il difetto: il limite era 8 GiB per TUTTO il prodotto mentre il Pro ne vende
// 25 a testa. Il primo cliente pagante veniva rifiutato al 32% della sua quota,
// e con il motivo sbagliato — il controllo globale veniva prima di quello
// personale, quindi «hai finito il TUO spazio» gli era irraggiungibile.

test("⚠️ prima si guarda la quota personale, poi quella complessiva", () => {
  // Chi ha finito la SUA quota deve sentirsi dire quello, non «lo spazio non è
  // disponibile» — che è una frase che parla di noi.
  const e = controllaTetti({
    ...base,
    utente: { byteConfermati: 500 * 1024 * 1024, bytePrenotati: 0 },
    globale: { byteConfermati: BACINO_GRATUITO, bytePrenotati: 0 },
  });
  assert.equal(e.ok, false);
  assert.equal(e.ok === false && e.motivo, "utente", "il motivo giusto è quello personale");
});

test("⚠️ un Pro dentro la sua quota NON lo ferma il bacino gratuito", () => {
  // La decisione di Marco del 10/8, in una riga di prova. Il bacino è pieno —
  // l'hanno riempito gli utenti gratuiti — e il Pro ha ancora spazio suo.
  const e = controllaTetti({
    ...base,
    pianoRichiedente: "pro",
    quotaUtente: SPAZIO_PRO,
    utente: { byteConfermati: 1024, bytePrenotati: 0 },
    globale: { byteConfermati: BACINO_GRATUITO, bytePrenotati: 0 },
    capacitaTotale: capacitaTotale({ pro: 1, ultra: 0 }),
  });
  assert.equal(e.ok, true, "un Pro con spazio suo è stato fermato dal bacino altrui");
});

test("ma un Pro che ha finito la SUA quota si ferma lo stesso", () => {
  // Controllo positivo dell'esenzione: se esentasse sempre, questa passerebbe.
  const e = controllaTetti({
    ...base,
    pianoRichiedente: "pro",
    quotaUtente: SPAZIO_PRO,
    utente: { byteConfermati: SPAZIO_PRO, bytePrenotati: 0 },
    capacitaTotale: capacitaTotale({ pro: 1, ultra: 0 }),
  });
  assert.equal(e.ok, false);
  assert.equal(e.ok === false && e.motivo, "utente");
});

test("chi NON paga si ferma quando il bacino è pieno", () => {
  // L'altra metà: il bacino gratuito è un bacino, e deve poter finire.
  const e = controllaTetti({
    ...base,
    globale: { byteConfermati: BACINO_GRATUITO, bytePrenotati: 0 },
  });
  assert.equal(e.ok, false);
  assert.equal(e.ok === false && e.motivo, "globale");
});

test("⚠️ il freno d'emergenza vince su tutto, anche su chi paga", () => {
  // È l'altra decisione di Marco: il freno resta separato dalle quote
  // contrattuali, e non lo disattiva l'aver comprato qualcosa.
  const e = controllaTetti({
    ...base,
    scrittureBloccate: true,
    pianoRichiedente: "ultra",
    quotaUtente: 100 * GB,
    capacitaTotale: capacitaTotale({ pro: 0, ultra: 1 }),
  });
  assert.equal(e.ok, false);
  assert.equal(e.ok === false && e.motivo, "bloccato");
});
