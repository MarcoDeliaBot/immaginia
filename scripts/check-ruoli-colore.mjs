#!/usr/bin/env node
// ==========================================================================
// IL CANCELLO DEI RUOLI DEL COLORE  —  «i gemelli»
// ==========================================================================
// Cerca le righe dove il token del tema e' GIUSTO NEI PIXEL ma SBAGLIATO NEL
// RUOLO: un token che nomina un TESTO messo a fare da fondo o da bordo,
// oppure un token di SUPERFICIE messo a fare da testo.
//
// Perche' esiste. Il 22/8 cinque righe di questa famiglia sono state trovate
// e riparate A MANO, in due cacce:
//   quest-panel.tsx     bg-primary-foreground   -> bg-card
//   editor-onboarding   border-primary-foreground/50 -> border-border
//   timeline.tsx        hover:bg-primary-foreground/70 -> hover:bg-foreground/10
//   help-assistant ×2   hover:bg-primary-foreground/70 -> hover:bg-accent
// Su quell'ultima, di notte, il velo bianco al 70% ribaltava una clip scura
// in chiara e lasciava sopra un testo quasi bianco: contrasto 1,67.
// Nessuna delle cinque si vedeva di giorno, perche' di giorno il token
// bianco e il fondo bianco coincidono. Due cacce a mano non impediscono alla
// sesta riga di nascere domani: questo file e' la caccia diventata regola.
//
// Si lancia con:   npm run test:ruoli-colore
// Esce 1 se trova una riga non dichiarata. E' un cancello vero, non una
// segnalazione: il difetto che cerca e' invisibile finche' non lo si accende.
//
// ⚠️ NON conta niente che conti gia' `check-grafica.mjs`. Quello misura i
// colori scritti a mano (`bg-white`, `#rrggbb`); qui i colori sono TUTTI del
// tema — e' il mestiere che gli si fa fare a essere sbagliato. Sono due
// famiglie diverse, e i due numeri non si toccano.
// ==========================================================================
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const SORGENTE = join(RADICE, 'src');
const TEMA = join(RADICE, 'src', 'app', 'globals.css');
const ECCEZIONI = join(RADICE, 'scripts', 'ruoli-colore-eccezioni.json');

// ── I posti in cui un colore fa da SUPERFICIE o da BORDO ──────────────────
// `text-` non c'e' apposta: quello e' il posto giusto per un token di testo.
const POSTI_SUPERFICIE = [
  'bg', 'border', 'ring', 'divide', 'outline', 'shadow',
  'fill', 'stroke', 'from', 'via', 'to',
];

// ── I token che NON sono superfici, anche se non nominano un testo ────────
// Ognuno con il motivo, perche' un elenco muto non si sa piu' rileggere.
const NON_SUPERFICI = {
  foreground: "e' l'inchiostro del tema, non una superficie: `text-foreground` e' il suo posto giusto",
  primary: "e' il viola del marchio, un accento: come inchiostro ha gia' il suo token, `marchio-testo` (X14), e quella e' una decisione presa altrove",
  destructive: "e' il rosso dell'errore: per mestiere fa sia il fondo sia la scritta, in tutti e due i temi",
  ring: "e' l'anello del fuoco della tastiera, non una superficie",
  scintilla: 'e\' una tinta d\'accento (ambra), non un gradino di superficie',
  fucsia: 'e\' una tinta d\'accento, non un gradino di superficie',
};

// ==========================================================================
// 1. I token del tema, letti dal CSS invece che scritti a mano qui
// ==========================================================================
// Cosi' la regola non invecchia: se domani `--primary-foreground` imparasse a
// seguire il tema, questo cancello smetterebbe da solo di segnalarlo; e un
// token di testo NUOVO e fisso entrerebbe nella famiglia senza che nessuno
// debba ricordarsene.
function chiarezza(valore) {
  const v = valore.trim();
  const hsl = v.match(/^-?[\d.]+\s+[\d.]+%\s+([\d.]+)%$/);
  if (hsl) return Number(hsl[1]);
  const hex = v.match(/^#([0-9a-fA-F]{6})$/);
  if (hex) {
    const n = parseInt(hex[1], 16);
    const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    return ((Math.max(r, g, b) + Math.min(r, g, b)) / 2) * 100;
  }
  return null;
}

function eColore(valore) {
  return chiarezza(valore) !== null;
}

function leggiTema() {
  const css = readFileSync(TEMA, 'utf8');
  function blocco(selettore) {
    const i = css.indexOf(selettore);
    if (i < 0) return {};
    const apre = css.indexOf('{', i);
    let liv = 0, fine = apre;
    for (let k = apre; k < css.length; k += 1) {
      if (css[k] === '{') liv += 1;
      else if (css[k] === '}') { liv -= 1; if (liv === 0) { fine = k; break; } }
    }
    const dentro = css.slice(apre, fine);
    const fuori = {};
    for (const m of dentro.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) fuori[m[1]] = m[2].trim();
    return fuori;
  }
  return { chiaro: blocco(':root'), scuro: blocco('.dark') };
}

// Un token «nomina un testo» se si chiama `foreground`, finisce per
// `-foreground`, comincia per `su-` (l'idioma italiano: «su-palcoscenico» =
// cio' che sta SOPRA quella superficie) o finisce per `-testo`.
function nominaUnTesto(nome) {
  return nome === 'foreground' || nome.endsWith('-foreground')
      || nome.startsWith('su-') || nome.endsWith('-testo');
}

// «Non segue il tema» = di giorno e di notte e' praticamente lo stesso colore.
// Tre modi di esserlo: non ha una versione notturna; le due sono identiche;
// le due sono entrambe quasi-bianche (o entrambe quasi-nere).
function nonSegueIlTema(chiaro, scuro) {
  if (chiaro === undefined) return false;
  if (scuro === undefined) return { perche: 'non ha una versione notturna' };
  if (chiaro === scuro) return { perche: 'identico di giorno e di notte' };
  const a = chiarezza(chiaro), b = chiarezza(scuro);
  if (a === null || b === null) return false;
  if (a >= 90 && b >= 90) return { perche: 'quasi bianco in tutti e due i temi' };
  if (a <= 10 && b <= 10) return { perche: 'quasi nero in tutti e due i temi' };
  return false;
}

function famiglie() {
  const { chiaro, scuro } = leggiTema();
  const testiFissi = {};   // token di TESTO che non seguono il tema
  const superfici = {};    // token di SUPERFICIE
  for (const [nome, valore] of Object.entries(chiaro)) {
    if (!eColore(valore)) continue;
    if (nominaUnTesto(nome)) {
      const esito = nonSegueIlTema(valore, scuro[nome]);
      if (esito) testiFissi[nome] = esito.perche;
    } else if (!NON_SUPERFICI[nome]) {
      superfici[nome] = true;
    }
  }
  return { testiFissi, superfici };
}

// ==========================================================================
// 2. I commenti non sono codice
// ==========================================================================
// ⚠️ Senza questo passaggio il cancello segnalerebbe le sue stesse prove: le
// cinque righe riparate il 22/8 portano tutte un commento che CITA la classe
// vecchia («bg-card, non bg-primary-foreground»). Un cancello che accusa la
// spiegazione della riparazione e' un cancello che verra' spento.
// Le stringhe restano intatte — le classi vivono li' dentro — e i commenti
// diventano spazi, cosi' i numeri di riga non si spostano.
function spegniICommenti(testo) {
  const out = testo.split('');
  let i = 0;
  const n = testo.length;
  let dentro = null; // "'", '"', '`'
  while (i < n) {
    const c = testo[i], d = testo[i + 1];
    if (dentro) {
      if (c === '\\') { i += 2; continue; }
      if (c === dentro) dentro = null;
      i += 1;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { dentro = c; i += 1; continue; }
    if (c === '/' && d === '/') {
      while (i < n && testo[i] !== '\n') { out[i] = ' '; i += 1; }
      continue;
    }
    if (c === '/' && d === '*') {
      while (i < n && !(testo[i] === '*' && testo[i + 1] === '/')) {
        if (testo[i] !== '\n') out[i] = ' ';
        i += 1;
      }
      out[i] = ' '; out[i + 1] = ' ';
      i += 2;
      continue;
    }
    i += 1;
  }
  return out.join('');
}

// ==========================================================================
// 3. La scansione
// ==========================================================================
function raccogli(cartella, trovati = []) {
  let voci;
  try { voci = readdirSync(cartella, { withFileTypes: true }); } catch { return trovati; }
  for (const v of voci) {
    if (v.name === 'node_modules' || v.name.startsWith('.')) continue;
    const pieno = join(cartella, v.name);
    if (v.isDirectory()) raccogli(pieno, trovati);
    else if (/\.tsx?$/.test(v.name)) trovati.push(pieno);
  }
  return trovati;
}

// ⚠️ Torna TUTTE le posizioni, non un si'/no. La prima versione di questa
// funzione rispondeva `true` o `false` e contava una riga sola anche quando
// la stessa classe compariva due volte: bastava aggiungere l'occorrenza
// nuova ACCANTO a una gia' dichiarata per passare sotto il tetto senza che
// nessuno se ne accorgesse. Provato, e infatti non faceva rosso.
function cerca(riga, classe) {
  // Le varianti (`hover:`, `dark:`, `sm:`, `group-hover:`) e le opacita'
  // (`/10`, `/[0.03]`) passano da sole: ne' `:` ne' `/` sono in [-\w].
  const re = new RegExp('(?<![-\\w])' + classe.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![-\\w])', 'g');
  return [...riga.matchAll(re)].map((m) => m.index);
}

// Il frammento di classe attorno al punto trovato: serve alla regola
// derivata della pastiglia invertita. E' la stringa fra apici in cui sta la
// classe, oppure la riga intera se non si riesce a isolarla.
function frammento(riga, pos) {
  if (pos < 0) return riga;
  let a = pos, b = pos;
  while (a > 0 && !'"\'`'.includes(riga[a - 1])) a -= 1;
  while (b < riga.length && !'"\'`'.includes(riga[b])) b += 1;
  return riga.slice(a, b);
}

function scansiona() {
  const { testiFissi, superfici } = famiglie();
  const trovate = [];
  for (const percorso of raccogli(SORGENTE)) {
    const rel = relative(RADICE, percorso).split('\\').join('/');
    let testo;
    try { testo = readFileSync(percorso, 'utf8'); } catch { continue; }
    const righe = spegniICommenti(testo).split('\n');
    righe.forEach((riga, k) => {
      // passata A — un token di TESTO fisso messo a fare da fondo o da bordo
      for (const token of Object.keys(testiFissi)) {
        for (const posto of POSTI_SUPERFICIE) {
          const classe = posto + '-' + token;
          for (const pos of cerca(riga, classe)) {
            trovate.push({
              file: rel, riga: k + 1, classe, verso: 'A',
              spiega: 'il token `--' + token + '` nomina un TESTO ed e\' ' + testiFissi[token]
                    + ': qui fa da superficie, e una superficie che non segue il tema di notte si ribalta',
              frammento: frammento(riga, pos), testoRiga: riga.trim(),
            });
          }
        }
      }
      // passata B — un token di SUPERFICIE messo a fare da testo
      for (const token of Object.keys(superfici)) {
        const classe = 'text-' + token;
        for (const pos of cerca(riga, classe)) {
          trovate.push({
            file: rel, riga: k + 1, classe, verso: 'B',
            spiega: 'il token `--' + token + '` nomina una SUPERFICIE: qui fa da inchiostro',
            frammento: frammento(riga, pos), testoRiga: riga.trim(),
          });
        }
      }
    });
  }
  return { trovate, testiFissi, superfici };
}

// ==========================================================================
// 4. Le esenzioni DERIVATE — quelle che il cancello si calcola da solo
// ==========================================================================
// Una regola derivata vale piu' di una riga in un elenco, perche' non
// invecchia e non va aggiornata: se il motivo sparisce, sparisce l'esenzione.
const DERIVATE = [
  {
    id: 'pastiglia-invertita',
    motivo: 'la pastiglia invertita: `text-background` sopra `bg-foreground` nello stesso '
          + 'frammento di classe. E\' l\'inverso esatto del tema, e si inverte con lui in '
          + 'tutti e due i versi — il ruolo e\' corretto per costruzione.',
    vale: (t) => t.verso === 'B' && t.classe === 'text-background'
              && /(?<![-\w])bg-foreground(?![-\w])/.test(t.frammento),
  },
];

// ==========================================================================
// 5. L'avvio
// ==========================================================================
function principale() {
  const { trovate, testiFissi, superfici } = scansiona();

  let dichiarate = { nota: '', eccezioni: [] };
  if (existsSync(ECCEZIONI)) dichiarate = JSON.parse(readFileSync(ECCEZIONI, 'utf8'));

  const conteggi = new Map();  // "id|file" -> quante
  const premesseRotte = [];
  const rosse = [];
  const perDerivata = new Map();

  for (const t of trovate) {
    const derivata = DERIVATE.find((d) => d.vale(t));
    if (derivata) {
      perDerivata.set(derivata.id, (perDerivata.get(derivata.id) || 0) + 1);
      continue;
    }
    const ecc = dichiarate.eccezioni.find(
      (e) => e.classi.includes(t.classe) && Object.hasOwn(e.file, t.file),
    );
    if (!ecc) { rosse.push(t); continue; }
    // La premessa: la ragione dell'eccezione deve essere ANCORA VERA nel
    // codice. Se sparisce il fondo nero fisso, l'eccezione non vale piu' —
    // e il cancello lo dice, invece di continuare a coprire la riga.
    const dove = join(RADICE, ecc.premessaFile || t.file);
    let vera = false;
    try { vera = readFileSync(dove, 'utf8').includes(ecc.premessa); } catch { vera = false; }
    if (!vera) {
      premesseRotte.push({ ...t, id: ecc.id, premessa: ecc.premessa, dove: ecc.premessaFile || t.file });
      continue;
    }
    const chiave = ecc.id + '|' + t.file;
    conteggi.set(chiave, (conteggi.get(chiave) || 0) + 1);
  }

  const tettiSforati = [];
  const tettiAbbassabili = [];
  const scadute = [];
  for (const e of dichiarate.eccezioni) {
    for (const [file, tetto] of Object.entries(e.file)) {
      const quante = conteggi.get(e.id + '|' + file) || 0;
      if (quante > tetto) tettiSforati.push({ id: e.id, file, tetto, quante, motivo: e.motivo });
      else if (quante < tetto) tettiAbbassabili.push({ id: e.id, file, tetto, quante });
    }
  }
  for (const e of dichiarate.eccezioni) {
    const viste = Object.keys(e.file).filter((f) => (conteggi.get(e.id + '|' + f) || 0) > 0);
    if (viste.length === 0) scadute.push(e.id);
  }

  // ── il tabulato ──────────────────────────────────────────────────────────
  console.log('');
  console.log('=========================================================');
  console.log(' I RUOLI DEL COLORE - i gemelli');
  console.log('=========================================================');
  console.log('');
  console.log(' Cerco un token che nomina un TESTO messo a fare da fondo o');
  console.log(' da bordo, e un token di SUPERFICIE messo a fare da testo.');
  console.log('');
  console.log(' i token di TESTO che NON seguono il tema (letti da globals.css):');
  for (const [n, perche] of Object.entries(testiFissi)) {
    console.log('   --' + n.padEnd(24) + perche);
  }
  console.log('');
  console.log(' i token di SUPERFICIE che cerco come inchiostro:');
  console.log('   ' + Object.keys(superfici).join('  '));
  console.log('');
  console.log(' fuori dalla famiglia apposta, e perche\':');
  for (const [n, perche] of Object.entries(NON_SUPERFICI)) {
    console.log('   --' + n.padEnd(14) + perche);
  }
  console.log('');
  console.log(' righe guardate: ' + trovate.length + ' occorrenze della famiglia in tutto src/');
  console.log('');

  console.log(' ESENTI PER COSTRUZIONE (il cancello se lo calcola da solo):');
  for (const d of DERIVATE) {
    console.log('   ' + String(perDerivata.get(d.id) || 0).padStart(4) + '  ' + d.id + ' — ' + d.motivo);
  }
  console.log('');

  const totaleDichiarate = [...conteggi.values()].reduce((a, b) => a + b, 0);
  console.log(' ESENTI PERCHE\' DICHIARATE (' + totaleDichiarate + ' righe, ' + dichiarate.eccezioni.length + ' motivi):');
  for (const e of dichiarate.eccezioni) {
    const quante = Object.keys(e.file).reduce((a, f) => a + (conteggi.get(e.id + '|' + f) || 0), 0);
    console.log('   ' + String(quante).padStart(4) + '  ' + e.id);
    console.log('         motivo:   ' + e.motivo);
    console.log('         premessa: deve esistere ' + JSON.stringify(e.premessa)
      + (e.premessaFile ? ' in ' + e.premessaFile : ' nel file stesso'));
  }
  console.log('');

  if (tettiAbbassabili.length > 0) {
    console.log(' TETTI CHE SI POSSONO ABBASSARE (righe sparite, il tetto no):');
    for (const t of tettiAbbassabili) {
      console.log('   ' + t.file + ' [' + t.id + ']: dichiarate ' + t.tetto + ', trovate ' + t.quante);
    }
    console.log('   Non fa rosso: una riga in meno non e\' un difetto. Ma il tetto');
    console.log('   va abbassato in scripts/ruoli-colore-eccezioni.json.');
    console.log('');
  }
  if (scadute.length > 0) {
    console.log(' ECCEZIONI SCADUTE (nessuna riga le usa piu\', si possono togliere):');
    for (const id of scadute) console.log('   ' + id);
    console.log('');
  }

  let rosso = false;

  if (rosse.length > 0) {
    rosso = true;
    console.log(' ✗ RUOLO SBAGLIATO — ' + rosse.length + ' riga/e non dichiarata/e:');
    console.log('');
    for (const t of rosse) {
      console.log('   ' + t.file + ':' + t.riga);
      console.log('     classe:  ' + t.classe);
      console.log('     perche\': ' + t.spiega);
      console.log('     riga:    ' + t.testoRiga.slice(0, 120));
      console.log('');
    }
  }

  if (premesseRotte.length > 0) {
    rosso = true;
    console.log(' ✗ ECCEZIONE SENZA PIU\' LA SUA PREMESSA — ' + premesseRotte.length + ' riga/e:');
    console.log('');
    for (const t of premesseRotte) {
      console.log('   ' + t.file + ':' + t.riga + '  [' + t.id + ']');
      console.log('     l\'eccezione valeva perche\' ' + JSON.stringify(t.premessa) + ' stava in ' + t.dove + '.');
      console.log('     Adesso non c\'e\' piu\': o torna la premessa, o la riga va guardata.');
      console.log('');
    }
  }

  if (tettiSforati.length > 0) {
    rosso = true;
    console.log(' ✗ RIGHE NUOVE IN UN FILE GIA\' DICHIARATO — ' + tettiSforati.length + ' tetto/i sforato/i:');
    console.log('');
    for (const t of tettiSforati) {
      console.log('   ' + t.file + ' [' + t.id + ']: dichiarate ' + t.tetto + ', trovate ' + t.quante);
      console.log('     Il motivo dichiarato e\': ' + t.motivo);
      console.log('     Vale anche per la riga nuova? Se si\', alza il tetto e scrivilo.');
      console.log('     Se no, e\' un difetto: il fondo sotto quella riga non e\' quello.');
      console.log('');
    }
  }

  console.log('=========================================================');
  if (rosso) {
    console.log(' ROSSO. Una riga di questa famiglia non si vede di giorno:');
    console.log(' il token bianco e il fondo bianco coincidono. Si vede di');
    console.log(' NOTTE, e li\' il contrasto scende sotto 2.');
    console.log('');
    console.log(' Le tre uscite, in ordine:');
    console.log('   1. e\' un difetto -> si cambia il token con quello del ruolo giusto');
    console.log('      (un velo d\'inchiostro e\' `bg-foreground/10`; la superficie di');
    console.log('       cio\' che si punta e\' `bg-accent`; una carta e\' `bg-card`)');
    console.log('   2. i pixel sono giusti e il nome e\' in prestito, perche\' sotto c\'e\'');
    console.log('      un fondo scuro FISSO -> si dichiara in');
    console.log('      scripts/ruoli-colore-eccezioni.json, col motivo E la premessa');
    console.log('   3. e\' un falso positivo -> stessa cosa, dichiarato col suo motivo');
    console.log('');
    console.log(' Quello che NON si fa: togliere il token dalla famiglia per far');
    console.log(' sparire il numero. La famiglia si legge da globals.css apposta.');
    console.log('=========================================================');
    console.log('');
    process.exitCode = 1;
    return;
  }
  console.log(' VERDE. Nessuna riga con il ruolo sbagliato.');
  console.log(' ' + totaleDichiarate + ' righe esenti perche\' dichiarate, '
    + [...perDerivata.values()].reduce((a, b) => a + b, 0) + ' esenti per costruzione.');
  console.log('=========================================================');
  console.log('');
}

try {
  principale();
} catch (errore) {
  console.log('');
  console.log(' ✗ il cancello dei ruoli non e\' riuscito a girare: ' + (errore && errore.stack));
  console.log(' Una sonda che non gira non e\' un verde: esco 1.');
  console.log('');
  process.exitCode = 1;
}
