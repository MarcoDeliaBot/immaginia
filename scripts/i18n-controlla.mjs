// ─────────────────────────────────────────────────────────────────────────────
// i18n-controlla — le tre misure che una rilettura NON fa (10/8)
//
// ── PERCHE' ESISTE ──
// Tradurre 30 dizionari a mano produce difetti che nessuno vede rileggendo,
// perche' a vedersi sono giusti. Questi tre li hanno trovati davvero, il 10/8:
//
//  1. ALFABETO — due omografe cirilliche entrate in lingue latine: «Maketе
//     proizvoda» in croato e «Žemas suliеjа» in lituano. Sullo schermo sono
//     identiche a una «e» e a una «a»; per il carattere non lo sono, e la
//     ricerca dell'utente non le trova. Le avevo scritte io, e me ne sono
//     accorto solo perche' questa sonda gira dopo ogni lingua.
//
//  2. INGLESE DI RIPIEGO CHE NON COMBACIA PIU' — `bg.photo.editing` era in
//     inglese in 25 lingue, ma la frase inglese era stata ACCORCIATA dopo, in
//     `en-editor.ts`. Una misura che confronta con l'inglese di oggi le
//     contava come tradotte: erano inglesi e invisibili. Qui si trovano da un
//     altro lato — un valore identico in dieci lingue o piu' non e' una
//     traduzione, e' una copia.
//
//  3. SEGNAPOSTO — `{n}`, `{query}`, `{current}` persi in traduzione. Non si
//     vede leggendo il file, si vede all'utente come «{n} progetti».
//     ⚠️ I `{{doppi}}` NON sono segnaposto: sono il testo di esempio che
//     l'utente scrive nel disegno (`bulk.step1.hint`), e VANNO tradotti.
//
// ── OGNI SONDA PORTA UN CONTROLLO POSITIVO ──
// «Zero segnalazioni» e' una buona notizia solo se la sonda sa segnalare. Ogni
// blocco finisce provando un caso finto che DEVE vedere: se non lo vede, esce
// rosso dicendo che la rotta e' la sonda, non il dizionario.
//
// ── NON E' UN CANCELLO DELLA CI ──
// Sta fuori da `npm run check` di proposito: il punto 2 e' un indizio, non una
// prova (i nomi propri e i prestiti veri cadono nella stessa rete), e un
// cancello che segnala il giusto e lo sbagliato insieme si impara a ignorare.
// Si lancia a mano quando si lavora sui dizionari:
//     node scripts/i18n-controlla.mjs
// `I18N_DIR` permette di puntarlo a una COPIA dei dizionari — per esempio
// quelli estratti da `origin/main` mentre un'altra sessione tiene occupata la
// cartella di lavoro.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR =
  process.env.I18N_DIR ?? join(dirname(fileURLToPath(import.meta.url)), "..", "src", "lib", "i18n");
const RIGA = /^ {2}("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")\s*,\s*\r?$/;

/** Legge un dizionario e torna chiave → valore. */
const leggi = (file) => {
  const m = new Map();
  for (const r of readFileSync(join(DIR, file), "utf8").split("\n")) {
    const x = RIGA.exec(r);
    if (x) m.set(JSON.parse(x[1]), JSON.parse(x[2]));
  }
  return m;
};

const EN = new Map();
for (const f of readdirSync(DIR).filter((f) => f === "en.ts" || /^en-.*\.ts$/.test(f)))
  for (const [k, v] of leggi(f)) EN.set(k, v);

const LINGUE = readdirSync(DIR)
  .filter((f) => /^[a-z]{2}\.ts$/.test(f) && f !== "en.ts")
  .map((f) => f.replace(".ts", ""));
const DIZ = new Map(LINGUE.map((l) => [l, leggi(`${l}.ts`)]));

let rotte = 0;
const controllo = (nome, visto) => {
  console.log(`   controllo positivo: ${visto ? "SI" : "NO — LA SONDA E' ROTTA"} (${nome})`);
  if (!visto) rotte++;
};

// ── 0. confini di riga ───────────────────────────────────────────────────────
// ⚠️ QUESTA VA PER PRIMA PERCHE' INVALIDA TUTTE LE ALTRE. Le misure qui sotto
// leggono i dizionari con `RIGA` applicata a `split("\n")`: una chiave che
// finisce dalla parte sbagliata di un confine rotto non la legge NESSUNO, e
// ogni «0 difetti» stampato dopo e' un silenzio, non una misura.
//
// ── IL DIFETTO VERO (15/8) ──
// `en.ts` e' l'unico dizionario in CRLF. Fra `pro.beta.cta` e la riga seguente
// c'era un CR nudo al posto del CRLF: per TypeScript e' un a capo valido e il
// programma girava, ma `split("\n")` vedeva UNA riga sola con dentro due coppie
// chiave/valore, e `RIGA` la rifiutava intera. Due chiavi sparite dai cancelli
// senza che niente diventasse rosso: `pro.beta.cta`, ereditata da main, e
// `notif.contatto_richiesta`, appena tradotta in 35 lingue.
//
// LA RETE: si rilegge lo stesso testo spezzandolo su TUTTI gli a capo (CRLF,
// CR nudo, LF) e si confronta con quello che vede la produzione. Ogni chiave
// che il confronto trova e la produzione no e' una chiave persa su un confine.
// Non e' una regex sull'intero file: e' la stessa `RIGA` dei cancelli, letta
// due volte con due tagli diversi, e dice il nome della chiave che manca.
console.log("— 0) confini di riga —");
const CAPO = /\r\n|\r|\n/;
const chiaviCon = (testo, sep) => {
  const s = new Set();
  for (const r of testo.split(sep)) {
    const x = RIGA.exec(r);
    if (x) s.add(JSON.parse(x[1]));
  }
  return s;
};
/** Le chiavi che un confine di riga rotto nasconde ai cancelli. */
const perseSuConfine = (testo) => {
  const produzione = chiaviCon(testo, "\n");
  return [...chiaviCon(testo, CAPO)].filter((k) => !produzione.has(k));
};

let confini = 0;
for (const f of readdirSync(DIR)
  .filter((f) => /\.ts$/.test(f))
  .sort())
  for (const k of perseSuConfine(readFileSync(join(DIR, f), "utf8"))) {
    console.log(`   ✖ ${f} · ${k} · nel file ma invisibile ai cancelli: confine di riga rotto`);
    confini++;
  }
console.log(`   ${confini} chiavi perse su un confine di riga`);
// I due versi: la sonda deve VEDERE il difetto vero (un CR nudo che salda due
// coppie) e NON deve vedere un file CRLF sano, o segnalerebbe tutto e non
// varrebbe niente.
controllo(
  "un CR nudo che salda due chiavi sulla stessa riga",
  perseSuConfine('  "a.uno": "x",\r  "a.due": "y",\r\n').includes("a.due"),
);
controllo(
  "un dizionario CRLF sano NON viene segnalato",
  perseSuConfine('  "a.uno": "x",\r\n  "a.due": "y",\r\n').length === 0,
);

// ── 1. alfabeto ──────────────────────────────────────────────────────────────
// Chi scrive in cirillico, in greco o in nessuno dei due: un carattere fuori
// dal proprio alfabeto e' quasi sempre un'omografa entrata per sbaglio.
// ⚠️ 12/8 — RISCRITTA QUANDO SONO ENTRATE ARABO, CINESE, GIAPPONESE E COREANO.
// Prima c'erano tre regole e una quarta, `ALTRO`, che dichiarava errore
// QUALUNQUE carattere CJK, arabo o ebraico: giusto finche' le trentadue lingue
// erano tutte europee, sbagliato il giorno dopo. E aveva un buco proprio dove
// serviva: l'hangul coreano sta a U+AC00, **fuori** dall'intervallo di `ALTRO`,
// quindi il coreano non sarebbe stato guardato da nessuno.
// Adesso la regola e' una sola: ogni scrittura dichiara CHI puo' usarla.
const SCRITTURE = [
  { nome: "cirillico", re: /[\u0400-\u04FF]/, lingue: new Set(["be", "bg", "ru", "uk"]) },
  { nome: "greco", re: /[\u0370-\u03FF]/, lingue: new Set(["el"]) },
  { nome: "arabo", re: /[\u0600-\u06FF\u0750-\u077F]/, lingue: new Set(["ar"]) },
  { nome: "ebraico", re: /[\u0590-\u05FF]/, lingue: new Set() },
  { nome: "ideogrammi", re: /[\u3400-\u9FFF]/, lingue: new Set(["zh", "ja"]) },
  { nome: "kana", re: /[\u3040-\u30FF]/, lingue: new Set(["ja"]) },
  { nome: "hangul", re: /[\u1100-\u11FF\uAC00-\uD7AF]/, lingue: new Set(["ko"]) },
  { nome: "punteggiatura CJK", re: /[\u3000-\u303F]/, lingue: new Set(["zh", "ja", "ko"]) },
  // ⚠️ NIENTE regola sulla «larghezza piena» (U+FF01-FF60), ed e' una scelta
  // misurata: il progetto usa APPOSTA il piu' a larghezza piena «＋» come
  // simbolo dell'interfaccia (`filters.vignette.add`, `settings.guides.add*`),
  // e quel carattere sta in tutti i dizionari. Provata il 12/8: segnalava 96
  // righe legittime in 32 lingue, cioe' avrebbe bocciato una scelta voluta.
];

console.log("— 1) alfabeto —");
let alfabeto = 0;
const fuoriAlfabeto = (lang, v) =>
  SCRITTURE.some((s) => s.re.test(v) && !s.lingue.has(lang));
for (const [lang, d] of DIZ)
  for (const [k, v] of d)
    if (fuoriAlfabeto(lang, v)) {
      console.log(`   ${lang} · ${k} · «${v}»`);
      alfabeto++;
    }
console.log(`   ${alfabeto} righe segnalate`);
controllo("una «е» cirillica dentro una parola croata", fuoriAlfabeto("hr", "Makete".replace("e", "е")));
// ⚠️ I tre controlli qui sotto non sono teorici: i primi due sono errori che ho
// fatto DAVVERO il 12/8 scrivendo le home, e una sonda li ha presi prima del
// file. Il terzo guarda il verso opposto — una scrittura legittima non deve
// diventare rossa, o la sonda renderebbe impossibile la lingua che sorveglia.
controllo("un ideogramma cinese finito nel bulgaro", fuoriAlfabeto("bg", "които创 творят"));
controllo("una sillaba coreana finita nel bielorusso", fuoriAlfabeto("be", "з클 клопатам"));
controllo("il kana giapponese dentro il cinese", fuoriAlfabeto("zh", "テンプレート"));
controllo("l'arabo NON e' un errore in arabo", !fuoriAlfabeto("ar", "تصميم احترافي"));
controllo("l'hangul NON e' un errore in coreano", !fuoriAlfabeto("ko", "무료 디자인"));
controllo("gli ideogrammi NON sono un errore in giapponese", !fuoriAlfabeto("ja", "無料デザイン"));

// ── 2. inglese di ripiego che non combacia piu' ──────────────────────────────
const SOGLIA = 10;
console.log("\n— 2) inglese di ripiego rimasto indietro —");
const quante = (k, v) => {
  let n = 0;
  for (const d of DIZ.values()) if (d.get(k) === v) n++;
  return n;
};
const sospette = new Map();
for (const d of DIZ.values())
  for (const [k, v] of d) {
    const en = EN.get(k);
    if (en === undefined || v === en || sospette.has(k)) continue;
    if (quante(k, v) >= SOGLIA) sospette.set(k, v);
  }
for (const [k, v] of sospette)
  console.log(`   ${k} · in ${quante(k, v)} lingue «${v}» · inglese di oggi «${EN.get(k)}»`);
console.log(`   ${sospette.size} chiavi sospette (nomi propri e prestiti veri cadono qui dentro: si legge, non si corregge alla cieca)`);
{
  const finta = "__prova__";
  for (const d of DIZ.values()) d.set(finta, "copiato ovunque");
  EN.set(finta, "inglese cambiato dopo");
  controllo("una frase copiata in tutte le lingue e cambiata in inglese", quante(finta, "copiato ovunque") >= SOGLIA);
  for (const d of DIZ.values()) d.delete(finta);
  EN.delete(finta);
}

// ── 3. segnaposto ────────────────────────────────────────────────────────────
const segnaposti = (s) =>
  (s.replace(/\{\{[^{}]*\}\}/g, "").match(/\{[a-zA-Z][a-zA-Z0-9_]*\}/g) ?? []).sort().join(",");

console.log("\n— 3) segnaposto e valori vuoti —");
let persi = 0;
for (const [lang, d] of DIZ)
  for (const [k, v] of d) {
    if (!v.trim()) {
      console.log(`   ${lang} · ${k} · VUOTO`);
      persi++;
      continue;
    }
    const en = EN.get(k);
    if (en !== undefined && segnaposti(en) !== segnaposti(v)) {
      console.log(`   ${lang} · ${k} · inglese «${segnaposti(en) || "nessuno"}» ≠ traduzione «${segnaposti(v) || "nessuno"}»`);
      persi++;
    }
  }
console.log(`   ${persi} righe segnalate`);
controllo("un «{n}» perso in traduzione", segnaposti("{n} progetti") !== segnaposti("progetti"));

// ── 4. inglese di ripiego NUOVO ──────────────────────────────────────────────
// La misura 2 e' un indizio e lascia passare tutto. Questa e' un cancello:
// una stringa identica all'inglese e' un difetto, A MENO CHE la coppia
// (lingua, chiave) stia in `i18n-identita-legittime.json`.
//
// ── PERCHE' UN ELENCO E NON UNA REGOLA ──
// «PDF» resta «PDF», «Italiano» resta «Italiano», e in irlandese «gatto» si
// dice davvero «Cat». Nessuna regola distingue questi casi da una traduzione
// dimenticata: l'unica cosa onesta e' un elenco scritto, dove ogni riga e' una
// decisione presa da qualcuno.
//
// ⚠️ L'ELENCO NON E' STATO GENERATO DALLO STATO DI OGGI. Sarebbe stato verde
// per costruzione, e avrebbe congelato dentro il cancello proprio la
// regressione che il cancello deve prendere: il 10/8 dodici chiavi — le icone
// tecniche e `pro.success` — erano tornate in inglese in 25 lingue, e un elenco
// fotografato in quel momento le avrebbe dichiarate legittime per sempre.
// E' costruito dallo stato APPROVATO (`c9f224ef`) e riletto chiave per chiave:
// 210 chiavi, 1.482 coppie.
//
// Quando una chiave nuova e' davvero identica in una lingua, si aggiunge qui —
// una riga, e si vede nel diff.
console.log("\n— 4) inglese di ripiego nuovo —");
const percorsoElenco = join(
  dirname(fileURLToPath(import.meta.url)),
  "i18n-identita-legittime.json",
);
const legittime = JSON.parse(readFileSync(percorsoElenco, "utf8"));
const ammessa = (lang, k) => (legittime[k] ?? []).includes(lang);

// ── L'ELENCO CONTROLLA SE STESSO (10/8) ─────────────────────────────────────
// Un permesso che sopravvive alla sua chiave e' peggio di nessun permesso: e'
// un buco che nessuno vede. E' successo lo stesso giorno in cui l'elenco e'
// nato — le nove chiavi delle icone tecniche sono state cancellate un'ora dopo
// essere state tradotte, e le loro quattro autorizzazioni sono rimaste li',
// pronte a legittimare in anticipo una chiave futura con lo stesso nome.
// Quindi ogni riga dell'elenco deve reggere tre prove:
//  · la chiave esiste ancora in inglese;
//  · il codice lingua esiste davvero (un refuso «pr» al posto di «pt» sarebbe
//    un permesso che non serve a niente e non lo direbbe nessuno);
//  · la coppia e' ANCORA identica all'inglese — se qualcuno l'ha tradotta, il
//    permesso non serve piu' e va tolto, o resta a coprire un caso diverso da
//    quello per cui era stato dato.
let elenco = 0;
{
  const codici = new Set(DIZ.keys());
  for (const [k, langs] of Object.entries(legittime)) {
    if (!EN.has(k)) {
      console.log(`   ✖ ${k} · autorizzata ma non esiste piu' in inglese`);
      elenco++;
      continue;
    }
    for (const lang of langs) {
      if (!codici.has(lang)) {
        console.log(`   ✖ ${k} · «${lang}» non e' una lingua che esiste`);
        elenco++;
        continue;
      }
      const v = DIZ.get(lang).get(k);
      if (v !== EN.get(k))
        console.log(`   ✖ ${lang} · ${k} · autorizzata come identica, ma dice «${v}»`),
          elenco++;
    }
  }
}

let nuove = 0;
for (const [lang, d] of DIZ)
  for (const [k, v] of d) {
    const en = EN.get(k);
    if (en === undefined || v !== en || ammessa(lang, k)) continue;
    console.log(`   ${lang} · ${k} · «${v}» — identica all'inglese e non nell'elenco`);
    nuove++;
  }
console.log(`   ${nuove} righe segnalate · ${elenco} permessi dormienti nell'elenco`);
controllo(
  "una chiave identica all'inglese e fuori dall'elenco",
  !ammessa("ru", "__chiave_che_non_esiste__"),
);
// I tre controlli positivi dell'auto-validazione: si provano su un elenco
// finto, cosi' la prova non dipende da un difetto vero che oggi non c'e'.
{
  const codici = new Set(DIZ.keys());
  const finto = { "__chiave_sparita__": ["it"], "np.f.a4": ["zz"], "dash.home": ["ru"] };
  const visti = { sparita: false, lingua: false, tradotta: false };
  for (const [k, langs] of Object.entries(finto)) {
    if (!EN.has(k)) { visti.sparita = true; continue; }
    for (const lang of langs) {
      if (!codici.has(lang)) { visti.lingua = true; continue; }
      if (DIZ.get(lang).get(k) !== EN.get(k)) visti.tradotta = true;
    }
  }
  controllo("un permesso su una chiave sparita", visti.sparita);
  controllo("un permesso con un codice lingua inesistente", visti.lingua);
  controllo("un permesso su una coppia ormai tradotta", visti.tradotta);
}

// ── esito ────────────────────────────────────────────────────────────────────
console.log(
  `\n${confini + alfabeto + persi + nuove + elenco} difetti · ${sospette.size} sospetti da leggere · ${rotte} sonde rotte`,
);
if (rotte || confini || alfabeto || persi || nuove || elenco) process.exit(1);
