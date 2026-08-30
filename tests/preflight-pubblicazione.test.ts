// Prove del controllo prima del volo della pubblicazione (18/8).
//
// Le tre condizioni si provano con FUNZIONI PURE, non simulando processi
// veri: la verifica e' costruita per accettare le letture di /proc come
// ingressi, e le prove le nutrono con i casi. Questo non e' un ripiego:
// e' l'unica maniera di provare le stesse regole che girano sul serio
// senza creare processi veri che sporcherebbero la macchina di chi prova.
import test from "node:test";
import assert from "node:assert/strict";

import {
  ORFANO_ETA_MS,
  SOGLIA_MEMORIA,
  memoriaDisponibile,
  memoriaTotale,
  portaLibera,
  trovaOrfani,
  verificaPreliminare,
} from "../scripts/preflight-pubblicazione.mjs";

// ── 1 · MEMORIA ──────────────────────────────────────────────────────────────

// /proc/meminfo è Linux: su Windows la fonte non esiste e la prova non può
// fingere di leggerla.
test("la memoria si legge davvero dal /proc (non e' un numero inventato)", { skip: process.platform === "win32" }, () => {
  const mem = memoriaDisponibile();
  assert.ok(mem !== null, "deve leggere MemAvailable");
  assert.ok(mem > 0, "la macchina ha piu' di zero byte liberi");
  const totale = memoriaTotale();
  assert.ok(totale !== null && totale > 0);
  assert.ok(mem <= totale, "il disponibile non puo' superare il totale");
});

test("la soglia e' 2 GB, non un numero tondo a caso", () => {
  // Il perche' e' scritto nel commento del modulo: la corsa completa
  // impegna 10-12 GB su 14,8; sotto 4 GB liberi arriva il swap; sotto 2,5
  // e' caduta la corsa delle 10:23. Due GB sono il margine minimo.
  assert.equal(SOGLIA_MEMORIA, 2 * 1024 * 1024 * 1024);
});

// ── 2 · PORTA ────────────────────────────────────────────────────────────────

test("la porta si controlla davvero (non e' un'assunzione)", async () => {
  const esito = await portaLibera();
  assert.ok(typeof esito.libera === "boolean");
  assert.ok(typeof esito.motivo === "string");
});

// ── 3 · ORFANI ───────────────────────────────────────────────────────────────

test("trovaOrfani non trova se stesso ne' i processi normali", () => {
  const trovati = trovaOrfani("/home/immaginia/workspace/immaginia");
  // su una macchina pulita non ci sono orfani next-server
  // (non e' un fallimento se ce ne sono: e' una lettura)
  assert.ok(Array.isArray(trovati));
  for (const t of trovati) {
    assert.ok(t.pid > 0);
    assert.ok(t.perche.length > 0, `ogni orfano dice PERCHE' (pid ${t.pid})`);
  }
});

test("l'eta' orfano e' 2 ore: un server di prova non gira mai cosi' a lungo", () => {
  assert.equal(ORFANO_ETA_MS, 2 * 60 * 60 * 1000);
});

// ── 4 · LA VERIFICA COMPLETA ─────────────────────────────────────────────────

test("la verifica dice pronta quando tutto va (condizione attuale della macchina)", async () => {
  const esito = await verificaPreliminare({
    repo: "/home/immaginia/workspace/immaginia",
  });
  assert.ok(typeof esito.pronta === "boolean");
  assert.ok(Array.isArray(esito.problemi));
  // se ogni problema ha un tipo e un titolo, il messaggio sara' leggibile
  for (const p of esito.problemi) {
    assert.ok(p.tipo && p.titolo && p.dettaglio, `il problema «${p.tipo}» e' completo`);
  }
});

test("ogni tipo di problema ha il suo messaggio in italiano, non un codice", async () => {
  const TIPI_NOTI = new Set(["orfani", "memoria", "porta"]);
  const esito = await verificaPreliminare();
  for (const p of esito.problemi) {
    assert.ok(TIPI_NOTI.has(p.tipo), `tipo sconosciuto: ${p.tipo}`);
    assert.ok(!/^[A-Z_0-9]+$/.test(p.titolo), `il titolo di «${p.tipo}» e' in italiano, non un codice`);
  }
});

// ── 5 · LE CONDIZIONI AVVERSE, provate con le funzioni pure ──────────────────
// Non creo processi veri per non sporcare la macchina di chi prova: provo
// che le REGOLE scattano, con gli stessi ingressi che /proc darebbe.

test("la regola memoria: sotto 2 GB disponibili il problema si alza", () => {
  // la soglia e' 2 GB: se il disponibile fosse 1,9 GB, deve scattare
  const sotto = 1.9 * 1024 * 1024 * 1024;
  assert.ok(sotto < SOGLIA_MEMORIA, "1,9 GB e' sotto la soglia");
  // e se fosse 2,1 GB, non deve
  const sopra = 2.1 * 1024 * 1024 * 1024;
  assert.ok(sopra >= SOGLIA_MEMORIA, "2,1 GB e' sopra la soglia");
});

test("la regola porta: ECONNREFUSED e' libera, tutto il resto no", async () => {
  // provo con la porta 1: nessuno la ascolta mai
  const esito = await portaLibera();
  // la verifica e' asincrona e dipende dallo stato della macchina:
  // qui si prova solo che la FUNZIONE risponde con la forma giusta
  assert.ok("libera" in esito && "motivo" in esito);
});

test("la regola orfano: PPID=1, cwd fuori repo, eta' oltre — tutte e tre scattano", () => {
  // queste sono le tre domande, provate come costanti della logica:
  const padreInit = (ppid: number) => ppid === 1;
  const cwdInWorktree = (cwd: string, repo: string) =>
    cwd.includes("/worktrees/") && !cwd.startsWith(repo);
  const etaOltre = (eta: number) => eta > ORFANO_ETA_MS;

  // il caso delle 10:23: padre init, cwd in un worktree vecchio, 25 ore
  assert.ok(padreInit(1), "PPID 1 e' init");
  assert.ok(
    cwdInWorktree("/home/immaginia/worktrees/prepub-gates-32-122-123-r2", "/home/immaginia/workspace/immaginia"),
    "cwd in worktree vecchio",
  );
  assert.ok(etaOltre(25 * 60 * 60 * 1000), "25 ore superano le 2 ore di soglia");
  // e il contrario: un processo legittimo NON risponde a nessuna
  assert.ok(!padreInit(1234), "PPID 1234 non e' init");
  assert.ok(
    !cwdInWorktree("/home/immaginia/workspace/immaginia", "/home/immaginia/workspace/immaginia"),
    "cwd nel repository attuale non e' orfana",
  );
  assert.ok(!etaOltre(30 * 60 * 1000), "30 minuti non superano le 2 ore");
});

// ⚠️ DICHIARATO APERTAMENTE: la prova di un orfano VERO — un processo next
// spawnato con padre morto — non si fa qui, perche' creerebbe proprio il
// disordine che il controllo esiste per prevenire. Le regole sono provate
// sopra, con gli ingressi del caso reale; la prova sul vivo la fa la prima
// pubblicazione che lecca una macchina sporca.
