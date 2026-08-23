import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// LE CIFRE DI `docs/STATO.html` SI DERIVANO, NON SI RICOPIANO (23/8)
//
// ── PERCHÉ ESISTE ──
// Quel documento porta scritta la sua regola: «*un numero che nessuno deriva
// non si scrive: mentire con precisione è peggio che non dire*». La regola è
// giusta e ha già fatto togliere dei conteggi. Ma nella notte fra il 22 e il 23
// agosto **tre agenti diversi** hanno dovuto ricopiare a mano gli stessi numeri
// — le prove e2e da 211 a 212 a 213, le suite del browser da 21 a 22 a 23 — e
// uno di loro ha dovuto risolvere un conflitto proprio su quel file. Ogni
// volta il numero **era derivato da un cancello** e poi trascritto da una
// persona: cioè la regola la rispettava la mano, non la macchina.
//
// Una regola rispettata dalla mano è una regola che si rompe la notte in cui
// qualcuno ha fretta. Qui i numeri li scrive questo script.
//
// ── COME, SENZA TOCCARE LA PROSA ──
// Non ci sono marcatori dentro l'HTML, e non c'è nessun blocco rigenerato: la
// pagina è scritta per essere letta da una persona e la prosa è metà del suo
// valore. Ogni cifra ha una **àncora**: un'espressione che riconosce il testo
// intorno e cattura *solo* le cifre. La sostituzione tocca i caratteri
// catturati e nient'altro.
//
// ⚠️ **UN'ÀNCORA CHE NON AGGANCIA LO DICHIARA.** È il modo in cui questa
// famiglia di strumenti mente: la prosa cambia, il `replace` non trova niente,
// non succede nulla, e il gate resta verde su un numero che nessuno aggiorna
// più — la stessa forma del `page.route` che intercetta una richiesta che non
// parte (`CLAUDE.md`). Qui zero corrispondenze è un ERRORE, e anche due lo
// sono: due vuol dire che l'àncora non identifica più un punto solo, quindi la
// sostituzione andrebbe a caso.
//
// ── PERCHÉ SI DERIVA LA SOGLIA E NON LA MISURA ──
// Dove il gate ha un tetto (`check-quality-budgets.mjs`) qui si scrive il
// **tetto**, non il valore misurato. Due motivi concreti:
//   · il valore misurato cambia a ogni commit, e un registro condiviso che si
//     riscrive a ogni commit produce conflitti fra agenti — cioè esattamente
//     il difetto che questo lavoro esiste per chiudere;
//   · il valore misurato **dipende dalla macchina**: `CLAUDE.md` documenta
//     ~72 byte di scarto fra questo computer e i controlli di GitHub sullo
//     stesso identico albero. Rigenerarlo qui vorrebbe dire scrivere nel
//     documento il numero del computer che ha eseguito il comando.
// Il tetto invece si muove solo quando qualcuno lo decide, ed è la cifra che
// il documento sta davvero promettendo a chi legge.
//
// ── IL CENSIMENTO: OGNI NUMERO DEL DOCUMENTO, E COSA SE N'È FATTO ──
//
// A · DERIVATI E RIGENERATI (nove cifre) — l'elenco esecutivo è più sotto,
//     in `numeriDerivati()`: prove e2e, suite del browser, i quattro tetti
//     del peso e le tre soglie del debito tecnico.
//
// B · FOTOGRAFIE DI UNA CORSA VERA. **Non invecchiano**, perché non parlano di
//     oggi: parlano di quel giorno, e lo dicono. Rigenerarle le distruggerebbe.
//     · la nota «Rimisurate il 2 agosto»: **21 gate** di `npm run check` e
//       **13 suite su 13**, con la macchina (`C:\immaginia`) e i due HEAD
//       scritti accanto. Oggi i gate e le suite sono di più — ed è giusto
//       così: quella frase è il verbale del 2 agosto, non lo stato di adesso;
//     · le misure in byte della scheda «Prestazioni» (408.163, 142.217,
//       1.670.144, 504.306), datate 7/8. Derivarle vorrebbe dire un
//       `next build` a ogni `npm run lista`, e scriverebbe comunque il numero
//       **del computer che ha eseguito il comando**: `CLAUDE.md` documenta
//       ~72 byte di scarto fra questa macchina e i controlli di GitHub sullo
//       stesso identico albero;
//     · i numeri di tutte le schede di consegna (119/119, 249/249, «406px su
//       uno schermo da 375», «5.440 → 2.604», i singoli split di `as any`);
//     · la scheda **SEO** (37 URL, 31 con JSON-LD, 37 con og:image):
//       `scripts/seo-audit.mjs` interroga un server vivo, quindi non è
//       derivabile a documento fermo — e la scheda si data da sé («zero
//       problemi solo da oggi, 2/8»);
//     · la tabella «Valutazione critica» (9,1 · 8,7 · …): sono **giudizi**,
//       non misure. Non c'è comando che li derivi e non ce ne sarà; toglierli
//       svuoterebbe la sezione invece di renderla onesta.
//
// C · DERIVABILI, E LASCIATE A MANO CON IL MOTIVO SCRITTO. Sono tre, e sono
//     tre casi in cui derivare **peggiorerebbe** il documento:
//     · «titolo e sottotitolo sono presenti nelle **36 lingue** supportate».
//       Oggi il numero è esatto (`CODICI_LINGUA` ne ha 36) e sarebbe banale
//       derivarlo — ma la frase non dice «le lingue sono 36», dice «la pagina
//       di accesso è tradotta in tutte». Derivare il numero dall'elenco delle
//       lingue farebbe crescere la **promessa** da sola il giorno in cui
//       qualcuno aggiunge la 37ª senza tradurre quella pagina: laverei una
//       bugia invece di scoprirla. Quel numero lo difende
//       `tests/ingresso-verita.test.ts`, non un generatore;
//     · «~260 `as any`» nella coda aperta (oggi sono 231). È un ordine di
//       grandezza, e il conteggio vivo cambia a **ogni commit**: rigenerarlo
//       farebbe riscrivere un registro condiviso a ogni commit, cioè
//       fabbricherebbe i conflitti fra agenti che questo lavoro esiste per
//       togliere. È la stessa ragione per cui più sotto si derivano le
//       **soglie** e non le misure;
//     · «zero violazioni su **10 pagine × 2 viewport**». Il numero è
//       derivabile, ma dal 22/8 l'audit gira anche il tema notte: la frase
//       giusta oggi ha **tre** fattori, non due. Cambiarla è prosa, e la prosa
//       di questo documento non la tocca uno strumento.
//
// D · GIÀ SORVEGLIATI ALTROVE, e non si duplicano qui: la versione nel
//     `<title>` e la data dell'intestazione le confronta già
//     `check-roadmap-consistency.mjs` con ROADMAP.md.
// ─────────────────────────────────────────────────────────────────────────────

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const leggi = (relativo) => readFileSync(path.join(root, relativo), "utf8");

/** Il file sorvegliato, in un posto solo: lo usa anche il controllo. */
export const PERCORSO_STATO = "docs/STATO.html";

/** 423000 → «423.000». Scritto a mano perché `toLocaleString` dipende dall'ICU
 *  con cui è compilato node, e un separatore che cambia macchina renderebbe
 *  questo generatore la causa dei conflitti invece della loro cura. */
const migliaia = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// ── LE DERIVAZIONI ───────────────────────────────────────────────────────────

/**
 * Le prove in browser: gli stessi file che conta `check-e2e-orphans.mjs`.
 *
 * ⚠️ Il conteggio è scritto due volte **apposta**. Quello script continua a
 * derivarlo per conto suo e a confrontarlo con la cifra scritta: se questa
 * copia divergesse, lui diventerebbe rosso. Due contatori indipendenti che
 * devono dare lo stesso numero sono un controllo positivo — un contatore solo,
 * importato da tutti e due, sarebbe verde anche sbagliando.
 */
const NON_SONO_PROVE = new Set(["smoke-env.mjs", "run.mjs"]);
const contaProve = () =>
  readdirSync(path.join(root, "e2e"))
    .filter((nome) => /^(test|smoke)-.+\.(mjs|ts)$/.test(nome))
    .filter((nome) => !NON_SONO_PROVE.has(nome)).length;

/** Le suite che `npm run staging` esegue davvero: quelle dei gruppi, non
 *  quelle che stanno in `package.json` — la differenza fra le due è il difetto
 *  che il 2/8 teneva le due suite del Planner fuori da ogni corsa. */
const contaSuite = () =>
  (leggi("e2e/suite-groups.mjs").match(/"test:[^"]+"/g) ?? []).length;

/**
 * Il tetto di un budget, letto dalla riga che lo fa rispettare.
 *
 * Si cerca l'ETICHETTA e non il numero: cercare il numero vorrebbe dire
 * sapere già quello che si sta chiedendo. Se l'etichetta cambia, questa
 * funzione non trova niente e lo dichiara — non ripiega su un valore vecchio.
 */
const budget = leggi("scripts/check-quality-budgets.mjs");
const tetto = (etichetta) => {
  const fuga = etichetta.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const trovato = budget.match(
    new RegExp(`check\\(\\s*"${fuga}"\\s*,[^,]+,\\s*([\\d_]+)`),
  );
  if (!trovato) {
    throw new Error(
      `scripts/check-quality-budgets.mjs non ha piu' il budget «${etichetta}»: ` +
        "l'etichetta e' cambiata, oppure il tetto e' sparito. Questo script " +
        "NON tira a indovinare — aggiorna l'etichetta qui sopra.",
    );
  }
  return Number(trovato[1].replace(/_/g, ""));
};

/**
 * L'elenco delle cifre derivate.
 *
 * `ancora` cattura **solo** le cifre da riscrivere; tutto il resto è contesto e
 * resta intoccato. Più gruppi catturati nella stessa àncora ricevono lo stesso
 * valore (serve a «23 suite su 23», che è lo stesso numero scritto due volte).
 */
export const numeriDerivati = () => [
  {
    chiave: "prove-e2e",
    dove: "scheda «Prove non dimenticate»",
    ancora: /<b>(\d+)<\/b> prove e2e/,
    valore: String(contaProve()),
    comando: "npm run test:e2e-orphans (conta i file test-*/smoke-* in e2e/)",
  },
  {
    chiave: "suite-browser",
    dove: "scheda «Browser reale»",
    ancora: /<b>(\d+) suite su (\d+) verdi<\/b>/,
    valore: String(contaSuite()),
    comando: "npm run test:suite-groups (conta i gruppi in e2e/suite-groups.mjs)",
  },
  {
    chiave: "tetto-editor-raw",
    dove: "scheda «Prestazioni», pacchetto iniziale dell'editor",
    ancora: /raw su un tetto di ([\d.]+), e/,
    valore: migliaia(tetto("moduli client dichiarati dalla rotta editor (raw)")),
    comando: "npm run test:budgets",
  },
  {
    chiave: "tetto-editor-gzip",
    dove: "scheda «Prestazioni», pacchetto iniziale dell'editor",
    ancora: /gzip su ([\d.]+)\. Per aprire/,
    valore: migliaia(tetto("moduli client dichiarati dalla rotta editor (gzip)")),
    comando: "npm run test:budgets",
  },
  {
    chiave: "tetto-apertura-raw",
    dove: "scheda «Prestazioni», peso totale per aprire l'editor",
    ancora: /raw su ([\d.]+) e <b>/,
    valore: migliaia(tetto("Peso totale per aprire l'editor (raw)")),
    comando: "npm run test:budgets",
  },
  {
    chiave: "tetto-apertura-gzip",
    dove: "scheda «Prestazioni», peso totale per aprire l'editor",
    ancora: /gzip su ([\d.]+)\. Il margine/,
    valore: migliaia(tetto("Peso totale per aprire l'editor (gzip)")),
    comando: "npm run test:budgets",
  },
  // ── Il debito tecnico del punto 9. La freccia parte da un numero STORICO
  // (quello di partenza, che non si tocca) e arriva alla soglia di oggi. La
  // frase dice «con soglie anti-regressione»: la soglia e' proprio la cifra
  // che sta promettendo.
  {
    chiave: "soglia-as-any",
    dove: "«Punti 1–10», punto 9 · Debito TypeScript",
    // La freccia si scrive `→` in questo punto e `&rarr;` altrove nello stesso
    // file: l'ancora accetta tutte e due, così una ripulitura dell'HTML non la
    // fa smettere di vedere senza dirlo.
    ancora: /<h3>Debito TypeScript<\/h3><p><code>as any<\/code> \d+(?:→|&rarr;)(\d+)/,
    valore: String(tetto("asserzioni TypeScript `as any`")),
    comando: "npm run test:budgets",
  },
  {
    chiave: "soglia-ts-ignore",
    dove: "«Punti 1–10», punto 9 · Debito TypeScript",
    ancora: /<code>@ts-ignore<\/code> \d+(?:→|&rarr;)(\d+)/,
    valore: String(tetto("soppressioni TypeScript `@ts-ignore`")),
    comando: "npm run test:budgets",
  },
  {
    chiave: "soglia-eslint-disable",
    dove: "«Punti 1–10», punto 9 · Debito TypeScript",
    ancora: /ed eslint-disable \d+(?:→|&rarr;)(\d+)/,
    valore: String(tetto("disabilitazioni ESLint")),
    comando: "npm run test:budgets",
  },
];

// ── L'APPLICAZIONE, PURA ─────────────────────────────────────────────────────

/**
 * Riscrive nell'HTML le cifre derivate e basta quelle.
 *
 * Torna `{ testo, esiti }`, dove ogni esito dice cosa c'era scritto, cosa
 * dovrebbe esserci e se l'àncora ha agganciato. Non lancia sulle divergenze —
 * quelle le deve poter raccontare il controllo — ma **lancia** se un'àncora
 * non trova esattamente un punto: quello non è un numero sbagliato, è questo
 * strumento che ha smesso di guardare, e va detto forte.
 */
export const applicaNumeri = (html, numeri = numeriDerivati()) => {
  let testo = html;
  const esiti = [];
  for (const voce of numeri) {
    // `d` per avere le posizioni dei gruppi, `g` per contare le occorrenze:
    // senza `g`, `matchAll` rifiuta di partire e non si scoprirebbe mai un
    // doppione.
    const flags = [...new Set([...voce.ancora.flags, "g", "d"])].join("");
    const trovati = [...testo.matchAll(new RegExp(voce.ancora.source, flags))];
    if (trovati.length !== 1) {
      throw new Error(
        `docs/STATO.html: l'ancora di «${voce.chiave}» (${voce.dove}) trova ` +
          `${trovati.length} punti invece di uno solo.\n` +
          "  Zero = la prosa intorno alla cifra e' cambiata e questo strumento " +
          "ha smesso di vederla: aggiorna l'ancora in scripts/numeri-stato.mjs.\n" +
          "  Piu' di uno = l'ancora non identifica piu' un punto solo, quindi " +
          "riscriverebbe la cifra sbagliata: rendila piu' specifica.\n" +
          "  ⚠️ Non e' un numero da correggere: e' la sonda che dichiara di non " +
          "vedere, e vale piu' di una che tace.",
      );
    }
    const m = trovati[0];
    const scritto = m.slice(1).find((g) => g !== undefined) ?? "";
    // Dal fondo verso l'inizio, così le posizioni dei gruppi precedenti non si
    // spostano mentre si sostituisce.
    const gruppi = m.indices
      .slice(1)
      .filter(Boolean)
      .sort((a, b) => b[0] - a[0]);
    for (const [da, a] of gruppi) {
      testo = testo.slice(0, da) + voce.valore + testo.slice(a);
    }
    esiti.push({ ...voce, scritto, ok: scritto === voce.valore });
  }
  return { testo, esiti };
};

// ── LA SCRITTURA, SOLO SE MI HANNO ESEGUITO ──────────────────────────────────
// Stessa guardia di `genera-lista.mjs`, e per lo stesso motivo: se importare
// questo modulo riscrivesse il file che il controllo sta confrontando, il
// controllo sarebbe verde per costruzione — la forma peggiore di verifica,
// quella che passa sempre.
const eseguito =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (eseguito) {
  const prima = leggi(PERCORSO_STATO);
  const { testo, esiti } = applicaNumeri(prima);
  if (testo !== prima) writeFileSync(path.join(root, PERCORSO_STATO), testo, "utf8");
  for (const e of esiti) {
    const stato = e.ok ? "=" : `${e.scritto} → ${e.valore}`;
    console.log(`  ${e.ok ? "·" : "✎"} ${e.chiave.padEnd(22)} ${stato}`);
  }
  const cambiati = esiti.filter((e) => !e.ok).length;
  console.log(
    `✓ ${PERCORSO_STATO} — ${esiti.length} cifre derivate, ` +
      `${cambiati} riscritt${cambiati === 1 ? "a" : "e"}`,
  );
}
