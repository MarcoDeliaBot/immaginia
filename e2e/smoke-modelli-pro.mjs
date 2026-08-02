// ─────────────────────────────────────────────────────────────────────────────
// I MODELLI RISERVATI AGLI ABBONATI (2/8) — Marco: «vorrei assegnare i modelli
// solo agli utenti pro».
//
// ── PERCHÉ QUESTA PROVA ESISTE, E PERCHÉ È FATTA COSÌ ──
// Marco ricordava di averlo già chiesto, e aveva ragione: il badge PRO sulla
// scheda e il blocco nel pannello esistevano dal 21/7. Quello che non esisteva
// era il controllo dove conta. Misurato con una chiamata vera prima di toccare
// niente: `GET /api/projects/templates` rispondeva **401** senza sessione —
// giusto — e `GET /api/projects/templates/:id` rispondeva **200 con 23 KB di
// disegno**. Bastava l'id per prendersi il modello, abbonato o no.
//
// Quindi questa prova NON guarda il pannello: guarda la PORTA. Un badge si
// verifica con un mock e resta verde anche a porta spalancata — è esattamente
// com'era il 21/7. Qui si chiama l'API vera, senza cookie, e si pretende un
// rifiuto.
//
// ⚠️ E si guarda il CORPO, non solo il numero. È la regola pagata il 27/7 col
// proxy immagini: quando un endpoint ha più motivi per lo stesso stato, il
// numero da solo può essere quello giusto per il motivo sbagliato. Un 404
// «non esiste» e un 402 «non puoi» sono risposte diverse e vanno distinte.
//
// ── COSA QUESTA PROVA NON DIMOSTRA, DETTO CHIARO ──
// Non dimostra che un modello marcato Pro venga rifiutato a un utente NON
// abbonato: servirebbero un database con un modello Pro dentro e due sessioni
// diverse, e questa suite chiama il server vero senza sessione. Dimostra la
// cosa che si può dimostrare qui ed era rotta: che **le due porte** non sono
// più aperte a chi non ha una sessione. La regola pura — chi può usare il Pro —
// vive in `src/lib/server/abbonamento.ts`, ed è coperta dai test unitari in
// `tests/abbonamento.test.ts` — le due scorciatoie (beta aperta e allowlist)
// sono proprio quelle che, se il server non le conoscesse, farebbero mostrare
// al pannello un modello sbloccato che poi il server rifiuta.
//
// ⚠️ Qui NON c'è una verifica «il predefinito resta gratis»: con la sessione
// richiesta risponderebbe 401 esattamente come gli altri, cioè la stessa
// asserzione scritta due volte con due nomi diversi. Una verifica che ripete
// un'altra e ne prende il merito è peggio che non averla.
// ─────────────────────────────────────────────────────────────────────────────
import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (c, m) => (c ? pass(m) : fail(m));

/** Chiamata cruda, senza cookie: è il punto di vista di chi non è nessuno. */
const chiama = async (path) => {
  const r = await fetch(`${BASE_URL}${path}`, { redirect: "manual" });
  const testo = await r.text().catch(() => "");
  return { stato: r.status, testo };
};

try {
  console.log("\n— la porta dei modelli, senza sessione —");

  // 1) L'elenco era già chiuso. Si verifica lo stesso: è il termine di
  //    paragone che rende leggibile il punto 2, e se un giorno si aprisse
  //    sarebbe una regressione grossa quanto quella che stiamo chiudendo.
  const elenco = await chiama("/api/projects/templates");
  check(
    elenco.stato === 401,
    `l'elenco dei modelli chiede la sessione (HTTP ${elenco.stato})`,
  );

  // 2) ⚠️ IL DIFETTO VERO. Questo rispondeva 200 con il disegno completo.
  const singolo = await chiama("/api/projects/templates/builtin-mega-sale");
  check(
    singolo.stato === 401,
    `anche il DISEGNO del singolo modello la chiede (HTTP ${singolo.stato})`,
  );
  // La controprova che il rifiuto sia un rifiuto e non una pagina qualsiasi:
  // un 401 che restituisse il disegno sarebbe un 401 per finta.
  check(
    !singolo.testo.includes('"json"'),
    "e non si porta dietro il disegno nel corpo del rifiuto",
  );

  // 3) La seconda porta sulla stessa stanza: `from-template` non restituisce
  //    il disegno, lo COPIA in un progetto nuovo. Chiuderne una sola sarebbe
  //    servito a niente.
  const copia = await fetch(`${BASE_URL}/api/projects/from-template`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ templateId: "builtin-mega-sale" }),
    redirect: "manual",
  });
  check(
    copia.status === 401,
    `e nemmeno si può COPIARE un modello senza sessione (HTTP ${copia.status})`,
  );

} catch (e) {
  fail(`eccezione: ${e.message}`);
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:\n - " + ko.join("\n - "));
  process.exit(1);
}
