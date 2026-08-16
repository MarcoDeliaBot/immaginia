// ─────────────────────────────────────────────────────────────────────────────
// PROVA DEL SEMAFORO DELLA PUBBLICAZIONE (16/8)
//
// Marco ha chiesto una cosa sola: «quando si pubblica, le altre attivita' vanno
// in pausa; dopo la pubblicazione si riprende». Qui si prova che succede
// davvero, sui punti d'ingresso VERI — `e2e/run.mjs` e `scripts/staging.mjs` —
// e non su una copia del meccanismo scritta apposta per la prova. Se qualcuno
// togliesse la chiamata da quei due file, queste prove diventerebbero rosse.
//
// I tre comportamenti chiesti:
//   · BLOCCA           — con il semaforo acceso, un lavoro pesante aspetta;
//   · SI SPEGNE        — dopo la pubblicazione il lavoro riparte da solo
//                        (lo spegnimento dello script di pubblicazione ha la sua
//                        prova in `scripts/test-local-publish.mjs`);
//   · SCADUTO NON BLOCCA — un semaforo vecchio o orfano non ferma nessuno.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const radice = fileURLToPath(new URL("..", import.meta.url));
const semaforoScript = path.join(radice, "scripts", "semaforo-pubblicazione.mjs");

const attendi = (ms) => new Promise((risolvi) => { setTimeout(risolvi, ms); });

/** Un processo vero, vivo, che fa da "pubblicazione in corso". */
const processoFinto = () => {
  const figlio = spawn(process.execPath, ["-e", "setTimeout(() => {}, 600000)"], {
    stdio: "ignore",
  });
  return figlio;
};

const scriviSemaforo = (cartella, { pid, minutiAllaScadenza = 60, commit = "abc1234def56" }) => {
  mkdirSync(cartella, { recursive: true });
  writeFileSync(
    path.join(cartella, "pubblicazione-in-corso"),
    `${JSON.stringify({
      pid,
      commit,
      modo: "emergency",
      inizio: new Date(Date.now() - 60_000).toISOString(),
      scadenza: new Date(Date.now() + minutiAllaScadenza * 60_000).toISOString(),
    })}\n`,
  );
};

const ambiente = (cartella, extra = {}) => ({
  ...process.env,
  IMMAGINIA_STATE_DIR: cartella,
  IMMAGINIA_ATTESA_INTERVALLO_MS: "200",
  // I punti d'ingresso non devono confondere il lavoro pesante di questa prova
  // con quello di un altro agente: l'attesa dei lavori altrui ha una prova sua.
  IMMAGINIA_ATTESA_LAVORI_MS: "0",
  ...extra,
});

/** Avvia un comando e raccoglie tutto quello che scrive, senza aspettarlo. */
const avvia = (comando, argomenti, opzioni) => {
  const figlio = spawn(comando, argomenti, { ...opzioni, stdio: ["ignore", "pipe", "pipe"] });
  figlio.uccidiAlbero = () => {
    // `detached: true` mette il figlio in un gruppo suo: cosi' si spengono anche
    // i NIPOTI. Serve davvero — se la prova fallisse, lo staging avrebbe appena
    // avviato una build vera, e ammazzare solo lui la lascerebbe in giro.
    try {
      if (opzioni?.detached && figlio.pid) process.kill(-figlio.pid, "SIGKILL");
      else figlio.kill("SIGKILL");
    } catch {
      /* gia' morto */
    }
  };
  const uscita = { testo: "", codice: null };
  figlio.stdout.on("data", (pezzo) => { uscita.testo += pezzo; });
  figlio.stderr.on("data", (pezzo) => { uscita.testo += pezzo; });
  const finito = new Promise((risolvi) => {
    figlio.on("close", (codice) => { uscita.codice = codice; risolvi(uscita); });
  });
  return { figlio, uscita, finito };
};

const aspettaTesto = async (uscita, frammento, limiteMs = 15_000) => {
  const scadenza = Date.now() + limiteMs;
  while (Date.now() < scadenza) {
    if (uscita.testo.includes(frammento)) return true;
    await attendi(100);
  }
  return false;
};

// ── 1) BLOCCA e poi RIPARTE, sul runner vero delle suite del browser ─────────
test("e2e/run.mjs aspetta la pubblicazione e riparte da solo quando finisce", async (t) => {
  const cartella = await mkdtemp(path.join(tmpdir(), "semaforo-blocca-"));
  const finta = path.join(cartella, "finta.mjs");
  writeFileSync(finta, 'process.stdout.write("PROVA_FINTA_ESEGUITA\\n");\n');
  const pubblicazione = processoFinto();
  t.after(() => { pubblicazione.kill("SIGKILL"); rmSync(cartella, { recursive: true, force: true }); });

  scriviSemaforo(cartella, { pid: pubblicazione.pid });

  const inizio = Date.now();
  const corsa = avvia(process.execPath, [path.join(radice, "e2e", "run.mjs"), finta], {
    cwd: radice,
    env: ambiente(cartella, { IMMAGINIA_ATTESA_LIMITE_MS: "30000" }),
  });

  assert.ok(
    await aspettaTesto(corsa.uscita, "PUBBLICAZIONE IN CORSO"),
    `il runner doveva dire che aspetta. Ha scritto:\n${corsa.uscita.testo}`,
  );
  // Mentre la pubblicazione è in corso il lavoro NON parte.
  await attendi(800);
  assert.doesNotMatch(corsa.uscita.testo, /PROVA_FINTA_ESEGUITA/, "il lavoro è partito durante la pubblicazione");

  // «dopo la pubblicazione si riprende»: si spegne il semaforo e basta.
  rmSync(path.join(cartella, "pubblicazione-in-corso"));
  const esito = await corsa.finito;

  assert.equal(esito.codice, 0, esito.testo);
  assert.match(esito.testo, /Pubblicazione finita/);
  assert.match(esito.testo, /PROVA_FINTA_ESEGUITA/);
  assert.ok(Date.now() - inizio >= 800, "non ha aspettato per niente");
});

// ── 2) CONTROPROVA: senza semaforo non aspetta e non dice niente ─────────────
test("senza pubblicazione in corso e2e/run.mjs parte subito e non parla di attese", async (t) => {
  const cartella = await mkdtemp(path.join(tmpdir(), "semaforo-libero-"));
  const finta = path.join(cartella, "finta.mjs");
  writeFileSync(finta, 'process.stdout.write("PROVA_FINTA_ESEGUITA\\n");\n');
  t.after(() => rmSync(cartella, { recursive: true, force: true }));

  const esito = await avvia(process.execPath, [path.join(radice, "e2e", "run.mjs"), finta], {
    cwd: radice,
    env: ambiente(cartella),
  }).finito;

  assert.equal(esito.codice, 0, esito.testo);
  assert.match(esito.testo, /PROVA_FINTA_ESEGUITA/);
  assert.doesNotMatch(esito.testo, /PUBBLICAZIONE IN CORSO/);
});

// ── 3) BLOCCA anche lo staging, PRIMA di mettersi a costruire ────────────────
test("scripts/staging.mjs aspetta la pubblicazione prima di iniziare la build", async (t) => {
  const cartella = await mkdtemp(path.join(tmpdir(), "semaforo-staging-"));
  const pubblicazione = processoFinto();
  // Il semaforo va scritto PRIMA di avviare lo staging: al contrario ci sarebbe
  // una corsa, e a perderla si porta a casa una build vera da dieci minuti.
  scriviSemaforo(cartella, { pid: pubblicazione.pid });

  const corsa = avvia(process.execPath, [path.join(radice, "scripts", "staging.mjs")], {
    cwd: radice,
    detached: true,
    env: ambiente(cartella, { IMMAGINIA_ATTESA_LIMITE_MS: "120000", PORT: "3999" }),
  });
  t.after(() => {
    corsa.figlio.uccidiAlbero();
    pubblicazione.kill("SIGKILL");
    rmSync(cartella, { recursive: true, force: true });
  });

  const haDettoCheAspetta = await aspettaTesto(corsa.uscita, "PUBBLICAZIONE IN CORSO");
  // Se aspetta davvero, in un secondo non puo' essere partita nessuna build.
  if (haDettoCheAspetta) await attendi(1000);
  const detto = corsa.uscita.testo;
  corsa.figlio.uccidiAlbero();

  assert.ok(haDettoCheAspetta, `lo staging doveva dire che aspetta. Ha scritto:\n${detto}`);
  assert.doesNotMatch(detto, /build di produzione/, "lo staging ha iniziato a costruire mentre si pubblicava");
});

// ── 4) SCADUTO NON BLOCCA ────────────────────────────────────────────────────
test("un semaforo scaduto non ferma nessuno", async (t) => {
  const cartella = await mkdtemp(path.join(tmpdir(), "semaforo-scaduto-"));
  const pubblicazione = processoFinto();
  t.after(() => { pubblicazione.kill("SIGKILL"); rmSync(cartella, { recursive: true, force: true }); });

  // Processo VIVO, ma scadenza già passata: è il caso del semaforo dimenticato.
  scriviSemaforo(cartella, { pid: pubblicazione.pid, minutiAllaScadenza: -1 });

  const esito = spawnSync(process.execPath, [semaforoScript, "aspetta", "prova"], {
    encoding: "utf8",
    env: ambiente(cartella, { IMMAGINIA_ATTESA_LIMITE_MS: "60000" }),
    timeout: 20_000,
  });

  assert.equal(esito.status, 0, esito.stderr);
  assert.doesNotMatch(`${esito.stdout}${esito.stderr}`, /PUBBLICAZIONE IN CORSO/);
  assert.match(
    spawnSync(process.execPath, [semaforoScript, "stato"], { encoding: "utf8", env: ambiente(cartella) }).stdout,
    /Pubblicazione: NO[\s\S]*scaduto/,
  );
});

test("un semaforo il cui processo è morto non ferma nessuno", async (t) => {
  const cartella = await mkdtemp(path.join(tmpdir(), "semaforo-orfano-"));
  t.after(() => rmSync(cartella, { recursive: true, force: true }));

  // Un processo davvero finito: il suo numero non è più occupato.
  const morto = processoFinto();
  const pid = morto.pid;
  morto.kill("SIGKILL");
  await new Promise((risolvi) => morto.on("close", risolvi));

  scriviSemaforo(cartella, { pid });

  const esito = spawnSync(process.execPath, [semaforoScript, "aspetta", "prova"], {
    encoding: "utf8",
    env: ambiente(cartella, { IMMAGINIA_ATTESA_LIMITE_MS: "60000" }),
    timeout: 20_000,
  });

  assert.equal(esito.status, 0, esito.stderr);
  assert.doesNotMatch(`${esito.stdout}${esito.stderr}`, /PUBBLICAZIONE IN CORSO/);
});

// ── 5) LA PUBBLICAZIONE NON SI BLOCCA DA SOLA ────────────────────────────────
// Se `npm run check` o `npm run staging` girassero DENTRO la pubblicazione e
// aspettassero il suo semaforo, la pubblicazione non finirebbe mai.
test("chi gira dentro la pubblicazione non aspetta il proprio semaforo", async (t) => {
  const cartella = await mkdtemp(path.join(tmpdir(), "semaforo-mio-"));
  const pubblicazione = processoFinto();
  t.after(() => { pubblicazione.kill("SIGKILL"); rmSync(cartella, { recursive: true, force: true }); });

  scriviSemaforo(cartella, { pid: pubblicazione.pid });

  const esito = spawnSync(process.execPath, [semaforoScript, "aspetta", "npm run check"], {
    encoding: "utf8",
    env: ambiente(cartella, {
      IMMAGINIA_ATTESA_LIMITE_MS: "60000",
      IMMAGINIA_PUBBLICAZIONE_PID: String(pubblicazione.pid),
    }),
    timeout: 20_000,
  });

  assert.equal(esito.status, 0, esito.stderr);
  assert.doesNotMatch(`${esito.stdout}${esito.stderr}`, /PUBBLICAZIONE IN CORSO/);
});

// ── 6) IL COMANDO DI STATO, IN ITALIANO SEMPLICE ─────────────────────────────
test("il comando di stato dice se si pubblica, da quando, su quale commit e chi aspetta", async (t) => {
  const cartella = await mkdtemp(path.join(tmpdir(), "semaforo-stato-"));
  const pubblicazione = processoFinto();
  t.after(() => { pubblicazione.kill("SIGKILL"); rmSync(cartella, { recursive: true, force: true }); });

  const libero = spawnSync(process.execPath, [semaforoScript, "stato"], {
    encoding: "utf8",
    env: ambiente(cartella),
  });
  assert.match(libero.stdout, /Pubblicazione: NO/);
  assert.match(libero.stdout, /nessuna pubblicazione in corso/);

  scriviSemaforo(cartella, { pid: pubblicazione.pid, commit: "7e837a17d848" });

  // Qualcuno che aspetta davvero, cosi' lo stato ha di che parlare.
  const inAttesa = avvia(process.execPath, [semaforoScript, "aspetta", "npm run staging"], {
    cwd: radice,
    env: ambiente(cartella, { IMMAGINIA_ATTESA_LIMITE_MS: "60000" }),
  });
  t.after(async () => { inAttesa.figlio.kill("SIGKILL"); await inAttesa.finito; });
  assert.ok(await aspettaTesto(inAttesa.uscita, "PUBBLICAZIONE IN CORSO"));

  const occupato = spawnSync(process.execPath, [semaforoScript, "stato"], {
    encoding: "utf8",
    env: ambiente(cartella),
  });
  assert.match(occupato.stdout, /Pubblicazione: IN CORSO/);
  assert.match(occupato.stdout, /iniziata: \d{2}\/\d{2}\/\d{4}/);
  assert.match(occupato.stdout, /commit:\s+7e837a17d848/);
  assert.match(occupato.stdout, new RegExp(`processo: ${pubblicazione.pid}`));
  assert.match(occupato.stdout, /scade da sola: \d{2}\/\d{2}\/\d{4}/);
  assert.match(occupato.stdout, /In attesa che finisca: 1/);
  assert.match(occupato.stdout, /npm run staging/);
});

// ── 7) ACCENDI E SPEGNI DALLA RIGA DI COMANDO ────────────────────────────────
test("accendi scrive pid, commit e istante d'inizio; spegni tocca solo il proprio", async (t) => {
  const cartella = await mkdtemp(path.join(tmpdir(), "semaforo-cli-"));
  const altrui = processoFinto();
  t.after(() => { altrui.kill("SIGKILL"); rmSync(cartella, { recursive: true, force: true }); });
  const file = path.join(cartella, "pubblicazione-in-corso");

  const acceso = spawnSync(
    process.execPath,
    [semaforoScript, "accendi", "--pid", String(process.pid), "--commit", "0123456789ab", "--modo", "emergency"],
    { encoding: "utf8", env: ambiente(cartella) },
  );
  assert.equal(acceso.status, 0, acceso.stderr);
  assert.equal(existsSync(file), true);
  const dati = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(dati.pid, process.pid);
  assert.equal(dati.commit, "0123456789ab");
  assert.ok(Date.parse(dati.inizio) > 0, "manca l'istante d'inizio");
  assert.ok(Date.parse(dati.scadenza) > Date.parse(dati.inizio), "la scadenza deve stare dopo l'inizio");

  // Spegnere il semaforo di qualcun altro sarebbe peggio di lasciarlo acceso.
  const nonMio = spawnSync(process.execPath, [semaforoScript, "spegni", "--pid", String(altrui.pid)], {
    encoding: "utf8",
    env: ambiente(cartella),
  });
  assert.match(nonMio.stdout, /SEMAFORO_INVARIATO \(non-mio\)/);
  assert.equal(existsSync(file), true);

  const mio = spawnSync(process.execPath, [semaforoScript, "spegni", "--pid", String(process.pid)], {
    encoding: "utf8",
    env: ambiente(cartella),
  });
  assert.match(mio.stdout, /SEMAFORO_SPENTO/);
  assert.equal(existsSync(file), false);
});
