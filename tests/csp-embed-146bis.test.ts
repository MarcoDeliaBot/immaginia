import assert from "node:assert/strict";
import { test } from "node:test";
import nextConfig from "../next.config.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// L'ECCEZIONE CSP PER /d/:id/embed (incarico 146-bis)
//
// La pagina embed è fatta per stare nell'iframe di un altro sito: per la SOLA
// rotta la CSP porta `frame-ancestors *`; ogni altra rotta resta a 'self'
// (misurato in produzione il 4/9 e sul server di prova il 5/9).
//
// SEMANTICA MISURATA (5/9, next start sul box): Next applica TUTTE le regole
// di headers() che combaciano e l'ULTIMA vince per chiave — con l'eccezione
// PRIMA la risposta portava comunque la regola generale, pur avendo il
// routes-manifest.json corretto. Il matcher qui sotto replica questa semantica
// (unione in ordine, ultima vince) e arrossisce se l'ordine torna quello
// sbagliato: quella è la controprova della lettera, invertita dalla misura.
//
// X-FRAME-OPTIONS: la regola generale lo mette su /:path* e headers() non può
// toglierlo per una sola sottorotta (misurato: nessuna semantica di rimozione).
// Resta SAMEORIGIN anche sull'embed ed è INERENTE lì: dove la CSP porta
// frame-ancestors, i browser ignorano X-Frame-Options (spec HTML/MDN:
// frame-ancestors obsoleta X-Frame-Options). La riga che lo toglierebbe del
// tutto (decisione a ZCode/Marco) è dichiarata nella ricevuta del Cantiere.
// ─────────────────────────────────────────────────────────────────────────────

type Intestazione = { key: string; value: string };
type Regola = { source: string; headers: Intestazione[] };

const config = nextConfig as unknown as {
  headers: () => Promise<Regola[]>;
};

// Il matching copre i DUE soli sorgenti presenti in next.config.mjs:
// `/:path*` (tutto) e `/d/:id/embed` (un segmento libero fra /d/ e /embed).
function combacia(source: string, percorso: string): boolean {
  if (source === "/:path*") return true;
  return new RegExp("^" + source.replace(/:[^/]+/g, "[^/]+") + "$").test(percorso);
}

// Unione in ordine delle regole che combaciano: l'ultima vince per chiave,
// come misurato su next start (vedi in testa).
async function intestazioni(percorso: string): Promise<Map<string, string>> {
  const mappa = new Map<string, string>();
  for (const regola of await config.headers()) {
    if (combacia(regola.source, percorso)) {
      for (const h of regola.headers) mappa.set(h.key, h.value);
    }
  }
  if (mappa.size === 0) throw new Error(`nessuna regola headers() per ${percorso}`);
  return mappa;
}

function csp(mappa: Map<string, string>): string {
  const valore = mappa.get("Content-Security-Policy");
  assert.ok(valore, "manca la Content-Security-Policy");
  return valore;
}

test("l'embed /d/abc/embed permette frame-ancestors * vincendo sulla regola generale", async () => {
  const mappa = await intestazioni("/d/abc/embed");
  assert.ok(
    csp(mappa).includes("frame-ancestors *"),
    "l'embed deve permettere frame-ancestors *",
  );
  assert.ok(
    !csp(mappa).includes("frame-ancestors 'self'"),
    "l'embed non deve tenere frame-ancestors 'self'",
  );
  // Presente ma inerente: la direttiva frame-ancestors lo fa ignorare dai
  // browser (vedi nota in testa). Non è togliibile da headers() per rotta.
  assert.equal(mappa.get("X-Frame-Options"), "SAMEORIGIN");
});

test("la rotta di dettaglio /d/abc resta chiusa: frame-ancestors 'self' e SAMEORIGIN", async () => {
  const mappa = await intestazioni("/d/abc");
  assert.ok(csp(mappa).includes("frame-ancestors 'self'"));
  assert.equal(mappa.get("X-Frame-Options"), "SAMEORIGIN");
});

test("la home resta chiusa come prima: frame-ancestors 'self' e SAMEORIGIN", async () => {
  const mappa = await intestazioni("/");
  assert.ok(csp(mappa).includes("frame-ancestors 'self'"));
  assert.equal(mappa.get("X-Frame-Options"), "SAMEORIGIN");
});

test("l'embed cambia SOLO frame-ancestors: ogni altra direttiva e intestazione è identica", async () => {
  const generale = csp(await intestazioni("/")).split("; ");
  const embed = csp(await intestazioni("/d/abc/embed")).split("; ");
  assert.equal(generale.length, embed.length, "stesso numero di direttive");
  generale.forEach((direttiva, i) => {
    if (direttiva.startsWith("frame-ancestors ")) {
      assert.equal(embed[i], "frame-ancestors *");
    } else {
      assert.equal(embed[i], direttiva, `direttiva ${i} cambiata: ${direttiva}`);
    }
  });
  const chiave = (h: Intestazione) => h.key;
  const senzaCseXfo = (h: Intestazione) =>
    h.key !== "Content-Security-Policy" && h.key !== "X-Frame-Options";
  const genericheGenerale = (await config.headers())
    .find((r) => r.source === "/:path*")!
    .headers.filter(senzaCseXfo)
    .map(chiave)
    .sort();
  const genericheEmbed = (await config.headers())
    .find((r) => r.source === "/d/:id/embed")!
    .headers.filter(senzaCseXfo)
    .map(chiave)
    .sort();
  assert.deepEqual(
    genericheEmbed,
    genericheGenerale,
    "la regola embed non deve aggiungere né togliere intestazioni (X-Frame-Options esclusa apposta)",
  );
});

test("l'eccezione sta DOPO la regola generale: rimettendola prima, l'embed arrossisce", async () => {
  const regole = await config.headers();
  assert.equal(regole[0].source, "/:path*");
  assert.equal(regole[1].source, "/d/:id/embed");
});
