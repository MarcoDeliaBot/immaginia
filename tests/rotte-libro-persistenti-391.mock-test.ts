import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 151/316 tB, LETTERA 391: I LIBRI SOPRAVVIVONO AL RIAVVIO DEL BANCO.
//
// La tappa A (285) teneva i libri in una mappa del processo: bastava un
// riavvio a cancellarli. Qui si prova che la tappa B non ha più memoria di
// processo: DUE ISTANZE della rotta — due «processi» — condividono SOLO le
// righe del drizzle finto. L'istanza A riceve le operazioni di anna e bruno;
// l'istanza B (che non ha mai visto una scrittura) rilegge le RIGHE e trova
// lo stesso libro fuso. E il sorgente non contiene più la mappa.
// Idioma 289: mock.module con chiavi file-URL, col flag sperimentale.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

// ── il drizzle finto: le RIGHE sono l'unica memoria di questo banco ──
const righe = new Map<string, { stato: unknown }>();

const catenaSelect = () => {
  const catena: Record<string, unknown> = {
    from: () => catena,
    where: () => catena,
    limit: () => catena,
    then: (ok: (v: unknown[]) => void) => {
      ok([]);
      return Promise.resolve([]);
    },
  };
  return catena;
};

const drizzleFinto = {
  // il where() di drizzle porta un oggetto SQL, non una funzione: nel banco la
  // condizione è decorativa — le righe finte sono quelle del libro in prova e
  // la rotta prende la prima (il banco non prova il WHERE, prova le righe)
  select: (_proiezione: unknown) => {
    void _proiezione;
    const catena: Record<string, unknown> = {
      from: () => catena,
      where: () => catena,
      limit: () => catena,
      then: (ok: (v: unknown[]) => void) => {
        const tutte = [...righe.entries()].map(([id, valore]) => ({ id, ...valore }));
        ok(tutte);
        return Promise.resolve(tutte);
      },
    };
    return catena;
  },
  insert: () => ({
    values: (valori: { id: string; stato: unknown }) => {
      const catena: Record<string, unknown> = {
        onConflictDoUpdate: (opzioni: { set: Record<string, unknown> }) => {
          // la legge del database: la riga c'era già → si aggiorna il stato
          righe.set(valori.id, { stato: opzioni.set.stato });
          return catena;
        },
        returning: () => Promise.resolve([{ id: valori.id }]),
        then: undefined,
      };
      righe.set(valori.id, { stato: valori.stato });
      return catena;
    },
  }),
};

// ── l'intercettazione: @/db/drizzle arriva alle righe finte (idioma 289) ──
// ⚠️ il bootstrap è pigro: tsx compila CJS su questo box e il top-level
// await non esiste — la prima prova porta il mock e carica il modulo.
import { mock } from "node:test";

type ModuloLibro = typeof import("../src/app/api/[[...route]]/libro-collaborativo");
let caricato: Promise<ModuloLibro> | null = null;
const modulo = (): Promise<ModuloLibro> => {
  if (!caricato) {
    // i tipi di @types/node installati non conoscono ancora mock.module (289)
    const M = mock as unknown as { module: (s: string, o: Record<string, unknown>) => void };
    if (typeof M.module !== "function") {
      throw new Error("serve --experimental-test-module-mocks: il banco finge solo il database");
    }
    M.module(pathToFileURL(path.join(RADICE, "src", "db", "drizzle.ts")).href, {
      namedExports: { db: drizzleFinto },
    });
    caricato = import("../src/app/api/[[...route]]/libro-collaborativo");
  }
  return caricato;
};

// l'identità del banco: dalla 452 (postilla) il server fissa l'autore
// dell'operazione dalla sessione, quindi ogni spedizione dichiara CHI sta
// scrivendo — la sessione non è ciò che si prova qui, è il mittente
let sessioneCorrente = "lettori-del-banco";
type Middleware = (c: { set: (chiave: string, valore: unknown) => void }, prossima: () => Promise<void>) => Promise<void>;
const autenticazioneFinta: Middleware = async (c, prossima) => {
  c.set("authUser", { token: { id: sessioneCorrente } });
  await prossima();
};

const op = (autore: string, clock: number, campo: "titolo" | "testo", valore: string) => ({
  id: `${autore}-${clock}-${campo}`,
  autore,
  clock,
  pagina: "pagina-1",
  campo,
  valore,
});

test("due istanze della rotta condividono SOLO le righe: la fusione sopravvive al riavvio", async () => {
  const { createLibroCollaborativoRoute } = await modulo();
  righe.clear();
  // il banco PRIMA del riavvio: riceve le scritture di due sessioni
  const bancoVivo = createLibroCollaborativoRoute({ authenticate: autenticazioneFinta as never, autorizza: async () => true });
  const ricevi = async (chi: string, corpo: Record<string, unknown>) => {
    sessioneCorrente = chi; // 452: il server confronta l'autore colla sessione
    return bancoVivo.request("/il-mio-progetto/operazioni", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
  };
  await ricevi("anna", { operazioni: [op("anna", 1, "titolo", "Capitolo primo")], ruoli: { anna: "autore" } });
  await ricevi("bruno", { operazioni: [op("bruno", 1, "testo", "C'era una volta")], ruoli: { bruno: "autore" } });

  // ── IL RIAVVIO ── una NUOVA istanza della rotta: nessuna memoria in
  // comune col banco vivo, solo le righe del database
  const bancoRiavviato = createLibroCollaborativoRoute({ authenticate: autenticazioneFinta as never, autorizza: async () => true });
  const risposta = await bancoRiavviato.request("/il-mio-progetto", { method: "GET" });
  assert.equal(risposta.status, 200);
  const stato = (await risposta.json()) as {
    operazioni: Array<{ autore: string; campo: string; valore: string }>;
    pagine: Record<string, Record<string, { valore: string } | undefined>>;
  };
  assert.equal(stato.operazioni.length, 2, "entrambe le operazioni sono nelle righe");
  assert.equal(stato.pagine["pagina-1"]?.titolo?.valore, "Capitolo primo");
  assert.equal(stato.pagine["pagina-1"]?.testo?.valore, "C'era una volta");
});

test("il riavvio non perde nemmeno la riconnessione: lo stesso op id non si duplica", async () => {
  const { createLibroCollaborativoRoute } = await modulo();
  righe.clear();
  const banco = createLibroCollaborativoRoute({ authenticate: autenticazioneFinta as never, autorizza: async () => true });
  sessioneCorrente = "anna"; // 452: la sessione coincide con l'autore dell'operazione
  const corpo = { operazioni: [op("anna", 1, "titolo", "Capitolo primo")], ruoli: { anna: "autore" } };
  await banco.request("/libro-di-prova/operazioni", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo),
  });
  // la sessione si risincronizza e rispedisce la STESSA operazione
  await banco.request("/libro-di-prova/operazioni", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo),
  });
  const risposta = await banco.request("/libro-di-prova", { method: "GET" });
  const stato = (await risposta.json()) as { operazioni: unknown[] };
  assert.equal(stato.operazioni.length, 1, "la fusione non duplica: il banco può ripartire quante volte vuole");
});

test("il sorgente non contiene più la mappa di processo: il riavvio non ha niente da perdere", async () => {
  const { readFileSync } = await import("node:fs");
  const sorgente = readFileSync(
    path.join(RADICE, "src", "app", "api", "[[...route]]", "libro-collaborativo.ts"),
    "utf8",
  );
  assert.ok(!sorgente.includes("libriInMemoria"), "la mappa di processo è andata");
  assert.ok(!sorgente.includes("new Map"), "nessun stato di processo nella rotta");
  assert.ok(sorgente.includes("libriCollaborativi"), "lo stato sta nelle righe");
});

// ── IL TAMPONE D'EMERGENZA (collaudo della voce 151, 15/9) ──
// Prima: chiunque fosse autenticato leggeva e SCRIVEVA il libro di altri.
// Ora: chi non è autorizzato prende 404 senza rivelare l'esistenza, e le
// scritture dell'estraneo non toccano il deposito.
test("il tampone: un estraneo prende 404 in lettura e in scrittura, il deposito non si tocca", async () => {
  const { createLibroCollaborativoRoute } = await modulo();
  const scritte = [];
  const bancoChiuso = createLibroCollaborativoRoute({
    authenticate: autenticazioneFinta as never,
    autorizza: async () => false,
    scrittura: async (id, libro) => {
      scritte.push({ id, libro });
    },
  });
  const letto = await bancoChiuso.request("/libro-estraneo", { method: "GET" });
  assert.equal(letto.status, 404, JSON.stringify(await letto.text()));
  const scritto = await bancoChiuso.request("/libro-estraneo/operazioni", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ operazioni: [{ id: "op-x", autore: "estraneo", clock: 1, pagina: "1", campo: "titolo", valore: "SCRITTO DALL'ESTRANEO" }], ruoli: { estraneo: "autore" } }),
  });
  assert.equal(scritto.status, 404, JSON.stringify(await scritto.text()));
  assert.equal(scritte.length, 0, "il deposito non deve ricevere scritture");
});
