import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 163 — LA SCALA DEI RUOLI E GLI OBBLIGHI EUROPEI, PROVATI.
//
//   1. SEPARAZIONE DAI SOLDI: moderatore e revisore non compariscono nella
//      tavola del pannello (ruoloApreIlPannello = admin|superuser), quindi la
//      rotta finanziaria /admin/abbonamenti — che passa da allowAdminRead —
//      li lascia fuori. Verificato sulla tavola PURA di admin-auth.
//   2. MOTIVAZIONE SCRITTA OBBLIGATORIA: la misura del moderatore senza
//      motivazione (o sotto i 20 caratteri dichiarati) è 422.
//   3. RICORSO: chi è moderato scrive il suo, ≥ 30 caratteri, ed entra nel
//      REGISTRO APPEND-ONLY come riga `ricorso` (i pezzî del registro sono
//      iniettati: il finto registro cattura esattamente cosa entra).
//   4. RIESAME DI UN'ALTRA PERSONA: chi ha firmato la sanzione non può
//      chiudere il ricorso (403); il revisore accolge con una `riabilita`
//      scritta nel registro — mai una cancellazione.
//
// Le dipendenze della rotta sono INIETTATE (il rito della 125): il finto
// registro cattura le righe e risponde con l'ultima sanzione.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("SEPARAZIONE DAI SOLDI: moderatore e revisore restano fuori dal pannello e dalle rotte finanziarie", async () => {
  const auth = await import("../src/lib/server/admin-auth");
  for (const ruolo of ["moderatore", "revisore"]) {
    assert.equal(auth.ruoloModeraContenuti(ruolo), true, `${ruolo} modera i contenuti`);
    assert.equal(auth.ruoloApreIlPannello(ruolo), false, `${ruolo} NON apre il pannello`);
    assert.equal(auth.ruoloCambiaIRuoli(ruolo), false, `${ruolo} NON cambia i ruoli`);
    assert.equal(
      auth.puoEntrareNelPannello(ruolo, false, true),
      false,
      `${ruolo} resta fuori anche con il trono occupato`,
    );
  }
  // la rotta finanziaria passa dalla stessa tavola: chiude i nuovi ruoli per costruzione
  const adminRotte = LEGGI("src/app/api/[[...route]]/admin.ts");
  const dove = adminRotte.indexOf('"/abbonamenti"');
  assert.ok(dove > 0, "la rotta degli abbonamenti esiste");
  const blocco = adminRotte.slice(dove, dove + 300);
  assert.ok(blocco.includes("await allow(c)"), "/admin/abbonamenti passa da allowAdminRead");
});

test("il ciclo completo: motivazione obbligatoria, ricorso nel registro, esito di un'altra persona", async () => {
  const { creaRottaModerazioneRicorso } = await import(
    "../src/app/api/[[...route]]/moderazione-ricorso"
  );

  // ── il registro finto: APPEND-ONLY, cattura le righe e tiene l'ultima sanzione
  const registro: { azione: string; motivo: string; attoreId: string | null }[] = [
    { azione: "limita", motivo: "spam ripetuto nei commenti", attoreId: "moderatore-1" },
  ];
  const statoFinto = { sessione: { id: "", ruolo: "" } };
  const rotta = creaRottaModerazioneRicorso({
    chiSono: async () => ({ id: statoFinto.sessione.id, ruolo: statoFinto.sessione.ruolo }),
    registra: async ({ userId, azione, motivo, attoreId }) => {
      registro.push({ azione, motivo: motivo ?? "", attoreId: attoreId ?? null });
      return { ok: true, stato: { bloccato: azione !== "riabilita", azione: azione as "limita", motivo: motivo ?? null, fino: null, attoreId: attoreId ?? null, daQuando: null } };
    },
    stato: async (userId) => {
      const ultima = registro.filter((r) => r.azione !== "ricorso" && r.azione !== "esito-ricorso").at(-1)!;
      void userId;
      return { bloccato: ultima.azione !== "riabilita", azione: ultima.azione as "limita", motivo: ultima.motivo, fino: null, attoreId: ultima.attoreId, daQuando: null };
    },
    storico: async (userId) => {
      void userId;
      return registro.map((r) => ({ azione: r.azione as "limita", motivo: r.motivo, fino: null, attoreId: r.attoreId, quando: null }));
    },
  });

  const post = (sessione: { id: string; ruolo: string }, percorso: string, corpo: unknown) => {
    statoFinto.sessione = sessione;
    return rotta.request(percorso, {
      method: "POST",
      body: JSON.stringify(corpo),
      headers: { "Content-Type": "application/json" },
    });
  };

  // ── 2. MOTIVAZIONE OBBLIGATORIA: senza motivo scritta non si modera
  const corta = await post(
    { id: "moderatore-1", ruolo: "moderatore" },
    "/utente-1/moderazione",
    { azione: "limita", motivo: "spam" },
  );
  assert.equal(corta.status, 400, "la motivazione sotto i 20 caratteri non passa");

  // ── la misura CON motivazione entra nel registro, firmata
  const misura = await post(
    { id: "moderatore-1", ruolo: "moderatore" },
    "/utente-1/moderazione",
    { azione: "limita", motivo: "spam ripetuto nei commenti dopo il primo avviso" },
  );
  assert.ok(misura.ok);
  assert.equal(registro.at(-1)!.motivo, "spam ripetuto nei commenti dopo il primo avviso");

  // ── 3. RICORSO: la contestazione dell'utente, ≥ 30 caratteri, nel registro
  const ricorsoCorto = await post(
    { id: "utente-1", ruolo: "user" },
    "/utente-1/ricorso",
    { testo: "non sono d'accordo" },
  );
  assert.equal(ricorsoCorto.status, 400, "il ricorso sotto i 30 caratteri non passa");
  const ricorso = await post(
    { id: "utente-1", ruolo: "user" },
    "/utente-1/ricorso",
    { testo: "Contesto la limitazione: quei commenti non erano miei, uso un account condiviso." },
  );
  assert.ok(ricorso.ok);
  assert.equal(registro.at(-1)!.azione, "ricorso");
  assert.equal(registro.at(-1)!.attoreId, "utente-1");

  // il ricorso di un ALTRO per conto mio è 403: la difesa è personale
  const altrui = await post(
    { id: "altri", ruolo: "user" },
    "/utente-1/ricorso",
    { testo: "Ricorso scritto da qualcun altro per un conto che non è il suo." },
  );
  assert.equal(altrui.status, 403);

  // ── 4. RIESAME DI UN'ALTRA PERSONA: chi ha moderato non chiude il ricorso
  const autoGiudizio = await post(
    { id: "moderatore-1", ruolo: "moderatore" },
    "/utente-1/esito",
    { esito: "respinge", motivazione: "il ricorso non regge, la segnalazione era fondata" },
  );
  assert.equal(autoGiudizio.status, 403, "il firmatario della sanzione non è giudice di sé");

  // il ricorso lo chiude un LETTORE, non un moderatore: 403 anche lui
  const nonRuolo = await post(
    { id: "casuale", ruolo: "user" },
    "/utente-1/esito",
    { esito: "respinge", motivazione: "tentativo di chiusura senza il ruolo giusto" },
  );
  assert.equal(nonRuolo.status, 403);

  // il REVISORE accolge: sul registro entra una `riabilita` firmata da lui
  const esitoRicorso = await post(
    { id: "revisore-1", ruolo: "revisore" },
    "/utente-1/esito",
    { esito: "accoglie", motivazione: "l'account condiviso spiega i commenti: revoco la limitazione" },
  );
  assert.ok(esitoRicorso.ok);
  const ultima = registro.at(-1)!;
  assert.equal(ultima.azione, "riabilita", "accogliere = scrivere `riabilita`, mai cancellare la storia");
  assert.match(ultima.motivo, /ricorso accolto/);
  assert.equal(ultima.attoreId, "revisore-1");
});

test("il registro resta append-only: niente UPDATE o DELETE sulla tabella della moderazione", () => {
  const moderazione = LEGGI("src/lib/server/moderazione.ts");
  assert.ok(moderazione.includes("registro che si aggiunge e non si tocca"));
  assert.ok(!/UPDATE\s+"moderation_action"/.test(moderazione), "il registro non si riscrive");
  assert.ok(!/DELETE\s+(FROM\s+)?"moderation_action"/.test(moderazione), "il registro non si svuota");
});
