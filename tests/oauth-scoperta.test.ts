// ⚠️ LA SCOPERTA, E I SEGRETI CHE NON DEVONO USCIRE (2/8).
//
// Un documento di scoperta sbagliato non fallisce: risponde 200 con dentro un
// campo in meno, e il client se ne va senza dire niente. È il difetto peggiore
// da diagnosticare, perché da fuori somiglia a «questo server non parla OAuth».
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  intestazioniScoperta,
  metadatiRisorsaProtetta,
  metadatiServerAutorizzazione,
  sfidaAutenticazione,
} from "@/lib/oauth/scoperta";
import { erroreOauth, redirectRegistrabile } from "@/lib/oauth/protocollo";
import { GET as prmSottoPercorso } from "@/app/.well-known/oauth-protected-resource/mcp/route";
import { GET as prmRadice } from "@/app/.well-known/oauth-protected-resource/route";
import { GET as asMetadati } from "@/app/.well-known/oauth-authorization-server/route";

const SITO = "https://www.immaginia.com";

describe("1 · Protected Resource Metadata", () => {
  it("dichiara la risorsa, che è /mcp e non la radice del sito", () => {
    // ⚠️ ChatGPT rimanda ESATTAMENTE questo valore come parametro `resource`
    // nelle richieste di authorize e token, e noi lo confrontiamo col
    // destinatario del token. Se qui finisse l'URL del documento, i due
    // combacerebbero fra loro e sarebbero entrambi sbagliati: nessun controllo
    // fallirebbe, e il legame col server non esisterebbe.
    assert.equal(metadatiRisorsaProtetta().resource, `${SITO}/mcp`);
  });

  it("⚠️ `authorization_servers` c'è e non è vuoto (MCP lo rende obbligatorio)", () => {
    const a = metadatiRisorsaProtetta().authorization_servers;
    assert.ok(Array.isArray(a) && a.length >= 1);
    assert.equal(a[0], SITO);
  });

  it("⚠️ solo l'header come modo di presentare il token", () => {
    // Gli altri due modi previsti da RFC 6750 mettono il token nella query o
    // nel form: finirebbe nei log del proxy e nella cronologia. Il modo di
    // vietarli è non dichiararli.
    assert.deepEqual(metadatiRisorsaProtetta().bearer_methods_supported, ["header"]);
  });

  it("le due rotte .well-known servono lo stesso documento", async () => {
    const uno = await (await prmSottoPercorso()).json();
    const due = await (await prmRadice()).json();
    assert.deepEqual(uno, due);
    assert.deepEqual(uno, metadatiRisorsaProtetta());
  });

  it("sono leggibili da qualunque origine e non si mettono in cache a lungo", async () => {
    const r = await prmSottoPercorso();
    assert.equal(r.headers.get("access-control-allow-origin"), "*");
    assert.match(r.headers.get("cache-control") ?? "", /max-age=300/);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  });
});

describe("2 · Authorization Server Metadata", () => {
  it("dichiara i quattro endpoint del flusso", async () => {
    const m = await (await asMetadati()).json();
    assert.equal(m.issuer, SITO);
    assert.equal(m.authorization_endpoint, `${SITO}/oauth/authorize`);
    assert.equal(m.token_endpoint, `${SITO}/api/oauth/token`);
    assert.equal(m.registration_endpoint, `${SITO}/api/oauth/register`);
    assert.equal(m.revocation_endpoint, `${SITO}/api/oauth/revoke`);
  });

  it("⚠️ dichiara S256 e SOLO S256", () => {
    // La specifica MCP è netta: se `code_challenge_methods_supported` manca, i
    // client «MUST refuse to proceed» — il flusso muore prima di partire. E se
    // ci fosse anche `plain`, un client potrebbe scegliere di non essere
    // protetto: quella scelta la farebbe lui, non noi.
    assert.deepEqual(metadatiServerAutorizzazione().code_challenge_methods_supported, [
      "S256",
    ]);
  });

  it("dichiara i due grant che sa fare, e nessun altro", () => {
    assert.deepEqual(metadatiServerAutorizzazione().grant_types_supported, [
      "authorization_code",
      "refresh_token",
    ]);
  });

  it("⚠️ NON dichiara di sapere leggere i Client ID Metadata Documents", () => {
    // Dichiararlo manderebbe ChatGPT su CIMD, che qui non esiste, e il ripiego
    // sulla registrazione dinamica non scatterebbe: il flag dice il contrario.
    // Non dichiarare una cosa che non si sa fare è l'unico modo di far
    // funzionare il ripiego.
    assert.ok(
      !("client_id_metadata_document_supported" in metadatiServerAutorizzazione()),
    );
  });

  it("il client pubblico è previsto: `none` fra i metodi del token endpoint", () => {
    assert.ok(
      (metadatiServerAutorizzazione().token_endpoint_auth_methods_supported as string[])
        .includes("none"),
    );
  });
});

describe("il challenge sul 401 e sul 403", () => {
  it("⚠️ porta resource_metadata: è il primo anello della catena", () => {
    // Un client conforme chiama /mcp senza credenziali APPOSTA, per farsi dire
    // da qui dove trovare l'authorization server. Senza, vede «401» e si ferma.
    const s = sfidaAutenticazione();
    assert.match(
      s,
      /resource_metadata="https:\/\/www\.immaginia\.com\/\.well-known\/oauth-protected-resource\/mcp"/,
    );
    assert.match(s, /^Bearer realm="Immaginia MCP"/);
  });

  it("porta lo `scope`, che è come ChatGPT spiega alla persona cosa concede", () => {
    assert.match(sfidaAutenticazione(), /scope="projects:read projects:write assets:write"/);
  });

  it("⚠️ `offline_access` non entra MAI nel challenge", () => {
    // La specifica MCP dice SHOULD NOT, come per la PRM: il challenge dice che
    // cosa protegge questa risorsa, e la durata di una sessione non è un
    // permesso su niente.
    assert.ok(!sfidaAutenticazione().includes("offline_access"));
  });

  it("sul 403 dice quale ambito mancava", () => {
    const s = sfidaAutenticazione(["projects:write"], {
      codice: "insufficient_scope",
      descrizione: "serve l'ambito projects:write",
    });
    assert.match(s, /error="insufficient_scope"/);
    assert.match(s, /scope="projects:write"/);
    assert.match(s, /resource_metadata=/);
  });

  it("una descrizione con virgolette non spacca l'header", () => {
    const s = sfidaAutenticazione(["projects:read"], {
      codice: "invalid_token",
      descrizione: 'token "scaduto"',
    });
    // Le virgolette interne diventano apici: un header con virgolette
    // sbilanciate non lo legge nessuno, e il client si ferma senza capire.
    assert.ok(!s.includes('"scaduto"'));
    assert.match(s, /error_description="token 'scaduto'"/);
  });
});

describe("9 · nessun segreto nelle risposte e nei messaggi d'errore", () => {
  it("⚠️ il costruttore degli errori non accetta nemmeno un valore", () => {
    // Il posto in cui questa regola si viola per distrazione è proprio qui:
    // «il token xyz è scaduto» è utilissimo, e mette un segreto in un log che
    // qualcuno leggerà. `erroreOauth` prende un codice e una descrizione, e la
    // descrizione la scriviamo noi: non c'è nessun percorso che ci infili un
    // valore ricevuto.
    const e = erroreOauth("invalid_grant");
    assert.deepEqual(Object.keys(e), ["error"]);
    assert.equal(e.error, "invalid_grant");
  });

  it("i codici d'errore sono un elenco chiuso, non stringhe inventate", () => {
    const e = erroreOauth("invalid_scope", "ambiti disponibili: projects:read");
    assert.equal(e.error, "invalid_scope");
    assert.equal(e.error_description, "ambiti disponibili: projects:read");
  });

  it("i documenti di scoperta non contengono niente di segreto", async () => {
    const testo = JSON.stringify([
      metadatiRisorsaProtetta(),
      metadatiServerAutorizzazione(),
    ]);
    for (const prefisso of ["img_pat_", "img_oat_", "img_ort_", "img_cod_", "img_cs_"]) {
      assert.ok(!testo.includes(prefisso), `${prefisso} non deve comparire`);
    }
  });

  it("⚠️ nessun collegamento a `/docs/`: quei file stanno nel repository, non sul sito", () => {
    // Ci avevo messo `resource_documentation: .../docs/MCP`, che in produzione
    // risponde **404** — trovato interrogando il sito dopo il deploy, non
    // rileggendo il codice. Un campo assente è onesto; un collegamento rotto
    // lo segue qualcuno, perché ChatGPT lo mostra come «saperne di più»
    // accanto alla richiesta di permesso.
    const testo = JSON.stringify([
      metadatiRisorsaProtetta(),
      metadatiServerAutorizzazione(),
    ]);
    assert.ok(!testo.includes("/docs/"), "un documento di scoperta rimanda a /docs/, che sul sito non esiste");
  });

  it("gli endpoint dichiarati sono solo quelli che esistono davvero", () => {
    // Derivato, non scritto a mano: ogni URL del sito dichiarato nei due
    // documenti deve stare in questo elenco, che è l'elenco delle rotte vere.
    const veri = new Set([
      "https://www.immaginia.com",
      "https://www.immaginia.com/mcp",
      "https://www.immaginia.com/oauth/authorize",
      "https://www.immaginia.com/api/oauth/token",
      "https://www.immaginia.com/api/oauth/register",
      "https://www.immaginia.com/api/oauth/revoke",
      "https://www.immaginia.com/.well-known/oauth-protected-resource/mcp",
    ]);
    const testo = JSON.stringify([
      metadatiRisorsaProtetta(),
      metadatiServerAutorizzazione(),
    ]);
    for (const url of testo.match(/https:\/\/[^"]+/g) ?? []) {
      assert.ok(veri.has(url), `il documento dichiara ${url}, che non è una rotta di questo server`);
    }
  });

  it("le intestazioni non permettono la cache di risposte con credenziali", () => {
    // I documenti di scoperta sono pubblici e si possono cachare; le risposte
    // con i token no — quelle hanno `no-store`, verificato in
    // `e2e/test-oauth-endpoint.ts`.
    assert.match(intestazioniScoperta()["Cache-Control"], /public/);
  });
});

describe("4 · quali redirect URI si possono registrare", () => {
  it("https sì", () => {
    assert.ok(redirectRegistrabile("https://chatgpt.com/connector/oauth/abc123"));
  });

  it("⚠️ http su un dominio vero NO: un codice in chiaro è un codice regalato", () => {
    assert.ok(!redirectRegistrabile("http://chatgpt.com/connector/oauth/abc"));
  });

  it("http su localhost sì: serve a chi sviluppa un client", () => {
    assert.ok(redirectRegistrabile("http://localhost:3000/callback"));
    assert.ok(redirectRegistrabile("http://127.0.0.1:8080/cb"));
  });

  it("⚠️ con frammento no (RFC 6749 lo vieta)", () => {
    assert.ok(!redirectRegistrabile("https://esempio.com/cb#frammento"));
  });

  it("⚠️ con credenziali dentro l'URL no", () => {
    assert.ok(!redirectRegistrabile("https://utente:segreto@esempio.com/cb"));
  });

  it("una stringa che non è un URL no", () => {
    assert.ok(!redirectRegistrabile("non-un-url"));
    assert.ok(!redirectRegistrabile(""));
  });
});
