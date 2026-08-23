// ─────────────────────────────────────────────────────────────────────────────
// LE PROVE DEL PASSO CHE MISURA LA PUBBLICAZIONE (23/8)
//
// Vercel non si puo' chiamare da una prova, quindi qui si FINGE IL SITO: un
// server HTTP vero, sulla macchina, che risponde come `/api/health` e tiene il
// conto delle volte in cui il salvagente viene chiamato. Il salvagente stesso e'
// un percorso dello stesso server, scritto in un file `git config` temporaneo:
// nessun indirizzo vero entra qui dentro.
//
// ⚠️ La prova piu' importante e' l'ultima: `revision` porta 12 caratteri e
// `git rev-parse HEAD` ne da' 40. Un confronto fra stringhe intere direbbe
// «non e' arrivato» per sempre, anche a pubblicazione riuscita.
// ─────────────────────────────────────────────────────────────────────────────
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

const copione = new URL('./local-linux/verifica-deploy.mjs', import.meta.url).pathname;

const NOSTRO = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f80912';
const VECCHIO = '486a676ae64f3c2d1b0a99887766554433221100';

/**
 * Il sito finto. `revisione()` decide che cosa sta servendo in questo istante,
 * cosi' una prova puo' farlo cambiare idea a meta' corsa; `/salvagente` conta
 * le chiamate, perche' «una volta sola» e' un numero, non un'impressione.
 */
const sitoFinto = async ({ revisione, alSalvagente = () => {} }) => {
  const chiamateSalvagente = [];
  const server = createServer((richiesta, risposta) => {
    if (richiesta.url.startsWith('/salvagente')) {
      chiamateSalvagente.push(richiesta.method);
      alSalvagente();
      risposta.writeHead(201, { 'content-type': 'application/json' });
      risposta.end('{"job":{"state":"PENDING"}}');
      return;
    }
    const corrente = revisione();
    risposta.writeHead(200, { 'content-type': 'application/json' });
    risposta.end(
      JSON.stringify({
        service: 'immaginia',
        status: 'ok',
        // Il sito vero taglia a 12: `health.ts` fa `.slice(0, 12)`.
        revision: corrente === null ? null : corrente.slice(0, 12),
        ambiente: 'produzione',
      }),
    );
  });
  await new Promise((risolvi) => server.listen(0, '127.0.0.1', risolvi));
  const porta = server.address().port;
  return {
    salute: `http://127.0.0.1:${porta}/api/health`,
    salvagente: `http://127.0.0.1:${porta}/salvagente`,
    chiamateSalvagente,
    chiudi: () => new Promise((risolvi) => server.close(risolvi)),
  };
};

/** Una porta libera e poi chiusa: nessuno risponde, e nessuno rispondera'. */
const portaMorta = async () => {
  const server = createServer(() => {});
  await new Promise((risolvi) => server.listen(0, '127.0.0.1', risolvi));
  const porta = server.address().port;
  await new Promise((risolvi) => server.close(risolvi));
  return porta;
};

/** Scrive l'indirizzo del salvagente come lo scrive Marco: un file `git config`. */
const fileSalvagente = async (cartella, indirizzo) => {
  const file = path.join(cartella, '.immaginia-deploy-hook');
  const esito = spawnSync('git', ['config', '--file', file, 'vercel.hook', indirizzo], {
    encoding: 'utf8',
  });
  assert.equal(esito.status, 0, esito.stderr);
  return file;
};

/**
 * ⚠️ `spawnSync` QUI NON SI PUO' USARE, e la prima stesura l'ha usato: il sito
 * finto vive nel processo della prova, e una chiamata sincrona ne blocca il
 * ciclo degli eventi. Il copione sotto prova chiedeva a 127.0.0.1 e non
 * rispondeva NESSUNO — tutte e quattro le prove rosse dicevano «il sito non
 * risponde», che era vero e non c'entrava niente col codice in prova. Con
 * `spawn` asincrono il server resta vivo mentre il figlio lo interroga.
 */
const esegui = ({ salute, salvagenteFile, commit = NOSTRO, attesaMs = 400, intervalloMs = 50 }) =>
  new Promise((risolvi, rifiuta) => {
    const figlio = spawn(process.execPath, [copione, '--commit', commit], {
      env: {
        ...process.env,
        IMMAGINIA_DEPLOY_HEALTH_URL: salute,
        IMMAGINIA_DEPLOY_HOOK_FILE: salvagenteFile,
        IMMAGINIA_DEPLOY_ATTESA_MS: String(attesaMs),
        IMMAGINIA_DEPLOY_INTERVALLO_MS: String(intervalloMs),
      },
    });
    let stdout = '';
    let stderr = '';
    figlio.stdout.setEncoding('utf8');
    figlio.stderr.setEncoding('utf8');
    figlio.stdout.on('data', (pezzo) => {
      stdout += pezzo;
    });
    figlio.stderr.on('data', (pezzo) => {
      stderr += pezzo;
    });
    const ghigliottina = setTimeout(() => figlio.kill('SIGKILL'), 30_000);
    figlio.on('error', (errore) => {
      clearTimeout(ghigliottina);
      rifiuta(errore);
    });
    figlio.on('close', (status) => {
      clearTimeout(ghigliottina);
      risolvi({ status, stdout, stderr });
    });
  });

const cartella = async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), 'verifica-deploy-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
};

test('il sito risponde subito col nostro commit: verde, e il salvagente resta a riposo', async (t) => {
  const sito = await sitoFinto({ revisione: () => NOSTRO });
  t.after(() => sito.chiudi());
  const dir = await cartella(t);
  const file = await fileSalvagente(dir, sito.salvagente);

  const esito = await esegui({ salute: sito.salute, salvagenteFile: file });

  assert.equal(esito.status, 0, esito.stderr);
  assert.match(esito.stdout, /DEPLOY_VERIFICATO=a1b2c3d4e5f6/);
  assert.match(esito.stdout, /salvagente=non chiamato/);
  assert.equal(sito.chiamateSalvagente.length, 0, 'nessuna costruzione andava richiesta');
});

test('il sito serve il vecchio finche il salvagente non lo sveglia: verde, e chiamato UNA volta sola', async (t) => {
  let corrente = VECCHIO;
  const sito = await sitoFinto({
    revisione: () => corrente,
    // È il salvagente a far cambiare risposta al sito: cosi' la prova non
    // misura il passare del tempo, misura che la chiamata ha SERVITO.
    alSalvagente: () => {
      corrente = NOSTRO;
    },
  });
  t.after(() => sito.chiudi());
  const dir = await cartella(t);
  const file = await fileSalvagente(dir, sito.salvagente);

  const esito = await esegui({ salute: sito.salute, salvagenteFile: file });

  assert.equal(esito.status, 0, esito.stderr);
  assert.match(esito.stdout, /SALVAGENTE: costruzione richiesta a Vercel \(risposta 201\)/);
  assert.match(esito.stdout, /DEPLOY_VERIFICATO=a1b2c3d4e5f6/);
  assert.match(esito.stdout, /salvagente=chiamato/);
  assert.deepEqual(sito.chiamateSalvagente, ['POST'], 'una volta sola, e in POST');
});

test('il sito serve sempre il commit vecchio: rosso rumoroso, dopo aver provato il salvagente', async (t) => {
  const sito = await sitoFinto({ revisione: () => VECCHIO });
  t.after(() => sito.chiudi());
  const dir = await cartella(t);
  const file = await fileSalvagente(dir, sito.salvagente);

  const esito = await esegui({ salute: sito.salute, salvagenteFile: file });

  assert.equal(esito.status, 1, 'un push non pubblicato non puo uscire con zero');
  assert.match(esito.stderr, /PUBBLICAZIONE NON VERIFICATA — IL CODICE NON E' ONLINE/);
  assert.match(esito.stderr, /═{20}/, 'il fallimento deve essere un riquadro, non una riga persa');
  assert.match(esito.stderr, /DEPLOY_NON_VERIFICATO=a1b2c3d4e5f6/);
  assert.match(esito.stdout, /il sito serve ancora 486a676ae64f/);
  assert.equal(sito.chiamateSalvagente.length, 1, 'il salvagente si prova una volta, non a ogni giro');
  // L'indirizzo del salvagente non deve comparire da nessuna parte.
  assert.doesNotMatch(esito.stdout + esito.stderr, /\/salvagente/);
});

test('il sito non risponde affatto: rosso rumoroso, e la corsa finisce', async (t) => {
  const porta = await portaMorta();
  const dir = await cartella(t);
  const file = await fileSalvagente(dir, `http://127.0.0.1:${porta}/salvagente`);

  const partenza = Date.now();
  const esito = await esegui({ salute: `http://127.0.0.1:${porta}/api/health`, salvagenteFile: file });
  const durata = Date.now() - partenza;

  assert.equal(esito.status, 1);
  assert.match(esito.stderr, /PUBBLICAZIONE NON VERIFICATA/);
  assert.match(esito.stdout, /il sito non risponde/);
  assert.ok(durata < 20_000, `doveva arrendersi, ha impiegato ${durata}ms`);
});

test('il file del salvagente non esiste: la verifica funziona lo stesso, e lo dice', async (t) => {
  const sito = await sitoFinto({ revisione: () => VECCHIO });
  t.after(() => sito.chiudi());
  const dir = await cartella(t);

  const esito = await esegui({
    salute: sito.salute,
    salvagenteFile: path.join(dir, 'questo-file-non-esiste'),
  });

  assert.equal(esito.status, 1, 'senza salvagente il verdetto resta rosso, non diventa verde');
  assert.match(esito.stderr, /salvagente assente: nessun indirizzo di deploy leggibile/);
  assert.match(esito.stderr, /La verifica prosegue lo stesso/);
  assert.match(esito.stderr, /Salvagente: assente \(nessuna costruzione richiesta\)/);
  assert.equal(sito.chiamateSalvagente.length, 0);
});

// ── LA PROVA CHE ESISTE PER UN SOLO CARATTERE ────────────────────────────────
// `git rev-parse HEAD` da' 40 cifre, `revision` ne pubblica 12. Se qui si
// confrontassero le stringhe intere, TUTTE le prove qui sopra resterebbero
// verdi tranne questa, e in produzione il passo direbbe «non e' arrivato» per
// sempre — cioe' griderebbe sempre, cioe' non lo guarderebbe piu' nessuno.
test('lo SHA lungo 40 di git e la revisione corta 12 del sito sono lo stesso commit', async (t) => {
  const sito = await sitoFinto({ revisione: () => NOSTRO });
  t.after(() => sito.chiudi());
  const dir = await cartella(t);
  const file = await fileSalvagente(dir, sito.salvagente);

  assert.equal(NOSTRO.length, 40, 'git consegna 40 caratteri');
  assert.equal(NOSTRO.slice(0, 12).length, 12, 'il sito ne pubblica 12');

  const esito = await esegui({ salute: sito.salute, salvagenteFile: file, commit: NOSTRO });

  assert.equal(esito.status, 0, `il confronto fra 40 e 12 deve riuscire\n${esito.stdout}\n${esito.stderr}`);
  assert.match(esito.stdout, new RegExp(`PUBBLICATO=${NOSTRO.slice(0, 12)}`));
  assert.equal(sito.chiamateSalvagente.length, 0);
});

test('un commit illeggibile non fa partire nessuna attesa', async (t) => {
  const sito = await sitoFinto({ revisione: () => NOSTRO });
  t.after(() => sito.chiudi());
  const dir = await cartella(t);
  const file = await fileSalvagente(dir, sito.salvagente);

  const esito = await esegui({ salute: sito.salute, salvagenteFile: file, commit: 'non-uno-sha' });

  assert.equal(esito.status, 2);
  assert.match(esito.stderr, /VERIFICA IMPOSSIBILE/);
});
