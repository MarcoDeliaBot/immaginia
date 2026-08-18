// ─────────────────────────────────────────────────────────────────────────────
// I CONFINI DEL DRIVER 44, VERIFICATI SENZA APRIRE NIENTE (15/8).
//
// ── PERCHE' ESISTE ──
// `e2e/test-44-sezioni-storiche.ts` dichiara che «nessuno script e' stato
// eseguito» e che nessun evento di pagina resta inspiegato. Nella prima stesura
// la prima frase era falsa per costruzione — l'unico ascolto dei `dialog` stava
// sulla landing, mentre il markup ostile si digita nel PANNELLO — e la seconda
// non esisteva affatto.
//
// Poi la sorveglianza registrava il solo `m.text()`. Per un errore di rete quel
// testo non contiene l'indirizzo: l'unico modo di far tacere il rumore sarebbe
// stata una lista di eccezioni PER TESTO, che avrebbe zittito ogni 401 futuro
// da qualunque indirizzo. E' la forma esatta in cui una regressione si nasconde.
//
// Questo cancello e' STATICO — non apre nessun browser — e tiene fermi i
// confini che quelle due lezioni hanno comprato.
// ─────────────────────────────────────────────────────────────────────────────
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const PERCORSO = process.env.DRIVER_44 ?? "e2e/test-44-sezioni-storiche.ts";
const sorgente = readFileSync(PERCORSO, "utf8");

const fallite = [];
let totale = 0;
const check = (condizione, messaggio) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

const blocco = (regex) => regex.exec(sorgente)?.[0] ?? "";

// ══ 1) L'INSTALLATORE ASCOLTA TUTTO ═════════════════════════════════════════
const corpoSorveglia = blocco(/const sorveglia = \(p: Page[\s\S]*?\n};/);
check(corpoSorveglia.length > 0, "esiste un installatore `sorveglia`");
for (const evento of ["response", "console", "requestfailed", "pageerror", "dialog"]) {
  check(corpoSorveglia.includes(`p.on("${evento}"`), `\`sorveglia\` ascolta «${evento}»`);
}

// ══ 2) IL REGISTRO PORTA L'IDENTITA', NON SOLO IL MESSAGGIO ════════════════
// ⚠️ `[,:]`: alcuni campi sono in forma abbreviata (`stato,` da
// `const stato = r.status()`), altri espliciti (`metodo: …`). Pretendere i due
// punti farebbe fallire il cancello su un driver corretto.
for (const campo of ["metodo", "percorso", "stato", "fase", "origine"]) {
  check(
    new RegExp(`\\b${campo}[,:]`).test(corpoSorveglia),
    `le voci registrano «${campo}»`,
  );
}
check(
  /const stato = r\.status\(\);/.test(corpoSorveglia),
  "lo stato registrato viene dalla risposta vera (`r.status()`)",
);
check(
  /const dove = m\.location\(\);/.test(corpoSorveglia) &&
    /url: dove\.url/.test(corpoSorveglia),
  "gli errori di console registrano la loro `location()` (url), non solo il testo",
);
check(
  /percorsoDi = \(grezza: string\)[\s\S]*?u\.pathname \+ u\.search/.test(sorgente),
  "il percorso registrato comprende la query (`pathname + search`)",
);

// ══ 3) NESSUNA ECCEZIONE INVENTATA PER 401 / 503 ═══════════════════════════
// La regola e' semplice e volutamente rozza: nel sorgente non deve comparire
// nessuna cifra 401 o 503 usata come condizione. Finche' non se ne misurano gli
// indirizzi esatti, quelle voci restano rosse.
const cifreVietate = [...sorgente.matchAll(/\b(401|503)\b/g)].filter((m) => {
  const riga = sorgente.slice(0, m.index).split("\n").pop() ?? "";
  return !riga.trimStart().startsWith("//") && !riga.trimStart().startsWith("*");
});
check(
  cifreVietate.length === 0,
  `nessuna regola su 401/503 nel codice (${cifreVietate.length}): si zittisce cio' che si e' misurato`,
);

// ══ 4) IL 409 E' CORRELATO, NON UN LASCIAPASSARE PER TUTTI I 409 ═══════════
const attesi = blocco(/const ATTESI = \[[\s\S]*?\n\];/);
check(attesi.length > 0, "esiste un insieme `ATTESI`");
// ⚠️ SI RITAGLIA LA VOCE, POI SI MISURA DENTRO QUELLA (15/8).
// Questi sei controlli cercavano il campo in TUTTO `ATTESI`. Finche' il POST
// era uno solo la cosa reggeva per fortuna, non per costruzione: aggiunta la
// telemetria dello smontaggio — anche lei POST — cambiare il metodo del 409
// lasciava il cancello VERDE, perche' il campo si trovava nell'altra voce.
// Un mutante l'ha dimostrato. Adesso si guarda dentro la sola voce del 409.
const voce409 = /genere: "risposta" as const,[\s\S]*?volte: \d+,/.exec(attesi)?.[0] ?? "";
check(voce409.length > 0, "la voce del 409 si ritaglia da sola");
for (const [campo, valore] of [
  ["fase", '"conflitto"'],
  ["origine", '"redattore-due"'],
  ["metodo", '"POST"'],
  ["percorso", '"/api/admin/pages/home"'],
  ["stato", "409"],
  ["volte", "1"],
]) {
  check(
    new RegExp(`${campo}:\\s*${valore.replace(/[/]/g, "\\/")}`).test(voce409),
    `il 409 atteso e' correlato a ${campo} = ${valore}`,
  );
}
// ⚠️ `voceAttesa` e' passata da catena piatta a funzione con due rami: la
// proprieta' da tenere e' la stessa — nessun campo puo' sparire dal confronto.
const ramoComune = /v\.genere !== a\.genere \|\| v\.fase !== a\.fase \|\| v\.origine !== a\.origine/;
const ramoRisposta = /v\.metodo === a\.metodo && v\.percorso === a\.percorso && v\.stato === a\.stato/;
check(
  ramoComune.test(sorgente) && ramoRisposta.test(sorgente),
  "il confronto con l'atteso usa TUTTI e cinque i campi, non solo lo stato",
);
// ⚠️ Il conteggio e' passato da «uguale a `volte`» a «fra `minimo` e
// `massimo`». Il confine del 409 NON si e' mosso: senza `finoA` il massimo
// coincide col minimo, e il 409 non ha `finoA`. Si pretendono tutte e tre le
// cose, altrimenti «esatto» tornerebbe a essere una parola nel messaggio.
check(
  /quante >= minimo && quante <= massimo/.test(sorgente) &&
    /const massimo = atteso\.finoA \?\? atteso\.volte;/.test(sorgente) &&
    /stato: 409,\n    volte: 1,\n  \},/.test(sorgente) &&
    !/stato: 409,\n    volte: 1,\n    finoA/.test(sorgente),
  "un'occorrenza in meno o in piu' del 409 atteso e' rossa (conteggio esatto)",
);

// ══ 4-bis) I DUE PRECARICAMENTI RSC SUPERATI SONO DICHIARATI, NON PERDONATI ═
// Aprendo il pannello, il guscio admin porta DUE `<Link href="/admin/tickets">`
// (l'icona in testata e il pulsante «Ticket»). Il router di Next precarica
// quella rotta e il secondo precaricamento SOSTITUISCE il primo: quello ancora
// in volo lo annulla CHI LO AVEVA CHIESTO, e Chromium lo riporta come
// `net::ERR_ABORTED`. Non e' uno smontaggio della PROVA — `smontaggio=false` lo
// dice con precisione — quindi la regola della finestra non lo copre, e
// allargarla per farcelo entrare perdonerebbe anche gli aborti veri.
//
// La forma scelta e' la stessa del 409: si DICHIARA l'evento con tutta la sua
// identita' e il suo conto. Uno per redattore, in quella fase, e nient'altro.
// ⚠️ `finoA` fa parte della voce: senza catturarlo, il tetto resterebbe fuori
// dal controllo e «0-o-1» diventerebbe «quante che siano».
const persi = [
  ...attesi.matchAll(/genere: "persa" as const,[\s\S]*?volte: \d+,(?:\n    finoA: \d+,)?/g),
].map((m) => m[0]);
check(
  persi.length === 3,
  `ATTESI dichiara i due precaricamenti RSC superati e la telemetria dello ` +
    `smontaggio (${persi.length})`,
);
for (const [i, origine] of ["redattore-uno", "redattore-due"].entries()) {
  const voce = persi[i] ?? "";
  const n = i + 1;
  check(
    new RegExp(`origine: "${origine}",`).test(voce),
    `l'aborto atteso ${n} e' legato a origine = "${origine}"`,
  );
  check(/fase: "due-redattori",/.test(voce), `l'aborto atteso ${n} e' legato a fase = "due-redattori"`);
  check(/metodo: "GET",/.test(voce), `l'aborto atteso ${n} e' legato a metodo = "GET"`);
  check(
    /percorso: "\/admin\/tickets",/.test(voce),
    `l'aborto atteso ${n} e' legato al percorso "/admin/tickets", senza query dentro`,
  );
  check(/conQuery: "_rsc",/.test(voce), `l'aborto atteso ${n} pretende la query «_rsc»`);
  check(
    /errore: "net::ERR_ABORTED",/.test(voce),
    `l'aborto atteso ${n} e' legato alla classe «net::ERR_ABORTED»`,
  );
  // ⚠️ IL CONFINE SI E' SPOSTATO, E SI E' STRETTO DOVE CONTA (15/8).
  // Era «esattamente uno». Due corse sullo stesso codice hanno dato uno-e-uno
  // e uno-e-zero: il secondo precaricamento sostituisce il primo SOLO se il
  // primo e' ancora in volo, quindi zero e' un esito legittimo del prodotto e
  // pretendere uno era un rosso che non parlava di nessun difetto.
  // Il TETTO invece resta uno — i `<Link>` sono due, un solo precaricamento
  // puo' essere superato — e si pretende scritto: senza `finoA`, `volte: 0`
  // da solo vorrebbe dire «quante che siano», che e' il contrario di una
  // misura.
  check(
    /volte: 0,/.test(voce),
    `l'aborto atteso ${n} ammette lo ZERO (il precaricamento puo' fare in tempo)`,
  );
  check(
    /finoA: 1,/.test(voce),
    `l'aborto atteso ${n} ha comunque il tetto a UNO: un secondo e' rosso`,
  );
}
// ── LA TERZA VOCE «persa»: LA TELEMETRIA DELLO SMONTAGGIO ────────────────
// Stessa forma, stessa severita': ogni campo dichiarato, e un tetto che viene
// da un conto — quattro smontaggi in fase «resa-en» — non da un'osservazione
// arrotondata.
const telemetria = persi[2] ?? "";
for (const [campo, atteso] of [
  ["fase", /fase: "resa-en",/],
  ["origine", /origine: "landing-trasformata",/],
  ["metodo", /metodo: "POST",/],
  ["percorso", /percorso: "\/api\/analytics\/events",/],
  ["query", /conQuery: null,/],
  ["errore", /errore: "net::ERR_ABORTED",/],
  ["minimo", /volte: 0,/],
  ["tetto", /finoA: 4,/],
]) {
  check(atteso.test(telemetria), `la telemetria attesa dichiara «${campo}»`);
}
check(
  /if \(v\.genere === "persa" && a\.genere === "persa"\) \{/.test(sorgente),
  "`voceAttesa` ha un ramo suo per gli aborti attesi",
);
// ⚠️ La catena ha ancora quattro anelli: il terzo e' passato da un confronto
// scritto in linea a `query`, perche' adesso deve saper dire anche «NESSUNA
// query». Si pretende la catena E la definizione di `query`: senza la
// seconda, `query` potrebbe essere qualunque cosa, `true` compreso.
check(
  /v\.metodo === a\.metodo &&\s*\n\s*pezzi\.pathname === a\.percorso &&\s*\n\s*query &&\s*\n\s*v\.errore === a\.errore/.test(
    sorgente,
  ),
  "e confronta metodo, percorso, PRESENZA della query e classe dell'errore",
);
check(
  /const query =\s*\n\s*a\.conQuery === null\s*\n\s*\? \[\.\.\.pezzi\.query\.keys\(\)\]\.length === 0\s*\n\s*: pezzi\.query\.has\(a\.conQuery\);/.test(
    sorgente,
  ),
  "e `query` nasce dai due soli casi: insieme vuoto, oppure parametro presente",
);
check(
  /const spezzaPercorso = \(percorso: string\)[\s\S]*?indexOf\("\?"\)[\s\S]*?new URLSearchParams\(/.test(
    sorgente,
  ),
  "il percorso registrato si rispezza in pathname + query prima del confronto",
);
check(
  /query\.has\(a\.conQuery\)/.test(sorgente) && !/percorso\.includes\(a\.conQuery\)/.test(sorgente),
  "la query si legge come PARAMETRO (`has`), non come sottostringa dell'indirizzo",
);
check(
  /if \(v\.genere === "persa"\) \{\s*\n\s*return !ATTESI\.some\(\(a\) => voceAttesa\(v, a\)\) && !combaciaAbortoAmmesso\(v\);/.test(
    sorgente,
  ),
  "un aborto e' spiegato solo se e' DICHIARATO o se lo smontaggio e' provato: nessuna terza via",
);
check(
  /atteso\.genere === "persa"[\s\S]{0,200}atteso\.errore/.test(sorgente),
  "il conteggio esatto vale anche per gli aborti attesi, con la loro descrizione",
);
check(
  !/percorso: "\/admin\/tickets\?/.test(attesi),
  "l'aborto atteso porta il PERCORSO nudo: la query non si nasconde dentro la stringa",
);

// ══ 5) L'ABORTO AMMESSO E' UNO SOLO, E VUOLE LA PROVA DELLO SMONTAGGIO ═════
const aborto = blocco(/const combaciaAbortoAmmesso = [\s\S]*?;\n/);
check(aborto.includes('v.errore === "net::ERR_ABORTED"'), "l'aborto ammesso e' solo `net::ERR_ABORTED`");
check(aborto.includes('v.percorso.startsWith("/admin/tickets?")'), "e solo su `/admin/tickets`");
check(aborto.includes('v.percorso.includes("_rsc=")'), "e solo per un precaricamento RSC (`_rsc=`)");
check(aborto.includes("v.smontaggio"), "e SOLO con lo smontaggio provato");
check(
  /const inSmontaggio = [\s\S]*?Date\.now\(\) - segno\.quando <= FINESTRA_SMONTAGGIO_MS/.test(sorgente),
  "lo smontaggio si prova con un momento registrato, non si deduce dal nome della risorsa",
);
check(
  /smontaggi = new Map<string, \{ quando: number; fase: string \}>/.test(sorgente),
  "lo smontaggio registra anche la FASE in cui e' stato chiesto",
);
check(
  aborto.includes("v.faseSmontaggio === v.fase"),
  "l'aborto ammesso e' LEGATO ALLA FASE, non alla sola finestra di tempo",
);
check(
  [...sorgente.matchAll(/segnaSmontaggio\(/g)].length >= 6,
  `ogni navigazione o chiusura marca lo smontaggio (${[...sorgente.matchAll(/segnaSmontaggio\(/g)].length} punti)`,
);

// ══ 5-bis) I MOCK DEGLI ESTRANEI: ESPLICITI, CHIUSI E CON FORME VERE ══════
// Il rumore di 401/503 si toglie RISPONDENDO, non zittendo. Ma il perimetro
// deve restare chiuso e leggibile: allargare `**/api/admin/**` a `**/api/**`
// risponderebbe in silenzio anche a cio' che nessuno ha esaminato.
const estranei = blocco(/const ESTRANEI_ALLA_VOCE_44 = [\s\S]*?;\n/);
check(estranei.length > 0, "esiste un elenco chiuso `ESTRANEI_ALLA_VOCE_44`");
for (const p of ["/api/activity", "/api/analytics/", "/api/maintenance/"]) {
  check(estranei.includes(`"${p}"`), `l'elenco degli estranei nomina «${p}»`);
}
check(
  !/page\.route\("\*\*\/api\/\*\*"/.test(sorgente),
  "non si intercetta tutto `**/api/**`: il perimetro resta chiuso",
);
check(
  /await dove\.route\(\s*\n?\s*\(url\) => ESTRANEI_ALLA_VOCE_44\(url\.pathname\)/.test(sorgente),
  "gli estranei hanno una rotta a se', esplicita",
);
const corpi = blocco(/const corpoEstraneo = [\s\S]*?\n};/);
check(/\{ data: \[\] \}/.test(corpi), "`/api/activity` risponde con la forma vera `{ data: [] }`");
check(/\{ ok: true, accepted: 0 \}/.test(corpi), "`/api/analytics/*` risponde con la forma vera `{ ok, accepted }`");
check(/TETTO_SENZA_RIGA/.test(corpi), "`storage-tetto` risponde con lo stato vero del tetto senza riga");
check(
  /errore: "La riga del tetto non esiste/.test(sorgente),
  "e con la frase esatta della rotta vera, non una inventata",
);
check(
  /status: 200,\s*\n\s*contentType: "application\/json",\s*\n\s*body: JSON\.stringify\(corpoEstraneo/.test(sorgente),
  "i mock degli estranei rispondono 200: si risponde, non si zittisce",
);

// ══ 6) LE SCHEDE NASCONO SORVEGLIATE ══════════════════════════════════════
const nascite = [...sorgente.matchAll(/\.newPage\(/g)];
check(nascite.length === 2, `\`newPage(\` compare due volte (${nascite.length}): il creatore e il contesto reso`);
for (const n of nascite) {
  const intorno = sorgente.slice(Math.max(0, n.index - 220), n.index + 120);
  check(/sorveglia\(/.test(intorno), `la scheda a ${n.index} passa da \`sorveglia\``);
}
const popup = [...sorgente.matchAll(/waitForEvent\("page"\)/g)];
check(popup.length > 0, `ci sono ${popup.length} schede aperte dal prodotto`);
for (const t of popup) {
  check(/sorveglia\(/.test(sorgente.slice(t.index, t.index + 600)), `la scheda da \`waitForEvent("page")\` e' sorvegliata`);
}
check(
  [...sorgente.matchAll(/^\s*\w+\.on\("(response|console|requestfailed|pageerror|dialog)"/gm)].length ===
    [...corpoSorveglia.matchAll(/p\.on\("/g)].length,
  "nessun ascoltatore registrato fuori dall'installatore",
);

// ══ 7) L'INTERCETTAZIONE DEL RENDERING ════════════════════════════════════
check(
  /const contestoReso = await browser\.newContext\(/.test(sorgente),
  "la resa avviene in un CONTESTO nuovo (cache fredda)",
);
check(
  /await contestoReso\.route\(/.test(sorgente),
  "la rotta e' registrata sul CONTESTO, cosi' prende anche i precaricamenti",
);
check(
  sorgente.indexOf("await contestoReso.route(") < sorgente.indexOf("await contestoReso.newPage()"),
  "e PRIMA che la scheda esista, quindi prima di qualunque navigazione",
);
check(
  [...sorgente.matchAll(/contestoReso\.route\(/g)].length === 1,
  "una rotta sola, non una per indirizzo registrata alla bisogna",
);
check(
  /richiesta\.resourceType\(\) !== "document"\)[\s\S]{0,200}return await route\.continue\(\)/.test(sorgente),
  "si intercettano SOLO i documenti: gli altri file arrivano dal server vero",
);
check(
  /"cache-control": "no-store, max-age=0"/.test(sorgente),
  "la risposta trasformata vieta la cache (`no-store, max-age=0`)",
);
check(
  /TRASFORMATE = new Map<string, string>\(\[\s*\n\s*\[LINGUA, riscritto\],\s*\n\s*\[ALTRA_LINGUA, riscrittoTradotto\],/.test(
    sorgente,
  ),
  "la mappa percorso → HTML e' completa PRIMA di registrare la rotta",
);
check(
  /guardia dell'impalcatura/.test(sorgente),
  "ogni navigazione ha la guardia «documento trasformato», distinta dal rosso di prodotto",
);

// ══ 8) IL PRODOTTO RESTA VERIFICATO A PARTE, IN TUTTE E DUE LE LINGUE ═════
check(
  /la trasformazione di produzione entra nell'HTML di \$\{etichetta\}/.test(sorgente),
  "l'affermazione sul PRODOTTO (la trasformazione entra nell'HTML) e' separata dal rendering",
);
check(
  /\[LINGUA, riscritto\],\s*\n\s*\[ALTRA_LINGUA, riscrittoTradotto\],\s*\n\s*\] as const/.test(sorgente),
  "ed e' verificata su TUTTE E DUE le lingue",
);
check(
  [...sorgente.matchAll(/await verificaResa\(/g)].length === 2,
  "il testo visibile e decodificato si legge in tutte e due le lingue",
);
check(
  /getComputedStyle\(el\)\.display !== "none" && r\.width > 0 && r\.height > 0/.test(sorgente),
  "la resa pretende un elemento VISIBILE, non solo presente",
);
check(
  /el\.textContent/.test(sorgente) && !/innerText/.test(sorgente),
  "si legge `textContent` e mai `innerText` (il CSS non deve entrare nella misura)",
);

// ══ 8-bis) L'INTERCETTORE E' OSSERVABILE E SENZA RAMI FRAGILI ════════════
// Il 15/8 la prima navigazione era servita e le tre successive no, e non
// esisteva NESSUN contatore: «servito una volta» e «gestore mai chiamato»
// erano indistinguibili. Prima di correggere si e' reso misurabile.
check(
  /TRASFORMATE\.has\(url\.pathname\) && url\.search === ""/.test(sorgente),
  "il predicato pretende l'indirizzo esatto: percorso noto E nessuna query",
);
check(
  /conta\(fulfilEseguiti, percorso\)/.test(sorgente),
  "ogni documento servito viene CONTATO",
);
check(
  /conta\(navigazioniChieste, percorso\)/.test(sorgente),
  "ogni navigazione voluta viene CONTATA",
);
check(
  /JSON\.stringify\(chieste\) === JSON\.stringify\(serviti\)/.test(sorgente),
  "e i due conti si confrontano: servire solo la prima navigazione e' rosso",
);
check(
  /anomalieIntercettore\.push\(\s*\n?\s*`sottorisorsa intercettata/.test(sorgente),
  "una sottorisorsa che entrasse nel gestore viene registrata come anomalia",
);
check(
  /anomalieIntercettore\.push\(`gestore in errore/.test(sorgente),
  "un gestore che lancia viene registrato invece di sparire",
);
check(
  /anomalieIntercettore\.length === 0/.test(sorgente),
  "e le anomalie dell'intercettore sono verificate, non solo raccolte",
);

// ══ 8-ter) I MOCK DEGLI ESTRANEI STANNO SU TUTTI E DUE ═══════════════════
const montaggi = [...sorgente.matchAll(/await montaEstranei\(/g)];
check(
  montaggi.length >= 2,
  `i mock degli estranei si montano sia sul pannello sia sul contesto reso (${montaggi.length})`,
);
check(
  /await montaEstranei\(contestoReso\)/.test(sorgente),
  "in particolare sul contesto della landing trasformata",
);
check(
  /const montaEstranei = async \(dove: Page \| BrowserContext\)/.test(sorgente),
  "e sono la STESSA funzione, non una copia",
);

// ══ 8-quater) L'OMBRA IN CONSOLE E' MODELLATA, NON GENERICA ══════════════
check(
  /genere: "console" as const,[\s\S]{0,220}url: "\/api\/admin\/pages\/home",[\s\S]{0,80}contiene: "409",[\s\S]{0,60}volte: 1,/.test(
    sorgente,
  ),
  "l'ombra in console del 409 e' un evento atteso esatto (indirizzo + codice + una volta)",
);
check(
  /v\.url\.endsWith\(a\.url\) && v\.testo\.includes\(a\.contiene\)/.test(sorgente),
  "e si riconosce dall'indirizzo e dal codice, non dal solo genere",
);
check(
  /if \(v\.genere === "risposta" \|\| v\.genere === "console"\) \{[\s\S]{0,90}!ATTESI\.some/.test(sorgente),
  "un errore in console non atteso resta rosso",
);
check(
  /return true; \/\/ pageerror e dialog: sempre rossi/.test(sorgente),
  "pageerror e dialog restano rossi sempre",
);

// ══ 8-quinquies) `diagnosi` GUARDA IL TESTO, NON I CARATTERI ═════════════
const dec = blocco(/const decodificaEntita = [\s\S]*?;\n/);
check(dec.length > 0, "esiste `decodificaEntita`");
for (const e of ["&#39;", "&quot;", "&lt;", "&gt;", "&amp;"]) {
  check(dec.includes(e), `\`decodificaEntita\` copre «${e}»`);
}
check(
  /nel documento trasformato: \$\{decodificaEntita\(htmlTrasformato\)\.includes\(atteso\)\}/.test(sorgente),
  "`diagnosi` confronta il testo DECODIFICATO, non l'HTML grezzo",
);
check(
  /const SOLO_PURE = process\.argv\.includes\("--solo-pure"\)/.test(sorgente),
  "le controprove pure si possono eseguire senza browser (`--solo-pure`)",
);
check(
  /controproveF\.length\) \{/.test(sorgente),
  "e il loro esito fa uscire diversi da zero, non e' decorativo",
);

// ══ 9) IL VERDETTO NON PUO' ESSERE DECORATIVO ═════════════════════════════
check(/nonSpiegate\.length === 0/.test(sorgente), "gli eventi non spiegati sono verificati, non solo stampati");
// (il vecchio controllo «console sempre rossa» e' superato: la console ora e'
//  MODELLATA, e le due verifiche in 8-quater sono piu' strette — un errore in
//  console non atteso resta rosso, e pageerror/dialog lo sono sempre.)


// ══ 10) IL BROWSER SI RISOLVE COL RISOLUTORE CANONICO (A) ══════════════════
// Il 15/8 `e2e/test-pages-editor.mjs` non e' partito AFFATTO. Non e' una prova
// fallita: e' una prova che non e' mai stata eseguita, e vale zero.
//
// La causa, misurata: quel file risolveva il browser per conto suo con
// `process.env.CHROMIUM_PATH || undefined` — la forma PRIMA del 12/8. La corsa
// non dichiarava `CHROMIUM_PATH` (`browser44.sh` esporta solo `BASE_URL`), e su
// questa macchina `~/.cache/ms-playwright` NON esiste: `undefined` vuol dire
// «cercalo nella cache», e Playwright si e' fermato su un eseguibile assente.
// Nello STESSO identico ambiente `e2e/test-44-sezioni-storiche.ts` e' partito,
// perche' usa `launchOptions` di `e2e/e2e-base.mjs`, il cui risolutore ha come
// terza regola il browser di sistema — `/usr/bin/google-chrome`, che c'e'.
//
// ⚠️ Nessun percorso scritto a mano, da nessuna parte: si pretende il
// RISOLUTORE. Un percorso della cache di uno sviluppatore e' esattamente il
// modo in cui questa prova tornerebbe rossa sulla macchina di qualcun altro.
// ⚠️ SI GUARDA IL CODICE, NON I COMMENTI. Il commento che spiega il difetto
// NOMINA la forma vecchia — e' il suo lavoro — e un cancello che cercasse
// nel testo grezzo resterebbe rosso su un file corretto, oppure costringerebbe
// a non scrivere la spiegazione. Si toglie il commento, poi si misura.
const senzaCommenti = (testo) =>
  testo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
const INGRESSI_BROWSER_44 = ["e2e/test-pages-editor.mjs"];
for (const ingresso of INGRESSI_BROWSER_44) {
  const testo = senzaCommenti(readFileSync(ingresso, "utf8"));
  check(
    /import \{[^}]*\blaunchOptions\b[^}]*\} from "\.\/e2e-base\.mjs"/.test(testo),
    `${ingresso} prende \`launchOptions\` dal risolutore canonico`,
  );
  check(
    /chromium\.launch\(launchOptions\)/.test(testo),
    `${ingresso} lancia con \`launchOptions\`, senza rifarsi le opzioni in casa`,
  );
  check(
    !/process\.env\.CHROMIUM_PATH/.test(testo),
    `${ingresso} non rilegge \`CHROMIUM_PATH\` da solo (era la forma pre-12/8)`,
  );
  check(
    !/ms-playwright/.test(testo) && !/\/home\/[a-z]/.test(testo),
    `${ingresso} non porta dentro il percorso di una macchina precisa`,
  );
}

// ── LA CONTROPROVA COMPORTAMENTALE: il contratto e' SODDISFACIBILE ─────────
// Non basta che il codice chiami il risolutore: qui lo si ESEGUE, contro il
// disco vero. La scelta dev'essere GIUSTIFICATA: o un file che esiste, o un
// `undefined` deliberato perche' la cache di Playwright c'e' davvero (il caso
// della CI). Un `undefined` senza cache e' il rosso del 15/8, e resta rosso.
const { percorsoBrowser, launchOptions } = await import("../e2e/e2e-base.mjs");
const cartellaCache = () => {
  const dichiarata = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (dichiarata && dichiarata !== "0") return dichiarata;
  if (process.platform === "win32")
    return join(process.env.LOCALAPPDATA || homedir(), "ms-playwright");
  if (process.platform === "darwin")
    return join(homedir(), "Library", "Caches", "ms-playwright");
  return join(homedir(), ".cache", "ms-playwright");
};
const scelta = percorsoBrowser();
check(
  scelta === undefined
    ? process.env.PLAYWRIGHT_BROWSERS_PATH === "0" || existsSync(cartellaCache())
    : existsSync(scelta),
  `la scelta del risolutore canonico e' giustificata (${scelta ?? "cache di Playwright"})`,
);
check(
  !("executablePath" in launchOptions) || existsSync(launchOptions.executablePath),
  "e `launchOptions.executablePath`, se c'e', punta a un file che esiste",
);

// ══ 11) NAVIGAZIONE DI PRIMO LIVELLO ≠ SOTTORISORSA (B) ════════════════════
// Il 15/8 tre navigazioni su quattro sono arrivate all'intercettore come
// `fetch` invece che come `document`, e sono state servite dal server VERO —
// non trasformato. Non erano richieste RSC: la query era VUOTA, e il predicato
// dell'intercettore le pretende vuote. Era `public/sw.js`, che a OGNI
// navigazione same-origin risponde `event.respondWith(fetch(req))`: quello che
// arriva a Playwright non e' piu' il documento della scheda, e' la `fetch` del
// worker. La prima navigazione passava (il worker non controllava ancora), le
// tre dopo no.
check(
  /serviceWorkers: "block"/.test(sorgente),
  "il contesto della resa tiene il service worker fuori dalla misura",
);
check(
  /const contestoReso = await browser\.newContext\(\{[\s\S]{0,1400}?serviceWorkers: "block"/.test(
    sorgente,
  ),
  "e lo blocca proprio sul contesto della resa, non altrove",
);
check(
  /navigator\.serviceWorker[\s\S]{0,120}?controller/.test(sorgente),
  "e lo PROVA guardando chi controlla la scheda (controllo positivo)",
);
check(
  /controllore === null,/.test(sorgente),
  "il controllo positivo e' un'asserzione, non una stampa",
);

// ── LE SOTTORISORSE RSC: UN INSIEME ESATTO, NON UNA LISTA DI ECCEZIONI ─────
const sottorisorse = blocco(/const sottorisorseInattese = [\s\S]*?\n  \);/);
check(sottorisorse.length > 0, "le sottorisorse della landing sono modellate a parte");
for (const campo of ["metodo", "pathname", "chiavi", "tipo"]) {
  check(
    new RegExp(`s\\.${campo} ===|TRASFORMATE\\.has\\(s\\.${campo}\\)`).test(sottorisorse),
    `e il modello pretende «${campo}» esatto`,
  );
}
check(
  /s\.metodo === "GET"/.test(sottorisorse) &&
    /s\.chiavi === "_rsc"/.test(sottorisorse) &&
    /s\.tipo === "fetch"/.test(sottorisorse),
  "GET, la sola chiave `_rsc`, tipo `fetch`: gli altri sono rossi",
);
check(
  /sottorisorseInattese\.length === 0,/.test(sorgente),
  "e l'insieme si VERIFICA, non si stampa soltanto",
);

// ══ 12) L'ABORTO RSC E' 0-O-1, E SOLO LUI (C) ══════════════════════════════
// Due corse, due esiti diversi sullo stesso codice: prima uno e uno, il 15/8
// uno e zero. Il guscio admin porta due `<Link href="/admin/tickets">`
// (`admin-shell.tsx:237`, `admin/page.tsx:421`), tutti e due col
// precaricamento di serie. Il secondo precaricamento della stessa rotta
// sostituisce il primo SOLO se il primo e' ancora in volo: se ha gia' fatto in
// tempo, il router serve dalla sua cache e la seconda richiesta non parte
// nemmeno. Non e' un guasto: e' una gara. «Esattamente uno» era una promessa
// che il prodotto non fa.
check(
  /origine: "redattore-uno",[\s\S]{0,240}?volte: 0,\n    finoA: 1,/.test(sorgente),
  "l'aborto RSC di «redattore-uno» e' dichiarato 0-o-1",
);
check(
  /origine: "redattore-due",[\s\S]{0,240}?volte: 0,\n    finoA: 1,/.test(sorgente),
  "e quello di «redattore-due» pure, come voce DISTINTA",
);
check(
  /const massimo = atteso\.finoA \?\? atteso\.volte;/.test(sorgente),
  "senza `finoA` il massimo coincide col minimo: le voci esatte restano esatte",
);
check(
  /quante >= minimo && quante <= massimo,/.test(sorgente),
  "il conteggio confronta minimo E massimo",
);
check(
  /stato: 409,\n    volte: 1,\n  \},/.test(sorgente),
  "il 409 resta esattamente uno: nessun intervallo dove non serve",
);
check(
  !/stato: 409,\n    volte: 1,\n    finoA/.test(sorgente),
  "e non gli e' stato appiccicato un tetto per comodita'",
);

// ══ 13) LA TELEMETRIA DELLO SMONTAGGIO, DICHIARATA PER INTERO (D) ══════════
// Tre `POST /api/analytics/events` annullati, tutti in fase `resa-en` e tutti
// dalla scheda della landing trasformata. La sorgente e' `send()` in
// `src/lib/product-analytics.ts`: `sendBeacon`, e in ripiego `fetch` con
// `keepalive`. Sono battute di telemetria ancora in volo quando la prova porta
// via il documento sotto: in quella fase i documenti smontati sono quattro —
// tre navigazioni (`mostra`) piu' la chiusura della scheda — e ogni smontaggio
// puo' annullarne al massimo una.
//
// ⚠️ Si dichiara QUESTA, con tutta la sua identita'. Non si allarga la regola
// generale dello smontaggio, che resta solo per il precaricamento RSC.
check(
  /fase: "resa-en",\n    origine: "landing-trasformata",\n    metodo: "POST",\n    percorso: "\/api\/analytics\/events",\n    conQuery: null,\n    errore: "net::ERR_ABORTED",/.test(
    sorgente,
  ),
  "la telemetria annullata e' dichiarata con fase, origine, metodo, percorso, query e classe dell'errore",
);
check(
  /conQuery: null,\n    errore: "net::ERR_ABORTED",\n    volte: 0,\n    finoA: 4,/.test(sorgente),
  "con un tetto legato agli smontaggi di quella fase (4), non un numero a caso",
);
check(
  /a\.conQuery === null\s*\n?\s*\? \[\.\.\.pezzi\.query\.keys\(\)\]\.length === 0/.test(sorgente),
  "«nessuna query» si misura come insieme VUOTO, non come sottostringa assente",
);
const abortoAmmesso = blocco(
  /const combaciaAbortoAmmesso = [\s\S]*?v\.faseSmontaggio === v\.fase;/,
);
check(abortoAmmesso.length > 0, "esiste ancora la via generale dello smontaggio");
check(
  abortoAmmesso.includes("/admin/tickets?") && !abortoAmmesso.includes("analytics"),
  "e resta solo per il precaricamento RSC: la telemetria non la allarga",
);

console.log(
  fallite.length
    ? `\n✗ confini del driver 44: ${fallite.length} su ${totale} falliti`
    : `\n✓ confini del driver 44: ${totale} controlli superati`,
);
process.exit(fallite.length ? 1 : 0);
