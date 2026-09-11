// ─────────────────────────────────────────────────────────────────────────────
// LE PROVE DEL CONTATTO (voce 36).
//
// ── PERCHÉ QUESTE PROVE ESISTONO IN QUESTA FORMA ──
// Quasi tutto ciò che questa funzione deve garantire è una NEGAZIONE: se il
// destinatario ha chiuso i contatti **non si scrive niente**; se il limite è
// finito **non parte nessuna campanella**; se il testo è già stato spedito
// **non arriva una seconda volta**. Una negazione non si verifica guardando lo
// schermo: si verifica contando le chiamate che non sono state fatte. Per
// questo `creaRichiestaContatto` riceve le sue dipendenze da fuori — qui gliene
// passiamo di finte e contiamo.
//
// ── E PERCHÉ SI PROVA ANCHE «SUCCESSO» ──
// Perché una sonda che dice sempre «no» è rotta, e non si vede. Ogni gruppo di
// prove negative ha accanto il caso che DEVE passare: se un giorno la funzione
// cominciasse a rifiutare tutto, il verde qui sotto diventerebbe rosso.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import {
  GIORNI_DOPO_RIFIUTO,
  GIORNI_DUPLICATO,
  LUNGHEZZA_MASSIMA,
  LUNGHEZZA_MINIMA,
  MAX_COLLEGAMENTI,
  PREDEFINITO_CONTATTI,
  MOTIVI_PUBBLICI,
  attoreDellAzione,
  azioneAmmessa,
  contaCollegamenti,
  eChiPuoContattare,
  eMotivoContatto,
  eStatoContatto,
  improntaRichiesta,
  motivoPubblico,
  normalizzaTesto,
  possonoScriversi,
  statoDopo,
  statoHttpDelRifiuto,
  validaRichiesta,
  valutaRelazione,
  type ChiPuoContattare,
} from "../src/lib/contatti";
import {
  creaRichiestaContatto,
  formattaRichiesta,
  type DipendenzeInvio,
} from "../src/lib/server/contatti-store";

const MESSAGGIO = "Ciao, mi servirebbe una locandina per un concerto a maggio.";

/** Un banco di prova con i contatori delle chiamate che ci interessano. */
const banco = (modifiche: Partial<DipendenzeInvio> = {}) => {
  const conteggi = { inserimenti: 0, notifiche: 0, registrazioni: 0, limiti: 0 };
  const deps: DipendenzeInvio = {
    preferenzaDi: async () => "tutti" as ChiPuoContattare,
    bloccatoFra: async () => false,
    segue: async () => true,
    giaInAttesa: async () => false,
    giaAccettata: async () => false,
    rifiutataDiRecente: async () => false,
    duplicata: async () => false,
    consumaLimite: async () => {
      conteggi.limiti += 1;
      return { allowed: true, retryAfter: 0 };
    },
    scriviSottoIlTetto: async () => {
      conteggi.inserimenti += 1;
      return { esito: "scritta" as const };
    },
    notifica: async () => {
      conteggi.notifiche += 1;
    },
    registra: () => {
      conteggi.registrazioni += 1;
    },
    ...modifiche,
  };
  return { deps, conteggi };
};

const invia = (deps: DipendenzeInvio, sopra: Record<string, unknown> = {}) =>
  creaRichiestaContatto(
    {
      mittenteId: "cliente",
      destinatarioId: "creator",
      motivo: "lavoro",
      messaggio: MESSAGGIO,
      ...sopra,
    },
    deps,
  );

// ── Il controllo positivo: la richiesta normale DEVE passare ─────────────────
test("una richiesta normale parte, scrive una riga e manda una notifica", async () => {
  const { deps, conteggi } = banco();
  const esito = await invia(deps);
  assert.equal(esito.ok, true);
  assert.equal(conteggi.inserimenti, 1);
  assert.equal(conteggi.notifiche, 1);
  assert.equal(conteggi.registrazioni, 1);
});

// ── Opt-out: chi ha spento i contatti non riceve niente ──────────────────────
test("contatti chiusi: nessuna scrittura e nessuna notifica", async () => {
  const { deps, conteggi } = banco({ preferenzaDi: async () => "nessuno" });
  const esito = await invia(deps);
  assert.deepEqual(esito, { ok: false, motivo: "contatti-chiusi" });
  assert.equal(conteggi.inserimenti, 0);
  assert.equal(conteggi.notifiche, 0);
});

test("«solo chi seguo»: passa chi è seguito, non passa chi non lo è", async () => {
  const seguito = banco({
    preferenzaDi: async () => "seguo",
    segue: async () => true,
  });
  assert.equal((await invia(seguito.deps)).ok, true);

  const estraneo = banco({
    preferenzaDi: async () => "seguo",
    segue: async () => false,
  });
  const esito = await invia(estraneo.deps);
  assert.deepEqual(esito, { ok: false, motivo: "solo-seguiti" });
  assert.equal(estraneo.conteggi.inserimenti, 0);
  assert.equal(estraneo.conteggi.notifiche, 0);
});

// ⚠️ Era «tutti», con l'argomento che un portfolio esiste per essere trovato.
// Vale per chi arriva domani e sceglie; non per chi c'è già, che sarebbe
// diventato contattabile senza aver scelto niente. Decisione del direttore del
// 15/8: si parte chiusi, e l'adesione è un gesto. Il perché per intero sta in
// `lib/contatti.ts`, le prove in `tests/contatti-predefinito.test.ts`.
test("il valore di partenza è «nessuno»: nessuno diventa contattabile per inerzia", () => {
  assert.equal(PREDEFINITO_CONTATTI, "nessuno");
  assert.equal(eChiPuoContattare("tutti"), true);
  assert.equal(eChiPuoContattare("chiunque"), false);
  assert.equal(eChiPuoContattare(7), false);
});

// ── Il limite non si aggira saltando l'interfaccia ───────────────────────────
test("limite finito: rifiuto con l'attesa, zero scritture, zero notifiche", async () => {
  const { deps, conteggi } = banco({
    consumaLimite: async () => ({ allowed: false, retryAfter: 3_600 }),
  });
  const esito = await invia(deps);
  assert.deepEqual(esito, {
    ok: false,
    motivo: "limite-raggiunto",
    retryAfter: 3_600,
  });
  assert.equal(conteggi.inserimenti, 0);
  assert.equal(conteggi.notifiche, 0);
});

test("il limite si consuma anche quando poi la relazione dice no (sondare costa)", async () => {
  const { deps, conteggi } = banco({ preferenzaDi: async () => "nessuno" });
  await invia(deps);
  assert.equal(conteggi.limiti, 1);
});

// ── Blocco ───────────────────────────────────────────────────────────────────
test("bloccato: rifiuto, e all'utente si dice la stessa frase dei contatti chiusi", async () => {
  const { deps, conteggi } = banco({ bloccatoFra: async () => true });
  const esito = await invia(deps);
  assert.deepEqual(esito, { ok: false, motivo: "bloccato" });
  assert.equal(conteggi.inserimenti, 0);
  assert.equal(conteggi.notifiche, 0);
  // ⚠️ La prova che conta davvero, e non guarda il testo: dal server esce lo
  // STESSO CODICE per tutte e tre le porte chiuse. Se guardasse solo la frase
  // tradotta, resterebbe verde anche con «bloccato» scritto nel corpo della
  // risposta — che è esattamente il difetto che c'era il 13/8, e che si vedeva
  // aprendo gli strumenti del browser.
  assert.equal(motivoPubblico("bloccato"), "chiusi");
  assert.equal(motivoPubblico("contatti-chiusi"), "chiusi");
  assert.equal(motivoPubblico("solo-seguiti"), "chiusi");
});

// ── Contattare se stessi ─────────────────────────────────────────────────────
test("a se stessi non si scrive, e non si legge nemmeno il database", async () => {
  let letture = 0;
  const { deps, conteggi } = banco({
    preferenzaDi: async () => {
      letture += 1;
      return "tutti";
    },
  });
  const esito = await invia(deps, { destinatarioId: "cliente" });
  assert.deepEqual(esito, { ok: false, motivo: "se-stesso" });
  assert.equal(letture, 0);
  assert.equal(conteggi.inserimenti, 0);
  assert.equal(conteggi.notifiche, 0);
});

// ── Doppioni ─────────────────────────────────────────────────────────────────
test("lo stesso testo mandato in giro non parte una seconda volta", async () => {
  const { deps, conteggi } = banco({ duplicata: async () => true });
  const esito = await invia(deps);
  assert.deepEqual(esito, { ok: false, motivo: "duplicato" });
  assert.equal(conteggi.inserimenti, 0);
  assert.equal(conteggi.notifiche, 0);
});

test("l'impronta ignora spazi, maiuscole e larghezza piena", () => {
  const a = improntaRichiesta("lavoro", "  Ciao   COME stai?  ");
  const b = improntaRichiesta("lavoro", "ciao come stai?");
  assert.equal(a, b);
  // «Ｃ» a larghezza piena è un altro carattere, e senza NFKC il doppione passa.
  assert.equal(improntaRichiesta("lavoro", "Ｃiao"), improntaRichiesta("lavoro", "ciao"));
  assert.notEqual(a, improntaRichiesta("domanda", "ciao come stai?"));
  assert.equal(normalizzaTesto("  A   B  "), "a b");
});

// ⚠️ QUESTA PROVA È NATA DA UNA CORSA IN BROWSER, non da una lettura del
// codice. La prova a due account (`e2e/smoke-contatti.mjs`) rifà a mano la
// chiamata dopo che Ada ha accettato — quello che farebbe chiunque apra gli
// strumenti del browser — e la seconda richiesta passava. Il profilo il
// bottone lo nasconde già; il server no, e nascondere è tutto quello che
// faceva. Chi era stato accettato poteva continuare a far suonare la
// campanella di chi gli aveva detto di sì.
test("a chi ti ha già detto sì non si manda un'altra richiesta: si scrive", async () => {
  const { deps, conteggi } = banco({ giaAccettata: async () => true });
  const esito = await invia(deps);
  assert.equal(esito.ok, false);
  if (!esito.ok) {
    assert.equal(esito.motivo, "gia-accettata");
    // Il codice pubblico è SUO: «aspetta» e «vai in chat» sono due istruzioni
    // diverse, e darne una per l'altra manda una persona ad aspettare niente.
    assert.equal(motivoPubblico(esito.motivo), "gia-in-contatto");
    assert.equal(statoHttpDelRifiuto(esito.motivo), 409);
  }
  assert.equal(conteggi.inserimenti, 0, "è stata scritta una riga lo stesso");
  assert.equal(conteggi.notifiche, 0, "è partita una campanella lo stesso");
});

test("una richiesta già in attesa non se ne porta dietro un'altra", async () => {
  const { deps, conteggi } = banco({ giaInAttesa: async () => true });
  assert.deepEqual(await invia(deps), { ok: false, motivo: "gia-in-attesa" });
  assert.equal(conteggi.notifiche, 0);
});

test("il database ha l'ultima parola: se rifiuta la riga, è «già in attesa»", async () => {
  const { deps, conteggi } = banco({
    scriviSottoIlTetto: async () => ({ esito: "duplicata" as const }),
  });
  assert.deepEqual(await invia(deps), { ok: false, motivo: "gia-in-attesa" });
  // ⚠️ Questa è la corsa fra due richieste simultanee: il controllo a monte le
  // ha viste entrambe libere, l'indice unico ne ha fermata una — e la campanella
  // NON deve partire per quella fermata.
  assert.equal(conteggi.notifiche, 0);
});

test("dopo un rifiuto si aspetta, e l'attesa è un mese", async () => {
  const { deps, conteggi } = banco({ rifiutataDiRecente: async () => true });
  assert.deepEqual(await invia(deps), { ok: false, motivo: "rifiutata-di-recente" });
  assert.equal(conteggi.notifiche, 0);
  assert.equal(GIORNI_DOPO_RIFIUTO, 30);
  assert.equal(GIORNI_DUPLICATO, 7);
});

// ── La campanella suona SOLO quando è andata ─────────────────────────────────
test("nessun modo di dire no fa partire una notifica", async () => {
  const modi: Array<[string, Partial<DipendenzeInvio>, Record<string, unknown>]> = [
    ["contatti chiusi", { preferenzaDi: async () => "nessuno" }, {}],
    ["solo seguiti", { preferenzaDi: async () => "seguo", segue: async () => false }, {}],
    ["bloccato", { bloccatoFra: async () => true }, {}],
    ["già in attesa", { giaInAttesa: async () => true }, {}],
    ["rifiutata di recente", { rifiutataDiRecente: async () => true }, {}],
    ["duplicato", { duplicata: async () => true }, {}],
    ["limite", { consumaLimite: async () => ({ allowed: false, retryAfter: 60 }) }, {}],
    [
      "database che rifiuta la riga",
      { scriviSottoIlTetto: async () => ({ esito: "duplicata" as const }) },
      {},
    ],
    // ⚠️ E il caso che prima non si poteva nemmeno scrivere: il database muto.
    // Con `inserisci` che rispondeva `boolean` era indistinguibile dal
    // duplicato — vedi `tests/contatti-esito-scrittura.test.ts`.
    [
      "database muto",
      { scriviSottoIlTetto: async () => ({ esito: "guasto" as const }) },
      {},
    ],
    ["se stesso", {}, { destinatarioId: "cliente" }],
    ["troppo corto", {}, { messaggio: "ciao" }],
    ["motivo inventato", {}, { motivo: "vendita" }],
  ];
  for (const [nome, modifiche, sopra] of modi) {
    const { deps, conteggi } = banco(modifiche);
    const esito = await invia(deps, sopra);
    assert.equal(esito.ok, false, `${nome} doveva essere rifiutato`);
    assert.equal(conteggi.notifiche, 0, `${nome} ha fatto partire una notifica`);
    assert.equal(conteggi.inserimenti, 0, `${nome} ha scritto una riga`);
    assert.equal(conteggi.registrazioni, 0, `${nome} ha registrato un'attività`);
  }
});

// ── La forma del messaggio ───────────────────────────────────────────────────
test("un messaggio troppo corto, troppo lungo o senza motivo non è una richiesta", () => {
  assert.deepEqual(validaRichiesta({ motivo: "lavoro", messaggio: "ciao" }), {
    ok: false,
    motivo: "troppo-corto",
  });
  assert.deepEqual(
    validaRichiesta({ motivo: "lavoro", messaggio: "x".repeat(LUNGHEZZA_MASSIMA + 1) }),
    { ok: false, motivo: "troppo-lungo" },
  );
  assert.deepEqual(validaRichiesta({ motivo: "sconto", messaggio: MESSAGGIO }), {
    ok: false,
    motivo: "motivo-non-valido",
  });
  assert.deepEqual(validaRichiesta({ motivo: "lavoro", messaggio: 42 }), {
    ok: false,
    motivo: "troppo-corto",
  });
  // il confine esatto, dai due lati
  assert.equal(
    validaRichiesta({ motivo: "lavoro", messaggio: "x".repeat(LUNGHEZZA_MINIMA) }).ok,
    true,
  );
  assert.equal(
    validaRichiesta({ motivo: "lavoro", messaggio: "x".repeat(LUNGHEZZA_MINIMA - 1) }).ok,
    false,
  );
});

test("il volantino di collegamenti si ferma, il riferimento singolo no", () => {
  const uno = `${MESSAGGIO} Il sito è https://esempio.it/evento`;
  assert.equal(validaRichiesta({ motivo: "lavoro", messaggio: uno }).ok, true);
  const tanti = `${MESSAGGIO} https://a.com www.b.net c.org d.io`;
  assert.deepEqual(validaRichiesta({ motivo: "lavoro", messaggio: tanti }), {
    ok: false,
    motivo: "troppi-collegamenti",
  });
  assert.equal(MAX_COLLEGAMENTI, 2);
  // ⚠️ Il conteggio non guarda solo «http»: è così che lo si aggirerebbe.
  assert.equal(contaCollegamenti("scrivimi su www.tizio.com"), 1);
  assert.equal(contaCollegamenti("vedi tizio.shop e caio.xyz"), 2);
  assert.equal(contaCollegamenti("nessun indirizzo qui dentro"), 0);
});

test("i motivi ammessi sono cinque e chiusi", () => {
  assert.equal(eMotivoContatto("preventivo"), true);
  assert.equal(eMotivoContatto("PREVENTIVO"), false);
  assert.equal(eMotivoContatto(null), false);
});

// ── Autorizzazioni e stati ───────────────────────────────────────────────────
test("accetta e rifiuta sono di chi riceve, ritira è di chi ha scritto", () => {
  assert.equal(attoreDellAzione.accetta, "destinatario");
  assert.equal(attoreDellAzione.rifiuta, "destinatario");
  assert.equal(attoreDellAzione.ritira, "mittente");
  assert.equal(statoDopo.accetta, "accettata");
  assert.equal(statoDopo.rifiuta, "rifiutata");
  assert.equal(statoDopo.ritira, "ritirata");
});

test("si agisce solo su una richiesta ancora in attesa", () => {
  assert.equal(azioneAmmessa("in_attesa", "accetta"), true);
  assert.equal(azioneAmmessa("accettata", "accetta"), false);
  assert.equal(azioneAmmessa("accettata", "rifiuta"), false);
  assert.equal(azioneAmmessa("rifiutata", "ritira"), false);
  assert.equal(azioneAmmessa("ritirata", "accetta"), false);
  assert.equal(eStatoContatto("in_attesa"), true);
  assert.equal(eStatoContatto("boh"), false);
});

test("la chat si apre agli amici oppure a un contatto accettato", () => {
  assert.equal(possonoScriversi({ amici: true, contattoAccettato: false }), true);
  assert.equal(possonoScriversi({ amici: false, contattoAccettato: true }), true);
  assert.equal(possonoScriversi({ amici: false, contattoAccettato: false }), false);
});

test("ogni rifiuto ha lo stato HTTP che dice al client cosa fare", () => {
  assert.equal(statoHttpDelRifiuto("troppo-corto"), 400);
  assert.equal(statoHttpDelRifiuto("troppo-lungo"), 400);
  assert.equal(statoHttpDelRifiuto("troppi-collegamenti"), 400);
  assert.equal(statoHttpDelRifiuto("motivo-non-valido"), 400);
  assert.equal(statoHttpDelRifiuto("gia-in-attesa"), 409);
  assert.equal(statoHttpDelRifiuto("limite-raggiunto"), 429);
  assert.equal(statoHttpDelRifiuto("bloccato"), 403);
  assert.equal(statoHttpDelRifiuto("contatti-chiusi"), 403);
  assert.equal(statoHttpDelRifiuto("se-stesso"), 403);
  assert.equal(statoHttpDelRifiuto("duplicato"), 403);
  assert.equal(statoHttpDelRifiuto("rifiutata-di-recente"), 403);
  assert.equal(statoHttpDelRifiuto("solo-seguiti"), 403);
});

test("ogni motivo interno esce con un codice pubblico previsto, e mai col suo nome", () => {
  const motivi = [
    "se-stesso",
    "contatti-chiusi",
    "solo-seguiti",
    "bloccato",
    "motivo-non-valido",
    "troppo-corto",
    "troppo-lungo",
    "troppi-collegamenti",
    "duplicato",
    "gia-in-attesa",
    "rifiutata-di-recente",
    "limite-raggiunto",
  ] as const;
  const pubblici = new Set<string>(MOTIVI_PUBBLICI);
  for (const motivo of motivi) {
    const fuori = motivoPubblico(motivo);
    assert.ok(pubblici.has(fuori), `${motivo} esce come «${fuori}», che non è previsto`);
  }
  // ⚠️ E nessuna delle tre parole che rivelerebbero il blocco deve esistere
  // fra i codici pubblici: è il controllo che tiene ferma la riduzione anche
  // se qualcuno domani aggiungesse un codice nuovo.
  for (const parola of ["bloccato", "contatti-chiusi", "solo-seguiti"]) {
    assert.equal(pubblici.has(parola), false, `«${parola}» non deve uscire dal server`);
  }
});

test("l'ordine dei controlli: il blocco vince sulla porta aperta", () => {
  const esito = valutaRelazione({
    mittenteId: "a",
    destinatarioId: "b",
    preferenza: "tutti",
    bloccato: true,
    destinatarioSegueMittente: true,
    giaInAttesa: true,
    giaAccettata: true,
    rifiutataDiRecente: true,
    duplicata: true,
  });
  assert.deepEqual(esito, { ok: false, motivo: "bloccato" });
});

// ── Privacy e anonimato: nessun indirizzo esce da qui ────────────────────────
test("dalla riga del database non esce nessuna email, nemmeno per sbaglio", () => {
  const riga = {
    id: "r1",
    motivo: "lavoro",
    messaggio: "Buongiorno, avrei un progetto.",
    stato: "in_attesa",
    letta: false,
    createdAt: "2026-08-13T10:00:00Z",
    handle: "ada",
    name: "Ada",
    image: null,
    // ⚠️ Campi che nel database ci sono (o ci saranno) e che NON devono
    // attraversare l'API. La prova li mette apposta.
    email: "ada@example.com",
    publicEmail: "lavoro@example.com",
    mittenteId: "u1",
    destinatarioId: "u2",
    impronta: "lavoro|buongiorno, avrei un progetto.",
  };
  const uscita = formattaRichiesta(riga, "ricevuta");
  const testo = JSON.stringify(uscita);
  assert.equal(testo.includes("@example.com"), false);
  assert.equal(testo.includes("example.com"), false);
  assert.equal("email" in uscita, false);
  assert.equal("impronta" in uscita, false);
  assert.equal("mittenteId" in uscita, false);
  assert.deepEqual(Object.keys(uscita).sort(), [
    "createdAt",
    "id",
    "letta",
    "messaggio",
    "motivo",
    "persona",
    "stato",
    "verso",
  ]);
  assert.deepEqual(Object.keys(uscita.persona).sort(), ["handle", "image", "name"]);
});

test("una riga storta non fa esplodere l'elenco", () => {
  const uscita = formattaRichiesta({ id: null, stato: "boh" }, "inviata");
  assert.equal(uscita.id, "");
  assert.equal(uscita.stato, "in_attesa");
  assert.equal(uscita.motivo, "altro");
  assert.equal(uscita.letta, false);
  assert.equal(uscita.createdAt, null);
  assert.equal(uscita.persona.handle, null);
  assert.equal(uscita.verso, "inviata");
});

// ── La segnalazione dev'essere raggiungibile ────────────────────────────────
// ⚠️ Queste due prove nascono da un difetto vero, trovato il 13/8 provando le
// rotte invece di guardarle: `POST /<id>/segnala` era registrata DOPO
// `POST /<id>/<azione>`, e siccome «segnala» non è una delle tre azioni
// ammesse, la richiesta moriva in 400 senza mai arrivare a destinazione. Il
// pulsante c'era, la rotta c'era, e la segnalazione non partiva.
//
// Sono DUE prove perché guardano due cose diverse: la prima descrive il
// COMPORTAMENTO di Hono (e diventerebbe rossa se un aggiornamento lo
// cambiasse); la seconda guarda il FILE VERO (e diventa rossa se qualcuno
// rimette le rotte nell'ordine sbagliato). Nessuna delle due, da sola, avrebbe
// evitato il difetto.
test("in Hono la via fissa deve stare prima di quella con il segnaposto", async () => {
  const conValidatore = (app: Hono) =>
    app.post(
      "/:id/:azione",
      zValidator(
        "param",
        z.object({ id: z.string(), azione: z.enum(["accetta", "rifiuta", "ritira"]) }),
      ),
      (c) => c.json({ dove: "azione" }),
    );

  const sbagliato = conValidatore(new Hono()).post("/:id/segnala", (c) =>
    c.json({ dove: "segnala" }),
  );
  assert.equal((await sbagliato.request("/x/segnala", { method: "POST" })).status, 400);

  const giusto = conValidatore(
    new Hono().post("/:id/segnala", (c) => c.json({ dove: "segnala" })),
  );
  const segnala = await giusto.request("/x/segnala", { method: "POST" });
  assert.equal(segnala.status, 200);
  assert.deepEqual(await segnala.json(), { dove: "segnala" });
  // …e l'ordine giusto non rompe le tre azioni vere.
  const accetta = await giusto.request("/x/accetta", { method: "POST" });
  assert.equal(accetta.status, 200);
  assert.deepEqual(await accetta.json(), { dove: "azione" });
});

test("nel file delle rotte «segnala» è registrata prima di «:azione»", () => {
  const rotte = readFileSync(
    new URL("../src/app/api/[[...route]]/contatti.ts", import.meta.url),
    "utf8",
  );
  const segnala = rotte.indexOf('"/:id/segnala"');
  const azione = rotte.indexOf('"/:id/:azione"');
  assert.ok(segnala > 0, "la rotta della segnalazione non c'è più");
  assert.ok(azione > 0, "la rotta delle azioni non c'è più");
  assert.ok(
    segnala < azione,
    "«segnala» è finita dopo «:azione»: da lì in poi risponde 400 e nessuno se ne accorge",
  );
});
