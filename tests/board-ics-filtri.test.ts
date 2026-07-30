// Prove del CALENDARIO e dei FILTRI della bacheca (30/7).
//
// Le regole di iCalendar si sbagliano in silenzio: un file con le righe troppo
// lunghe o con una virgola non protetta non da' errore — Google semplicemente
// «non riesce a importare il calendario», senza dire quale riga. E un filtro
// sbagliato non da' errore mai: da' una bacheca che sembra vuota.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  costruisciIcs,
  giornoDopo,
  giornoIcs,
  proteggiIcs,
  spezzaRiga,
} from "../src/features/board/board-ics";
import {
  FILTRO_VUOTO,
  commutaVoce,
  filtroSpento,
  passaFiltro,
  quanteNascoste,
} from "../src/features/board/board-filtri";

const ORA = new Date("2026-07-30T12:00:00Z").getTime();

// ═══ CALENDARIO ═══════════════════════════════════════════════════════════

test("virgole, punti e virgola e barre si proteggono", () => {
  assert.equal(proteggiIcs("a,b;c"), "a\\,b\\;c");
  assert.equal(proteggiIcs("a\\b"), "a\\\\b");
});

test("LA BARRA SI RADDOPPIA PER PRIMA", () => {
  // Invertendo l'ordine, le barre aggiunte proteggendo la virgola verrebbero
  // raddoppiate a loro volta: `a,b` diventerebbe `a\\,b`, che e' sbagliato.
  assert.equal(proteggiIcs("a\\,b"), "a\\\\\\,b");
});

test("gli a capo diventano `\\n` letterale, non righe nuove", () => {
  // Una riga nuova dentro un campo spezza il file: il parser legge la seconda
  // riga come una proprieta' che non esiste.
  assert.equal(proteggiIcs("a\nb"), "a\\nb");
  assert.equal(proteggiIcs("a\r\nb"), "a\\nb");
});

test("una riga corta non si tocca", () => {
  assert.equal(spezzaRiga("SUMMARY:ciao"), "SUMMARY:ciao");
});

test("una riga lunga si spezza, e le continuazioni cominciano con uno spazio", () => {
  const out = spezzaRiga("SUMMARY:" + "a".repeat(200));
  const righe = out.split("\r\n");
  assert.ok(righe.length > 1);
  for (const r of righe.slice(1)) assert.equal(r[0], " ");
});

test("SI CONTANO GLI OTTETTI, NON I CARATTERI", () => {
  // «à» occupa due byte in UTF-8: un file italiano supererebbe il limite pur
  // sembrando corto, e sarebbe rifiutato senza spiegazioni.
  const out = spezzaRiga("SUMMARY:" + "à".repeat(60));
  for (const r of out.split("\r\n")) {
    assert.ok(Buffer.from(r, "utf8").length <= 75, `${Buffer.from(r, "utf8").length} ottetti`);
  }
});

test("non si taglia mai a meta' di un carattere", () => {
  // Spezzare fra i due byte di «à» produce un file che non e' nemmeno UTF-8
  // valido, e nessun programma lo apre.
  const out = spezzaRiga("SUMMARY:" + "àèìòù".repeat(40));
  assert.ok(!out.includes("�"), "carattere rotto nel risultato");
  assert.equal(out.split("\r\n ").join(""), "SUMMARY:" + "àèìòù".repeat(40));
});

test("le date si convertono, e quelle finte no", () => {
  assert.equal(giornoIcs("2026-08-15"), "20260815");
  assert.equal(giornoIcs("boh"), null);
  assert.equal(giornoIcs("2026-8-15"), null);
});

test("LA FINE E' IL GIORNO DOPO: in iCalendar e' esclusiva", () => {
  // Con `DTEND` uguale a `DTSTART` l'evento dura zero e certi calendari non
  // lo disegnano affatto.
  assert.equal(giornoDopo("2026-08-15"), "20260816");
  assert.equal(giornoDopo("2026-08-31"), "20260901");
  assert.equal(giornoDopo("2026-12-31"), "20270101");
});

const scadenza = (extra = {}) => ({
  id: "c1",
  titolo: "Locandina",
  giorno: "2026-08-15",
  bacheca: "Campagna estate",
  ...extra,
});

test("il calendario ha la sua intestazione e la sua chiusura", () => {
  const ics = costruisciIcs([scadenza()], ORA);
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(ics.trimEnd().endsWith("END:VCALENDAR"));
  assert.ok(ics.includes("BEGIN:VEVENT"));
  assert.ok(ics.includes("SUMMARY:Locandina"));
});

test("le righe finiscono con CRLF, non con `\\n`", () => {
  const ics = costruisciIcs([scadenza()], ORA);
  assert.ok(!/[^\r]\n/.test(ics), "trovato un a capo senza ritorno a capo");
});

test("L'UID E' STABILE FRA DUE ESPORTAZIONI", () => {
  // Se cambiasse, chi ha un abbonamento vedrebbe l'evento cancellato e
  // ricreato a ogni aggiornamento — notifiche comprese.
  const a = costruisciIcs([scadenza()], ORA);
  const b = costruisciIcs([scadenza()], ORA + 86_400_000);
  const uid = (s: string) => /UID:(.+)/.exec(s)?.[1];
  assert.equal(uid(a), uid(b));
});

test("LE SCHEDE FATTE NON ENTRANO", () => {
  // Un calendario pieno di cose gia' fatte e' un calendario che si smette di
  // guardare.
  const ics = costruisciIcs([scadenza({ completata: true })], ORA);
  assert.ok(!ics.includes("BEGIN:VEVENT"));
});

test("una data non valida non produce un evento rotto: non lo produce affatto", () => {
  const ics = costruisciIcs([scadenza({ giorno: "boh" })], ORA);
  assert.ok(!ics.includes("BEGIN:VEVENT"));
  assert.ok(ics.includes("END:VCALENDAR"));
});

test("un titolo con una virgola non rompe il file", () => {
  const ics = costruisciIcs([scadenza({ titolo: "Locandina, versione 2" })], ORA);
  assert.ok(ics.includes("SUMMARY:Locandina\\, versione 2"));
});

// ═══ FILTRI ═══════════════════════════════════════════════════════════════

const carta = (extra = {}) => ({
  titolo: "Locandina concerto",
  descrizione: "",
  etichette: "",
  assegnati: "",
  scadenza: null as string | null,
  completata: false,
  ...extra,
});

test("un filtro vuoto non nasconde niente", () => {
  assert.equal(filtroSpento(FILTRO_VUOTO), true);
  assert.equal(passaFiltro(carta(), FILTRO_VUOTO, ORA), true);
});

test("un filtro con qualcosa dentro non e' spento", () => {
  assert.equal(filtroSpento({ ...FILTRO_VUOTO, testo: "a" }), false);
  assert.equal(filtroSpento({ ...FILTRO_VUOTO, etichette: ["rosso"] }), false);
  assert.equal(filtroSpento({ ...FILTRO_VUOTO, nascondiFatte: true }), false);
  // Solo spazi non conta: sarebbe una barra accesa che non filtra niente.
  assert.equal(filtroSpento({ ...FILTRO_VUOTO, testo: "   " }), true);
});

test("il testo si cerca anche nella descrizione", () => {
  // Il titolo di una scheda-progetto e' il nome del file; quello che uno
  // ricorda e' spesso quello che ha scritto dentro.
  const c = carta({ descrizione: "chiedere il logo al cliente" });
  assert.equal(passaFiltro(c, { ...FILTRO_VUOTO, testo: "logo" }, ORA), true);
  assert.equal(passaFiltro(c, { ...FILTRO_VUOTO, testo: "fattura" }, ORA), false);
});

test("la ricerca non guarda le maiuscole", () => {
  assert.equal(passaFiltro(carta(), { ...FILTRO_VUOTO, testo: "LOCANDINA" }, ORA), true);
});

test("LE ETICHETTE SONO IN OR FRA LORO", () => {
  // In AND darebbero quasi sempre zero risultati, e nessuno capirebbe perche'.
  const c = carta({ etichette: "rosso" });
  assert.equal(passaFiltro(c, { ...FILTRO_VUOTO, etichette: ["rosso", "blu"] }, ORA), true);
  assert.equal(passaFiltro(c, { ...FILTRO_VUOTO, etichette: ["blu"] }, ORA), false);
});

test("ma i criteri diversi sono in AND fra loro", () => {
  const c = carta({ etichette: "rosso", assegnati: "u1" });
  assert.equal(
    passaFiltro(c, { ...FILTRO_VUOTO, etichette: ["rosso"], persone: ["u1"] }, ORA),
    true,
  );
  assert.equal(
    passaFiltro(c, { ...FILTRO_VUOTO, etichette: ["rosso"], persone: ["u2"] }, ORA),
    false,
  );
});

test("«solo le mie» guarda gli assegnati", () => {
  assert.equal(
    passaFiltro(carta({ assegnati: "u1,u2" }), { ...FILTRO_VUOTO, persone: ["u2"] }, ORA),
    true,
  );
  assert.equal(passaFiltro(carta(), { ...FILTRO_VUOTO, persone: ["u1"] }, ORA), false);
});

test("«in scadenza» vuol dire PRESTO, non «ha una data»", () => {
  const fra = (g: number) =>
    new Date(ORA + g * 86_400_000).toISOString().slice(0, 10);
  const f = { ...FILTRO_VUOTO, soloScadenza: true };
  assert.equal(passaFiltro(carta({ scadenza: fra(-1) }), f, ORA), true, "scaduta");
  assert.equal(passaFiltro(carta({ scadenza: fra(2) }), f, ORA), true, "vicina");
  assert.equal(passaFiltro(carta({ scadenza: fra(20) }), f, ORA), false, "fra venti giorni");
  assert.equal(passaFiltro(carta(), f, ORA), false, "senza data");
});

test("«nascondi le fatte» vince su tutto il resto", () => {
  const c = carta({ completata: true, etichette: "rosso" });
  assert.equal(
    passaFiltro(c, { ...FILTRO_VUOTO, nascondiFatte: true, etichette: ["rosso"] }, ORA),
    false,
  );
});

test("si conta quante ne sta nascondendo", () => {
  // Il numero visibile e' cio' che impedisce di dimenticarsi il filtro acceso
  // e concludere che il lavoro e' sparito.
  const carte = [carta(), carta({ etichette: "rosso" }), carta({ etichette: "rosso" })];
  assert.equal(quanteNascoste(carte, { ...FILTRO_VUOTO, etichette: ["rosso"] }, ORA), 1);
  assert.equal(quanteNascoste(carte, FILTRO_VUOTO, ORA), 0);
});

test("commutare accende e spegne una voce", () => {
  assert.deepEqual(commutaVoce([], "x"), ["x"]);
  assert.deepEqual(commutaVoce(["x"], "x"), []);
  assert.deepEqual(commutaVoce(["x"], "y"), ["x", "y"]);
});
