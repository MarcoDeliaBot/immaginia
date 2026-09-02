import assert from "node:assert/strict";
import test from "node:test";

import {
  analizzaLog,
  classificaCorsa,
  redigiTesto,
  ruota,
} from "./local-linux/publish-run-report.mjs";

// ── LE PROVE DEL GENERATORE DI REPORT (voce 182) ─────────────────────────────
// Questo file produce il registro che dice se una pubblicazione è fallita per
// difetti o per la macchina, e conserva i log ripuliti dalle credenziali. Le
// sue funzioni sono pure proprio per poterle provare qui, senza pubblicare
// niente e senza toccare la macchina.

const PAT = `img_pat_${"A".repeat(43)}`;
const OAT = `img_oat_${"B".repeat(43)}`;

test("la redazione copre PAT, token di trasporto, connessioni e valori esatti", () => {
  const grezzo = [
    `token personale: ${PAT}`,
    `accesso oauth: ${OAT}`,
    "Authorization: Bearer abcdefghijklmnopqrstuvwxyz123456",
    "DATABASE_URL=postgres://utente:password@db.example.com/neondb",
    "curl -H 'x-vercel-token: vercel_ABCDEFGHIJKLMNOPQRS12'",
    "github: ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZ012345",
  ].join("\n");
  const { testo, redazioni } = redigiTesto(grezzo, ["valore-esatto-di-prova-123456"]);
  assert.equal(testo.includes(PAT), false, "il PAT non deve sopravvivere");
  assert.equal(testo.includes(OAT), false, "l'access token non deve sopravvivere");
  assert.equal(testo.includes("Bearer abcdefghij"), false, "il Bearer non deve sopravvivere");
  assert.equal(testo.includes("postgres://utente:password"), false, "la connessione non deve sopravvivere");
  assert.equal(testo.includes("ghp_ABCDEF"), false, "il token GitHub non deve sopravvivere");
  assert.match(testo, /\[NASCOSTO\]/);
  assert.match(testo, /postgres:\/\/\[CONNESSIONE_NASCOSTA\]/);
  assert.ok(redazioni >= 5, `redazioni contate: ${redazioni}`);
});

test("la redazione rispetta i valori esatti ma ignora le stringhe corte", () => {
  const { testo } = redigiTesto("parola parola parola", ["parola"]);
  // 7 caratteri: sotto la soglia, non è un segreto e non si tocca
  assert.equal(testo, "parola parola parola");
  const { testo: sostituito } = redigiTesto("chiave-ventotto-caratteri-xx", ["chiave-ventotto-caratteri-xx"]);
  assert.equal(sostituito, "[NASCOSTO]");
});

const LOG_DI_PROVA = `
LOG_CONSERVATO=/stato/runs/prova.log
PROGRESSO inizio 1/3 2026-08-18T19:00:00+02:00
PROGRESSO fine 1/3 2026-08-18T19:05:00+02:00 esito=0
PROGRESSO inizio 2/3 2026-08-18T19:05:01+02:00

──────── test:core (1/2) ────────
ok
TEMPO_SUITE test:core 1200ms

──────── test:e2e:smoke (2/2) ────────
  FAIL addImage su un indirizzo irraggiungibile torna false
✗ e2e/smoke-elaborazione.mjs (riprovo dopo)
TEMPO_SUITE test:e2e:smoke 800ms

════════ STAGING ════════
✓ test:core
✗ test:e2e:smoke

✗ FALLITI:
   · e2e/smoke-elaborazione.mjs
`;

test("il log diventa passi, suite e prove fallite col nome del file", () => {
  const analisi = analizzaLog(LOG_DI_PROVA);
  assert.equal(analisi.passi.length, 2);
  assert.equal(analisi.passi[0].passo, "controlli");
  assert.equal(analisi.passi[0].esito, "ok");
  assert.equal(analisi.passi[0].durataMs, 300_000);
  assert.equal(analisi.passi[1].esito, "interrotto", "il passo senza fine è quello che ha ucciso la corsa");
  assert.deepEqual(
    analisi.suite.map((s) => `${s.nome}:${s.esito}`),
    ["test:core:verde", "test:e2e:smoke:rossa"],
  );
  assert.equal(analisi.suite[0].durataMs, 1200);
  const prova = analisi.proveFallite.find((p) => p.nome.includes("addImage"));
  assert.ok(prova, "la prova fallita con il suo messaggio deve esserci");
  assert.equal(prova.file, "e2e/smoke-elaborazione.mjs");
});

test("la classificazione distingue la macchina dalle prove rosse, con le prove in mano", () => {
  const analisi = analizzaLog(LOG_DI_PROVA);
  const rosse = classificaCorsa({ stato: 1, testo: LOG_DI_PROVA, macchinaInizio: null, analisi });
  assert.equal(rosse.classifica, "prove-rosse");
  assert.match(rosse.motivi[0], /suite rosse/);

  const uccisa = classificaCorsa({ stato: 139, testo: "ubuntu@box: Segmentation fault (core dumped)", macchinaInizio: null, analisi: analizzaLog("") });
  assert.equal(uccisa.classifica, "macchina");
  assert.match(uccisa.motivi.join(" "), /segnale 11/);

  const affamata = classificaCorsa({
    stato: 1,
    testo: "✗ staging: 1 suite fallite",
    macchinaInizio: { memoriaLiberaMb: 800, porta3100Occupata: true },
    analisi: analizzaLog(""),
  });
  assert.equal(affamata.classifica, "macchina");
  assert.match(affamata.motivi.join(" "), /porta 3100/);
  assert.match(affamata.motivi.join(" "), /800 MB/);

  const riuscita = classificaCorsa({ stato: 0, testo: "PUSH_OK=abc", macchinaInizio: null, analisi: analizzaLog("") });
  assert.equal(riuscita.classifica, "ok");

  const muta = classificaCorsa({ stato: 1, testo: "niente di riconoscibile", macchinaInizio: null, analisi: analizzaLog("") });
  assert.equal(muta.classifica, "ignoto");
});

test("la rotazione tiene le ultime 20 corse e niente più vecchio di 30 giorni", async (t) => {
  const { mkdtemp, writeFile, utimes } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const dir = await mkdtemp(path.join(tmpdir(), "voce182-rotazione-"));
  t.after(async () => {
    const { rm } = await import("node:fs/promises");
    await rm(dir, { recursive: true, force: true });
  });
  const ora = Date.now();
  for (let i = 0; i < 22; i += 1) {
    const file = path.join(dir, `2026010${String(i % 10)}T000000+0200-c0ffee0${i}-daily.log`);
    await writeFile(file, "vecchio\n", "utf8");
    await utimes(file, new Date(ora - (40 - i) * 3_600_000), new Date(ora - (40 - i) * 3_600_000));
  }
  await ruota(dir, ora);
  const { readdir } = await import("node:fs/promises");
  const rimasti = (await readdir(dir)).filter((f) => f.endsWith(".log"));
  assert.equal(rimasti.length, 20, `rimasti ${rimasti.length}, dovevano essere 20`);
});

// ── I ROSSI VOLUTI DI UN CONTROLLO POSITIVO (2/9) ────────────────────────────
// La corsa del 2/9 ha messo davanti a Marco undici prove fallite, e DUE erano
// il contrario di un guasto: le due righe che `e2e/test-banco-tempi.ts` stampa
// apposta per dimostrare di saper diventare rosso. Erano anche attribuite al
// file sbagliato, perche' il lettore le legava al marcatore `✗` piu' vicino.
// La forma qui sotto e' copiata dal log vero (/home/immaginia/publish-emergency7.log,
// righe 80103-80108), non inventata.
const LOG_CONTROLLO_POSITIVO = [
  "──── test:unit ────",
  "▸ risponde in 45 s — si accoda e si ritira, senza toccare il muro?",
  "  OK   l'immagine arriva",
  "▸ CONTROLLO POSITIVO · 70 s dove il codice ne regge 42 — il banco sa dire di no?",
  "  FAIL l'immagine arriva",
  "  FAIL la seconda chiamata dura 42,2 s, sotto la scadenza di 42,0 s",
  "  · 433 ms di macchina",
  "  ✓ lo strumento sa dire di no: 2 righe rosse, come dovevano essere.",
  "",
  "✓ banco-tempi: 5/5 casi, 2.21 s",
  "✗ e2e/test-analisi-link-270.mjs fallito dopo 2 tentativi",
].join("\n");

test("i rossi VOLUTI di un controllo positivo non diventano prove fallite", () => {
  const { proveFallite, rossiVoluti } = analizzaLog(LOG_CONTROLLO_POSITIVO);
  assert.equal(
    proveFallite.filter((p) => p.nome.includes("l'immagine arriva")).length,
    0,
    "il rosso voluto del controllo positivo e' finito fra i guasti",
  );
  assert.equal(
    proveFallite.filter((p) => p.nome.includes("la seconda chiamata dura")).length,
    0,
    "il secondo rosso voluto e' finito fra i guasti",
  );
  assert.equal(rossiVoluti, 2, `i rossi voluti vanno CONTATI, non nascosti (${rossiVoluti})`);
  assert.equal(
    proveFallite.some((p) => p.file === "e2e/test-analisi-link-270.mjs" && p.nome),
    false,
    "un rosso voluto e' stato attribuito al file del marcatore piu' vicino",
  );
});

// ⚠️ CONTROLLO POSITIVO DELLA CURA: la sonda deve continuare a vedere un FAIL
// VERO. Senza questa prova, «zero prove fallite» sarebbe verde anche se avessi
// spento la raccolta del tutto — che e' esattamente il modo in cui una cura
// contro i falsi rossi diventa una cura contro i rossi.
test("un FAIL fuori dal controllo positivo resta una prova fallita", () => {
  const log = [
    "──── test:e2e:contrasto-interno ────",
    "▸ CONTROLLO POSITIVO · il banco sa dire di no?",
    "  FAIL rosso voluto, non conta",
    "  ✓ lo strumento sa dire di no: 1 righe rosse, come dovevano essere.",
    "FAIL · /dev/spazio-preview [desktop · notte]: il tema notte non è sulla pagina",
    "✗ e2e/test-contrasto-interno.mjs fallito dopo 2 tentativi",
  ].join("\n");
  const { proveFallite, rossiVoluti } = analizzaLog(log);
  assert.equal(rossiVoluti, 1, "il rosso voluto non e' stato contato");
  assert.equal(proveFallite.length, 1, `il FAIL vero doveva restare uno solo (${proveFallite.length})`);
  assert.match(proveFallite[0].nome, /spazio-preview/);
  assert.equal(proveFallite[0].file, "e2e/test-contrasto-interno.mjs", "il FAIL vero ha perso il suo file");
});
