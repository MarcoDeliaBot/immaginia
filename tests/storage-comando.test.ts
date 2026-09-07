import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { TETTI } from "../src/features/storage/prenotazione-logica";

// ─────────────────────────────────────────────────────────────────────────────
// IL COMANDO CHE APRE E CHIUDE IL TETTO (8/8 sera)
//
// ⚠️ Perche' esiste: il tetto era stato spinto in produzione CHIUSO e senza
// nessun modo di aprirlo — nessuna rotta, nessun pulsante. L'unica via era una
// riga di SQL a mano sul database. Una porta che si chiude e non si riapre non
// e' prudenza, e' un guasto, ed e' stato mio.
//
// Le prove sui RIFIUTI sono vere, non letture del sorgente: quei controlli
// scattano prima di toccare il database, quindi girano anche su una macchina
// che il database non ce l'ha.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const ROTTE = leggi("../src/app/api/[[...route]]/maintenance.ts");
const PANNELLO = leggi("../src/app/admin/admin-storage-panel.tsx");
const SEZIONE = leggi("../src/app/admin/admin-maintenance-section.tsx");
const COMANDO = leggi("../src/lib/server/storage-tetto-comando.ts");

const GB = 1024 * 1024 * 1024;

// ── I RIFIUTI, PROVATI DAVVERO ─────────────────────────────────────────────

test("aprire con un numero non valido viene rifiutato", async () => {
  const { apriLeScritture } = await import("../src/lib/server/storage-tetto-comando");
  for (const n of [-1, -0.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    const e = await apriLeScritture(n);
    assert.equal(e.ok, false, `${n} non e' stato rifiutato`);
  }
});

test("aprire dichiarando piu' dell'intera franchigia gratuita viene rifiutato", async () => {
  // ⚠️ Oltre 10 GB non e' un bucket pieno: e' un dito storto sulla tastiera.
  const { apriLeScritture } = await import("../src/lib/server/storage-tetto-comando");
  const e = await apriLeScritture(11 * GB);
  assert.equal(e.ok, false);
  assert.match(String(e.errore), /10 GB/);
});

test("aprire dichiarando piu' del tetto viene rifiutato, e si dice perche'", async () => {
  // Aprire cosi' rifiuterebbe ogni scrittura al primo tentativo: meglio dirlo
  // adesso che lasciar scoprire un prodotto che non carica piu' niente.
  const { apriLeScritture } = await import("../src/lib/server/storage-tetto-comando");
  const e = await apriLeScritture(TETTI.BYTE_GLOBALE + 1);
  assert.equal(e.ok, false);
  assert.match(String(e.errore), /tetto/i);
});

test("zero e' un valore legittimo: non viene rifiutato dai controlli", async () => {
  // ⚠️ «Il bucket e' vuoto» e' un'affermazione possibile e va accettata. Cio'
  // che non deve esistere e' il modo di aprire SENZA affermare niente — e
  // quello lo impedisce la rotta, provato qui sotto.
  const { apriLeScritture } = await import("../src/lib/server/storage-tetto-comando");
  const e = await apriLeScritture(0);
  // Senza database la scrittura fallisce, ma NON per un rifiuto di validita'.
  if (!e.ok) assert.doesNotMatch(String(e.errore), /non e' valido|10 GB|tetto e'/);
});

// ── LA ROTTA ───────────────────────────────────────────────────────────────

/** Il corpo di uno dei due gestori, dal nome fino alla graffa che lo chiude. */
const gestore = (nome: string) => {
  const i = ROTTE.indexOf(`const ${nome} = async (c: Ctx)`);
  assert.ok(i > 0, `il gestore ${nome} non esiste`);
  return ROTTE.slice(i, ROTTE.indexOf("\n};", i));
};

test("aprire senza dichiarare i byte e' rifiutato dalla rotta", () => {
  const corpo = gestore("comandaStorage");
  assert.match(corpo, /typeof corpo\.byteGiaOccupati !== "number"/);
  assert.match(corpo, /400/);
  // ⚠️ E il rifiuto deve arrivare PRIMA di aprire, non dopo.
  assert.ok(
    corpo.indexOf('byteGiaOccupati !== "number"') < corpo.indexOf("apriLeScritture"),
    "il controllo sul numero viene dopo l'apertura",
  );
});

test("il comando e' in POST, la lettura in GET", () => {
  // Una rotta che cambia se il prodotto puo' scrivere su un servizio a pagamento
  // non puo' stare in GET: la esegue da sola l'anteprima di un link in una chat.
  assert.match(ROTTE, /\.get\("\/storage-tetto"/);
  assert.match(ROTTE, /\.post\(\s*"\/storage-tetto"/);
  // ⚠️ `[\s\S]` e non `.` con la bandiera `s`: quella bandiera pretende un
  // bersaglio piu' recente di quello configurato qui, e il typecheck la boccia
  // — mentre le prove girerebbero verdi lo stesso.
  assert.doesNotMatch(senzaCommenti(ROTTE), /\.get\("\/storage-tetto"[\s\S]{0,400}apriLeScritture/);
});

test("entrambe le rotte sono riservate al superuser", () => {
  // ⚠️ Il controllo sta nei GESTORI, non accanto alla dichiarazione della
  // rotta: cercarlo li' darebbe verde solo per come e' formattato il file.
  for (const nome of ["statoStorage", "comandaStorage"]) {
    assert.match(gestore(nome), /allowAdminSuper\(c\)/, `${nome} non controlla il permesso`);
  }
  // E le due rotte devono puntare proprio a quei gestori.
  assert.match(ROTTE, /\.get\("\/storage-tetto", statoStorage\)/);
  assert.match(ROTTE, /\.post\("\/storage-tetto", comandaStorage\)/);
});

test("la rotta che comanda pretende di sapere se aprire o chiudere", () => {
  // Un corpo vuoto non deve valere «chiudi» ne' «apri»: deve valere rifiuto.
  // 157: la stessa pretesa, nello schema zod (un corpo senza  booleano è rifiuto).
  assert.match(ROTTE, /apri: z\.boolean\(\)/);
  assert.match(ROTTE, /400/);
});

// ── IL RIQUADRO ────────────────────────────────────────────────────────────

test("il riquadro e' montato nel pannello, subito dopo la migrazione", () => {
  // ⚠️ Chi ha appena migrato deve trovare qui il modo di aprire, senza cercarlo:
  // le tabelle del tetto nascono con le scritture chiuse.
  assert.match(SEZIONE, /<AdminStoragePanel adminKey=\{adminKey\} \/>/);
  const migrazione = SEZIONE.indexOf("<AdminMigratePanel");
  const nostro = SEZIONE.indexOf("<AdminStoragePanel");
  const cestino = SEZIONE.indexOf("<AdminCestinoPanel");
  assert.ok(migrazione < nostro && nostro < cestino, "il riquadro e' nel posto sbagliato");
});

test("il campo del numero non fa ingrandire la pagina su iPhone", () => {
  // Sotto i 16px Safari zooma da solo quando il campo prende il fuoco.
  const i = PANNELLO.indexOf("<input");
  const campo = PANNELLO.slice(i, i + 600);
  assert.match(campo, /text-\[16px\]/);
});

test("i colori vengono TUTTI dal tema: nessun esadecimale, nessun var() a mano", () => {
  // ⚠️ Un token inventato non da' errore: produce un bordo invisibile. I nomi
  // veri stanno nella configurazione di Tailwind, e si usano quelli.
  assert.doesNotMatch(PANNELLO, /#[0-9a-fA-F]{3,8}\b/, "c'e' un colore scritto a mano");
  assert.doesNotMatch(PANNELLO, /var\(--adm-/, "c'e' un token usato a mano invece di una classe");
});

test("il riquadro dice quando NON sa, invece di mostrare zeri", () => {
  // «Zero» e «non lo so» si somigliano su uno schermo e vogliono dire cose
  // opposte: un pannello a zero verrebbe letto come «tutto a posto».
  assert.match(PANNELLO, /stato && !stato\.ok/);
  assert.match(PANNELLO, /stato\.errore \?\?/);
});

test("chiudere non chiede niente, aprire chiede il numero", () => {
  // Nel momento in cui qualcosa va storto, il gesto giusto dev'essere anche il
  // piu' facile.
  assert.match(COMANDO, /export const chiudiLeScritture = async \(\): Promise/);
  assert.match(COMANDO, /export const apriLeScritture = async \(\s*byteGiaOccupati: number/);
});

test("aprire marca la data della dichiarazione", () => {
  // Da quel momento il totale non e' piu' una supposizione ma un'affermazione
  // datata, e il riquadro la mostra.
  assert.match(COMANDO, /"riconciliato_il" = now\(\)/);
  assert.match(PANNELLO, /riconciliatoIl/);
});
