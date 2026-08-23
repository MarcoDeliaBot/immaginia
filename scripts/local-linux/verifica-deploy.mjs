#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// «PUBBLICATO» TORNA A ESSERE UNA MISURA (23/8)
//
// ── IL FATTO ──
// Il 23 agosto alle 00:39 una spinta e' arrivata su GitHub — chiesto a GitHub,
// non dedotto: `git ls-remote` rispondeva col commit nuovo. Vercel non ha
// costruito niente: nessun deploy riuscito, nessuno fallito, nessuno in coda.
// Il sito ha continuato a servire il codice di quattordici ore prima, e nessuno
// se n'e' accorto. E' un avviso perso fra GitHub e Vercel: capita, e non lascia
// traccia da nessuna parte.
//
// ── PERCHE' IL DIFETTO E' NOSTRO ──
// `immaginia-publish` finiva a `git push` e dichiarava vittoria. Ma spingere non
// e' pubblicare: PUBBLICARE E' QUANDO IL SITO SERVE QUEL COMMIT. Fra le due cose
// c'e' un pezzo che non controlliamo, e quella notte ha perso un pacchetto.
// E' lo stesso principio di tutto il progetto: il numero lo deriva il cancello,
// non chi scrive. Qui il numero non lo derivava nessuno.
//
// ── DOVE SI LEGGE LA VERITA' ──
// Il sito lo diceva gia': `GET /api/health` torna `revision`, che nasce in
// `src/app/api/[[...route]]/health.ts` da `process.env.VERCEL_GIT_COMMIT_SHA`
// — la variabile che Vercel mette nell'ambiente di esecuzione del deployment
// che sta rispondendo. Non e' il commit locale, non e' il database: e' il
// commit della build che ha servito QUESTA richiesta. Per questo non si
// aggiunge un secondo punto: due punti che dicono la stessa cosa sono due
// punti che un giorno diranno cose diverse.
//
// ⚠️ IL DETTAGLIO CHE FAREBBE SBAGLIARE TUTTO. `health.ts` fa `.slice(0, 12)`:
// `revision` porta lo SHA CORTO a 12 caratteri (`486a676ae64f`), mentre
// `git rev-parse HEAD` ne da' 40. Un confronto fra stringhe intere sarebbe
// SEMPRE falso, e questo passo direbbe «non e' arrivato» per sempre, anche a
// pubblicazione perfettamente riuscita — un cancello che grida sempre e' un
// cancello che si impara a ignorare. Qui si confrontano le prime 12 cifre di
// entrambi, e c'e' una prova che vive apposta per questo caso
// (`scripts/test-verifica-deploy.mjs`).
//
// ── IL SALVAGENTE ──
// Se dopo l'attesa il sito serve ancora il codice vecchio, si chiama UNA volta
// l'indirizzo di deploy di Vercel, che fa partire una costruzione da `main`.
// L'indirizzo e' un segreto: si legge dal file al momento dell'uso, non entra
// mai nel codice, nel log o nel rapporto. Se il file manca, il passo funziona
// lo stesso e grida piu' forte: un salvagente assente non deve mai impedire
// una pubblicazione.
//
// ── IL FALLIMENTO E' RUMOROSO, PER COSTRUZIONE ──
// Il difetto di quella notte e' che il silenzio somigliava al successo. Qui
// l'uscita e' diversa da zero e il messaggio e' un riquadro: un'uscita `0` con
// scritto «attenzione» in mezzo al log sarebbe di nuovo silenzio.
// ─────────────────────────────────────────────────────────────────────────────
import { spawnSync } from "node:child_process";

/** Il sito vero. Si sovrascrive solo nelle prove, che fingono il sito. */
const URL_PREDEFINITA = "https://www.immaginia.com/api/health";

/**
 * Dove puo' stare l'indirizzo del salvagente, in ordine di preferenza.
 * ⚠️ Il publisher gira come utente `immaginia`, che NON puo' leggere dentro
 * `/home/marco` (permessi `600` di `marco`, verificato il 23/8). Il primo
 * percorso e' quindi quello che conta davvero sulla macchina; il secondo resta
 * per chi lancia questo copione dal proprio utente.
 */
const CANDIDATI_SALVAGENTE = [
  "/home/immaginia/.immaginia-deploy-hook",
  "/home/marco/.immaginia-deploy-hook",
];

const numeroDaAmbiente = (nome, predefinito) => {
  const grezzo = process.env[nome];
  if (grezzo === undefined || grezzo === "") return predefinito;
  const valore = Number(grezzo);
  return Number.isFinite(valore) && valore >= 0 ? valore : predefinito;
};

/** Quanto si aspetta PRIMA del salvagente, e poi di nuovo dopo. */
const ATTESA_MS = numeroDaAmbiente("IMMAGINIA_DEPLOY_ATTESA_MS", 6 * 60_000);
/** Ogni quanto si richiede al sito quale commit sta servendo. */
const INTERVALLO_MS = numeroDaAmbiente("IMMAGINIA_DEPLOY_INTERVALLO_MS", 15_000);

const attendi = (ms) => new Promise((risolvi) => setTimeout(risolvi, ms));
const secondi = (ms) => `${(ms / 1000).toFixed(0)}s`;

/**
 * Le prime 12 cifre di uno SHA, o `null` se non e' uno SHA.
 * Accetta sia i 40 caratteri di git sia i 12 di `revision`: e' esattamente il
 * punto in cui il confronto sbagliato entrerebbe in casa.
 */
export const impronta = (grezzo) => {
  const pulito = String(grezzo ?? "").trim().toLowerCase();
  return /^[0-9a-f]{12,40}$/.test(pulito) ? pulito.slice(0, 12) : null;
};

/**
 * L'indirizzo del salvagente, letto dal file nel momento in cui serve.
 * Torna sempre un motivo leggibile: «assente» e «vuoto» sono due diagnosi
 * diverse, e chi legge il log deve poterle distinguere senza aprire il file.
 */
export const leggiSalvagente = (percorsi) => {
  for (const percorso of percorsi) {
    // ⚠️ `cwd: "/"` non e' un dettaglio: `git` fa `stat` della cartella corrente
    // prima di qualunque cosa, anche per un `--file` che col repository non
    // c'entra niente. Lanciato da una cartella che l'utente non puo' leggere
    // muore con «Permesso negato» e il salvagente sembrerebbe assente — misurato
    // il 23/8 provando a leggere il file come utente `immaginia` da un cantiere
    // di `marco`.
    const esito = spawnSync("git", ["config", "--file", percorso, "--get", "vercel.hook"], {
      encoding: "utf8",
      cwd: "/",
    });
    if (esito.status !== 0) continue;
    const valore = String(esito.stdout ?? "").trim();
    if (valore === "") return { stato: "vuoto", percorso, valore: null };
    return { stato: "ok", percorso, valore };
  }
  return { stato: "assente", percorso: null, valore: null };
};

/**
 * Chiede al sito quale commit sta servendo.
 * Non risponde, risponde male, risponde senza `revision`: sono tre casi
 * diversi con lo stesso effetto (non e' il nostro commit) ma tre motivi
 * diversi da scrivere nel log, perche' e' li' che si guardera' domani.
 */
const chiediRevisione = async (url, timeoutMs) => {
  try {
    const risposta = await fetch(url, {
      cache: "no-store",
      headers: { "cache-control": "no-cache" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!risposta.ok) return { revisione: null, motivo: `il sito risponde ${risposta.status}` };
    const corpo = await risposta.json();
    const revisione = impronta(corpo?.revision);
    if (!revisione) {
      return {
        revisione: null,
        motivo:
          corpo?.revision == null
            ? "il sito non dichiara nessuna revisione"
            : `revisione illeggibile: ${String(corpo.revision).slice(0, 20)}`,
      };
    }
    return { revisione, motivo: null };
  } catch (errore) {
    const nome = errore?.name === "TimeoutError" ? "il sito non risponde entro il tempo" : "il sito non risponde";
    return { revisione: null, motivo: nome };
  }
};

/** Chiama il salvagente. Non stampa MAI l'indirizzo, nemmeno dentro un errore. */
const chiamaSalvagente = async (indirizzo, timeoutMs) => {
  try {
    const risposta = await fetch(indirizzo, {
      method: "POST",
      signal: AbortSignal.timeout(timeoutMs),
    });
    return risposta.ok
      ? { ok: true, dettaglio: `risposta ${risposta.status}` }
      : { ok: false, dettaglio: `risposta ${risposta.status}` };
  } catch (errore) {
    // ⚠️ `errore.message` di `fetch` contiene l'host chiamato: si prende il
    // NOME dell'errore, che e' una parola di un elenco chiuso, non il testo.
    return { ok: false, dettaglio: `chiamata fallita (${errore?.name ?? "errore"})` };
  }
};

const riquadro = (righe) => {
  const linea = "═".repeat(72);
  process.stderr.write(`\n${linea}\n`);
  for (const riga of righe) process.stderr.write(`  ${riga}\n`);
  process.stderr.write(`${linea}\n\n`);
};

const leggiArgomento = (nome) => {
  const indice = process.argv.indexOf(nome);
  return indice >= 0 ? process.argv[indice + 1] : undefined;
};

const principale = async () => {
  const commitGrezzo = leggiArgomento("--commit");
  const atteso = impronta(commitGrezzo);
  if (!atteso) {
    riquadro([
      "VERIFICA IMPOSSIBILE",
      `«${String(commitGrezzo ?? "")}» non e' un commit.`,
      "Uso: verifica-deploy.mjs --commit <sha> [--url <health>]",
    ]);
    return 2;
  }

  const url = leggiArgomento("--url") ?? process.env.IMMAGINIA_DEPLOY_HEALTH_URL ?? URL_PREDEFINITA;
  const percorsiSalvagente = (() => {
    const scelto = leggiArgomento("--salvagente") ?? process.env.IMMAGINIA_DEPLOY_HOOK_FILE;
    return scelto ? [scelto] : CANDIDATI_SALVAGENTE;
  })();
  // Una richiesta non deve poter mangiarsi l'intera finestra d'attesa: senza
  // questo, un socket appeso trasformerebbe «rosso rumoroso» in «blocco per
  // sempre», che e' il difetto di partenza con un altro vestito.
  const timeoutRichiesta = Math.max(1_000, Math.min(10_000, INTERVALLO_MS));

  const partenza = Date.now();
  const scadenzaSalvagente = partenza + ATTESA_MS;
  const scadenzaFinale = scadenzaSalvagente + ATTESA_MS;

  process.stdout.write(
    `\nVerifica della pubblicazione: il sito deve servire ${atteso}.\n` +
      `  interrogo ${url} ogni ${secondi(INTERVALLO_MS)}; ` +
      `salvagente dopo ${secondi(ATTESA_MS)}, resa dopo ${secondi(ATTESA_MS * 2)}.\n`,
  );

  let tentativi = 0;
  let ultimoMotivo = "nessuna risposta letta";
  let salvagenteChiamato = false;
  let salvagenteEsito = "non necessario";

  for (;;) {
    tentativi += 1;
    const { revisione, motivo } = await chiediRevisione(url, timeoutRichiesta);
    const trascorso = Date.now() - partenza;

    if (revisione === atteso) {
      process.stdout.write(
        `  [${secondi(trascorso)}] il sito serve ${revisione} — e' il nostro.\n` +
          `PUBBLICATO=${atteso}\n` +
          `DEPLOY_VERIFICATO=${atteso} tentativi=${tentativi} attesa=${secondi(trascorso)} ` +
          `salvagente=${salvagenteChiamato ? "chiamato" : "non chiamato"}\n`,
      );
      return 0;
    }

    ultimoMotivo = motivo ?? `il sito serve ancora ${revisione}`;
    process.stdout.write(`  [${secondi(trascorso)}] non ancora: ${ultimoMotivo}\n`);

    const adesso = Date.now();
    if (!salvagenteChiamato && adesso >= scadenzaSalvagente) {
      salvagenteChiamato = true;
      const salvagente = leggiSalvagente(percorsiSalvagente);
      if (salvagente.stato === "ok") {
        const esito = await chiamaSalvagente(salvagente.valore, timeoutRichiesta);
        salvagenteEsito = esito.ok ? `chiamato, ${esito.dettaglio}` : `chiamato ma ${esito.dettaglio}`;
        process.stdout.write(`  SALVAGENTE: costruzione richiesta a Vercel (${esito.dettaglio}).\n`);
      } else {
        salvagenteEsito = `${salvagente.stato} (nessuna costruzione richiesta)`;
        process.stderr.write(
          `  ATTENZIONE: salvagente ${salvagente.stato}: nessun indirizzo di deploy leggibile.\n` +
            "  La verifica prosegue lo stesso; se restera' rossa, la costruzione va\n" +
            "  avviata a mano dal pannello Vercel.\n",
        );
      }
    }

    if (Date.now() >= scadenzaFinale) {
      riquadro([
        "PUBBLICAZIONE NON VERIFICATA — IL CODICE NON E' ONLINE",
        "",
        `Atteso:  ${atteso}`,
        `Trovato: ${ultimoMotivo}`,
        `Tentativi: ${tentativi} in ${secondi(Date.now() - partenza)}.`,
        `Salvagente: ${salvagenteEsito}.`,
        "",
        "Il commit E' su GitHub, ma il sito continua a servire il codice",
        "vecchio. Aprire il pannello Vercel e avviare la costruzione a mano.",
      ]);
      process.stderr.write(
        `DEPLOY_NON_VERIFICATO=${atteso} tentativi=${tentativi} salvagente=${salvagenteEsito}\n`,
      );
      return 1;
    }

    await attendi(INTERVALLO_MS);
  }
};

// Eseguito come comando: si esce col codice. Importato da una prova: niente.
if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  principale().then((codice) => {
    process.exitCode = codice;
  });
}
