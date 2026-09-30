import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { Libro } from "../src/features/editor/utils/libro-collaborativo";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 452 (+ POSTILLA) — IL LIBRO È DEL PROPRIETARIO + GLI INVITATI.
//
// Marco (21/9): il modello è binario, dentro/fuori. Il tampone del 15/9 era
// un muro (solo il proprietario); la 452 apre la porta senza spostare il
// verdetto: autorizza = proprietario OPPURE riga in `invito_libro`. E la
// postilla chiude il buco che la porta apriva: l'autore lo decide il server
// (autore ≠ sessione → 403, nessuna scrittura) e la mappa `ruoli` mandata
// dal client non conta più.
//
// Il banco finge SOLO le righe (idioma 391): niente rete, niente database —
// il proprietario, gli inviti e la ricerca dell'utente sono iniettati.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

// le identità del banco: l'id è ciò che il server mette in riga
const PROPRIETARIO = "id-proprietario";
const ALTRO_PROPRIETARIO = "id-altro-padron";
const BRUNO = "id-bruno";
const CARLA = "id-carla";

const UTENTI = [
  { id: PROPRIETARIO, handle: "il-proprietario", email: "proprietario@example.com" },
  { id: BRUNO, handle: "bruno", email: "bruno@example.com" },
  { id: CARLA, handle: "carla", email: "carla@example.com" },
  { id: ALTRO_PROPRIETARIO, handle: "altro", email: "altro@example.com" },
];

// ── le righe finte: libri e inviti sono l'unica memoria del banco ──
const libri = new Map<string, unknown>();
const inviti = new Map<string, { userId: string; invitatoDa: string; creatoIl: string }[]>();

type Middleware = (c: { set: (chiave: string, valore: unknown) => void }, prossima: () => Promise<void>) => Promise<void>;
let sessioneCorrente: string | null = PROPRIETARIO;
const autenticazioneFinta: Middleware = async (c, prossima) => {
  c.set("authUser", { token: { id: sessioneCorrente } });
  await prossima();
};

type ModuloLibro = typeof import("../src/app/api/[[...route]]/libro-collaborativo");
const modulo = import("../src/app/api/[[...route]]/libro-collaborativo") as Promise<ModuloLibro>;

const op = (autore: string, clock: number, campo: "titolo" | "testo", valore: string) => ({
  id: `${autore}-${clock}-${campo}`,
  autore,
  clock,
  pagina: "pagina-1",
  campo,
  valore,
});

// una richiesta dichiara SEMPRE chi scrive: il server confronta l'autore
// dell'operazione colla sessione (postilla 452). Il banco arriva tipizzato
// da Hono: qui lo si prende com'è e si parla col suo `.request` nudo.
type Banco = { request: (percorso: string, opzioni?: RequestInit) => Promise<Response> };
const richiesta = (bancoTipizzato: unknown, utente: string | null, percorso: string, corpo?: unknown, metodo?: string) => {
  const banco = bancoTipizzato as Banco;
  sessioneCorrente = utente;
  return banco.request(percorso, {
    method: metodo ?? (corpo === undefined ? "GET" : "POST"),
    headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
};

const bancoDeiDueLibri = async () => {
  libri.clear();
  inviti.clear();
  const { createLibroCollaborativoRoute } = await modulo;
  return createLibroCollaborativoRoute({
    authenticate: autenticazioneFinta as never,
    // libro-a è del PROPRIETARIO, libro-b di un altro: è la porta per provare
    // che l'invitato vede solo i libri dove è invitato
    proprietario: async (libro, utente) => utente === (libro === "libro-b" ? ALTRO_PROPRIETARIO : PROPRIETARIO),
    inviti: {
      lista: async (libro) => inviti.get(libro) ?? [],
      invita: async (libro, userId, invitatoDa) => {
        const riga = inviti.get(libro) ?? [];
        if (!riga.some((i) => i.userId === userId)) {
          riga.push({ userId, invitatoDa, creatoIl: new Date().toISOString() });
        }
        inviti.set(libro, riga);
      },
      revoca: async (libro, userId) => {
        inviti.set(libro, (inviti.get(libro) ?? []).filter((i) => i.userId !== userId));
      },
    },
    trovaUtente: async (cerca) => {
      const chi = cerca.trim().toLowerCase();
      return UTENTI.find((u) => u.handle === chi || u.email === chi) ?? null;
    },
    lettura: async (id) => (libri.get(id) as Libro | undefined) ?? null,
    scrittura: async (id, libro) => {
      libri.set(id, libro);
    },
  });
};

const statoDeposito = async () => (libri.get("libro-a") as { operazioni: unknown[] } | undefined)?.operazioni ?? [];

test("452: il proprietario vede e scrive, e la lettura dice che è lui", async () => {
  const banco = await bancoDeiDueLibri();
  const letto = await richiesta(banco, PROPRIETARIO, "/libro-a");
  assert.equal(letto.status, 200);
  const stato = (await letto.json()) as { proprietario?: boolean };
  assert.equal(stato.proprietario, true, "la lettura porta il flag del proprietario");
  const scritto = await richiesta(banco, PROPRIETARIO, "/libro-a/operazioni", {
    operazioni: [op(PROPRIETARIO, 1, "titolo", "Il mio libro")],
  });
  assert.equal(scritto.status, 200, JSON.stringify(await scritto.text()));
  assert.equal((await statoDeposito()).length, 1);
});

test("452: l'invitato legge e scrive, e le operazioni restano col SUO id", async () => {
  const banco = await bancoDeiDueLibri();
  // il proprietario invita bruno PER EMAIL
  const invito = await richiesta(banco, PROPRIETARIO, "/libro-a/inviti", { invito: "bruno@example.com" });
  const testoInvito = await invito.text();
  assert.equal(invito.status, 200, testoInvito);
  const { invitati } = JSON.parse(testoInvito) as { invitati: { userId: string }[] };
  assert.deepEqual(invitati.map((i) => i.userId), [BRUNO]);
  // bruno entra: legge…
  const letto = await richiesta(banco, BRUNO, "/libro-a");
  assert.equal(letto.status, 200);
  // …e scrive col proprio id, che il server registra tale e quale
  const scritto = await richiesta(banco, BRUNO, "/libro-a/operazioni", {
    operazioni: [op(BRUNO, 1, "testo", "Ciao da bruno")],
  });
  assert.equal(scritto.status, 200, JSON.stringify(await scritto.text()));
  const deposito = (await statoDeposito()) as { autore: string }[];
  assert.equal(deposito.length, 1);
  assert.equal(deposito[0].autore, BRUNO, "l'operazione resta firmata dall'invitato, non riscritta");
});

test("452: l'invitato che firma col nome del proprietario → 403, il deposito non cambia", async () => {
  const banco = await bancoDeiDueLibri();
  await richiesta(banco, PROPRIETARIO, "/libro-a/inviti", { invito: "bruno" });
  const prima = (await statoDeposito()).length;
  const mascherata = await richiesta(banco, BRUNO, "/libro-a/operazioni", {
    operazioni: [op(PROPRIETARIO, 9, "titolo", "FIRMATO DAL PADRON")],
  });
  assert.equal(mascherata.status, 403, JSON.stringify(await mascherata.text()));
  assert.equal((await statoDeposito()).length, prima, "nessuna scrittura: nemmeno parziale");
  // e neanche un misto di operazioni sue e rubate passa: si controlla tutto
  // prima di scrivere qualsiasi cosa
  const mista = await richiesta(banco, BRUNO, "/libro-a/operazioni", {
    operazioni: [op(BRUNO, 1, "titolo", "sua"), op(PROPRIETARIO, 2, "testo", "rubata")],
  });
  assert.equal(mista.status, 403);
  assert.equal((await statoDeposito()).length, prima, "il lotto misto non ha scritto niente");
});

test("452: la mappa ruoli mandata dal client non conta più (schema nuovo la scarta)", async () => {
  const banco = await bancoDeiDueLibri();
  await richiesta(banco, PROPRIETARIO, "/libro-a/inviti", { invito: "bruno" });
  // bruno si manda ruoli d'oro: lo schema li scarta, e scrive comunque SOLO
  // perché il verdetto binario lo lascia entrare — i ruoli non decidono niente
  const scritto = await richiesta(banco, BRUNO, "/libro-a/operazioni", {
    operazioni: [op(BRUNO, 1, "titolo", "col mio nome")],
    ruoli: { [BRUNO]: "autore", [PROPRIETARIO]: "lettore" },
  });
  assert.equal(scritto.status, 200, JSON.stringify(await scritto.text()));
  const deposito = (await statoDeposito()) as { autore: string }[];
  assert.equal(deposito[0].autore, BRUNO, "i ruoli mandati non hanno cambiato l'autore");
});

test("452: l'invitato revocato prende 404 al giro dopo, in lettura e in scrittura", async () => {
  const banco = await bancoDeiDueLibri();
  await richiesta(banco, PROPRIETARIO, "/libro-a/inviti", { invito: "bruno" });
  await richiesta(banco, BRUNO, "/libro-a/operazioni", { operazioni: [op(BRUNO, 1, "testo", "ero dentro")] });
  // la revoca (per id, dalla lista)
  const revoca = await richiesta(banco, PROPRIETARIO, `/libro-a/inviti/${BRUNO}`, undefined, "DELETE");
  const testoRevoca = await revoca.text();
  assert.equal(revoca.status, 200, testoRevoca);
  const dopo = JSON.parse(testoRevoca) as { invitati: unknown[] };
  assert.equal(dopo.invitati.length, 0);
  // al giro dopo: nemmeno l'esistenza
  const letto = await richiesta(banco, BRUNO, "/libro-a");
  assert.equal(letto.status, 404);
  const scritto = await richiesta(banco, BRUNO, "/libro-a/operazioni", { operazioni: [op(BRUNO, 2, "testo", "sono fuori")] });
  assert.equal(scritto.status, 404);
});

test("452: l'estraneo prende 404 e il deposito non si tocca (il tampone resta il muro)", async () => {
  const banco = await bancoDeiDueLibri();
  await richiesta(banco, PROPRIETARIO, "/libro-a/operazioni", { operazioni: [op(PROPRIETARIO, 1, "titolo", "segreto")] });
  const prima = (await statoDeposito()).length;
  const letto = await richiesta(banco, CARLA, "/libro-a");
  assert.equal(letto.status, 404);
  const scritto = await richiesta(banco, CARLA, "/libro-a/operazioni", { operazioni: [op(CARLA, 1, "titolo", "irruzione")] });
  assert.equal(scritto.status, 404);
  assert.equal((await statoDeposito()).length, prima, "l'irruzione non ha scritto niente");
  // e nemmeno le rotte d'invito le rispondono
  const invitiEstraneo = await richiesta(banco, CARLA, "/libro-a/inviti");
  assert.equal(invitiEstraneo.status, 404);
});

test("452: l'auto-invito è impossibile e l'utente inesistente non si invita", async () => {
  const banco = await bancoDeiDueLibri();
  // il proprietario prova a invitare sé stesso, per handle e per email
  for (const chi of ["il-proprietario", "proprietario@example.com"]) {
    const auto = await richiesta(banco, PROPRIETARIO, "/libro-a/inviti", { invito: chi });
    const testoAuto = await auto.text();
    assert.equal(auto.status, 400, `${chi}: ${testoAuto}`);
    const errore = JSON.parse(testoAuto) as { error: string };
    assert.equal(errore.error, "auto-invito");
  }
  // chi non ha un account non si invita (niente email esterne in questa lettera)
  const fantasma = await richiesta(banco, PROPRIETARIO, "/libro-a/inviti", { invito: "chi-non-c'e@example.com" });
  assert.equal(fantasma.status, 404);
  assert.deepEqual(inviti.get("libro-a") ?? [], [], "nessuna riga d'invito è nata da questi tentativi");
});

test("452: l'invitato vede solo i libri dove è invitato", async () => {
  const banco = await bancoDeiDueLibri();
  await richiesta(banco, PROPRIETARIO, "/libro-a/inviti", { invito: "bruno" });
  // bruno è dentro libro-a…
  const dentro = await richiesta(banco, BRUNO, "/libro-a");
  assert.equal(dentro.status, 200);
  // …ma libro-b è di un altro padrone: per bruno non esiste
  const fuori = await richiesta(banco, BRUNO, "/libro-b");
  assert.equal(fuori.status, 404);
  // e non porta amici: le rotte d'invito sono del solo proprietario
  const invitaAmico = await richiesta(banco, BRUNO, "/libro-a/inviti", { invito: "carla" });
  assert.equal(invitaAmico.status, 404, JSON.stringify(await invitaAmico.text()));
  assert.deepEqual(inviti.get("libro-a")?.map((i) => i.userId), [BRUNO], "carla non è entrata");
});

test("452: il sorgente dice la regola — ruoli fuori dallo schema, autore fissato dal server", async () => {
  const sorgente = readFileSync(
    path.join(RADICE, "src", "app", "api", "[[...route]]", "libro-collaborativo.ts"),
    "utf8",
  );
  assert.ok(!sorgente.includes("ruoli: z.record"), "la mappa dei ruoli è uscita dallo schema");
  assert.ok(sorgente.includes("autore-non-tuo"), "il server fissa l'autore col 403");
  assert.ok(sorgente.includes("invito_libro"), "il modello legge la tabella degli inviti");
});
