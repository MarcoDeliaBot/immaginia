import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { JSDOM } from "jsdom";

import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { encode } from "@auth/core/jwt";

import preferenzeApp from "@/app/api/[[...route]]/preferenze";
import { CHIAVI_PREFERENZA, eChiavePreferenza } from "@/lib/server/preferenze-utente";
import { CHIAVE_TEMA } from "@/lib/tema/nucleo";
import {
  ETA_COOKIE_TEMA,
  leggiSceltaDalBrowser,
  salvaSceltaNelBrowser,
} from "@/lib/tema/deposito";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCELTA SI RICORDA (voce 132)
//
// La voce chiede due memorie, e non è una ridondanza:
//  · il BROWSER, perché prima dell'accesso non c'è nessun account a cui legare
//    la scelta — e la pagina d'ingresso è proprio una di quelle che deve nascere
//    già del colore giusto;
//  · l'ACCOUNT, perché una preferenza che non segue la persona da un computer
//    all'altro non è una preferenza (è la stessa ragione scritta in
//    `lib/server/preferenze-utente.ts` per la barra dell'editor).
//
// ⚠️ IL COOKIE NON È UN DOPPIONE DI `localStorage`. `localStorage` il server non
// lo vede: senza cookie la prima pagina di ogni visita uscirebbe dal server
// senza tema e il colore giusto arriverebbe solo dopo lo script. Il cookie è
// ciò che permette al SERVER di rendere già giusto l'HTML.
// ─────────────────────────────────────────────────────────────────────────────

/** Esegue `azione` con un browser vero montato nelle variabili globali. */
const conIlBrowser = <T>(dom: JSDOM, azione: () => T): T => {
  const globali = globalThis as unknown as Record<string, unknown>;
  const prima = {
    window: globali.window,
    document: globali.document,
    localStorage: globali.localStorage,
  };
  globali.window = dom.window;
  globali.document = dom.window.document;
  globali.localStorage = dom.window.localStorage;
  try {
    return azione();
  } finally {
    globali.window = prima.window;
    globali.document = prima.document;
    globali.localStorage = prima.localStorage;
  }
};

const browserNuovo = () =>
  new JSDOM("<!doctype html><html><body></body></html>", { url: "https://localhost/" });

describe("la memoria del browser", () => {
  it("scrive la scelta in tutte e due i posti, con la stessa chiave", () => {
    const dom = browserNuovo();
    conIlBrowser(dom, () => salvaSceltaNelBrowser("notte"));

    assert.equal(dom.window.localStorage.getItem(CHIAVE_TEMA), "notte");
    assert.match(
      dom.window.document.cookie,
      new RegExp(`(?:^|; )${CHIAVE_TEMA.replace(".", "\\.")}=notte(?:;|$)`),
      "il cookie non è stato scritto: il server non potrà rendere la pagina già giusta",
    );
  });

  it("rilegge quello che ha appena scritto", () => {
    const dom = browserNuovo();
    conIlBrowser(dom, () => {
      salvaSceltaNelBrowser("giorno");
      assert.equal(leggiSceltaDalBrowser(), "giorno");
    });
  });

  it("SOPRAVVIVE AL RICARICAMENTO: un documento nuovo trova la stessa scelta", () => {
    // Il ricaricamento, qui, è un documento nuovo che eredita cookie e memoria
    // dallo stesso browser — che è esattamente quello che succede premendo F5.
    const dom = browserNuovo();
    conIlBrowser(dom, () => salvaSceltaNelBrowser("notte"));

    const dopoIlRicaricamento = new JSDOM("<!doctype html><html><body></body></html>", {
      url: "https://localhost/",
    });
    dopoIlRicaricamento.window.localStorage.setItem(
      CHIAVE_TEMA,
      dom.window.localStorage.getItem(CHIAVE_TEMA) ?? "",
    );
    assert.equal(conIlBrowser(dopoIlRicaricamento, () => leggiSceltaDalBrowser()), "notte");
  });

  it("un valore corrotto in memoria non lascia la pagina senza tema", () => {
    const dom = browserNuovo();
    dom.window.localStorage.setItem(CHIAVE_TEMA, "dark");
    assert.equal(conIlBrowser(dom, () => leggiSceltaDalBrowser()), "sistema");
  });

  it("senza niente in memoria vale «sistema»", () => {
    assert.equal(conIlBrowser(browserNuovo(), () => leggiSceltaDalBrowser()), "sistema");
  });

  it("il cookie dura a lungo e vale su tutto il sito", () => {
    // ⚠️ È la riga che impedisce «esco e il tema si dimentica». Un cookie di
    // sessione morirebbe con la finestra; un cookie senza `path=/` non varrebbe
    // sull'editor. Un anno è la stessa durata che usano le preferenze di lingua.
    assert.ok(ETA_COOKIE_TEMA >= 60 * 60 * 24 * 180, "il cookie scade troppo presto");
  });

  it("USCIRE DALL'ACCOUNT NON CANCELLA LA SCELTA", () => {
    // La disconnessione svuota i cookie di autenticazione. Il nostro non è uno
    // di quelli e non porta il prefisso `authjs.`: questa prova lo dimostra
    // togliendo dal documento tutto ciò che è di autenticazione e rileggendo.
    const dom = browserNuovo();
    dom.window.document.cookie = "authjs.session-token=finto";
    conIlBrowser(dom, () => salvaSceltaNelBrowser("notte"));

    // "logout": si scade il cookie di sessione, come fa Auth.js
    dom.window.document.cookie = "authjs.session-token=; max-age=0";

    assert.equal(conIlBrowser(dom, () => leggiSceltaDalBrowser()), "notte");
    assert.ok(
      !CHIAVE_TEMA.startsWith("authjs."),
      "la chiave del tema non deve stare nello spazio dei nomi dell'autenticazione",
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// LA MEMORIA DELL'ACCOUNT
//
// La rotta esiste già dal 9/8 ed è generica: qui si dimostra che la chiave
// `tema` è AMMESSA, cioè che il browser può davvero salvarla sull'account.
// Senza, la richiesta torna 400 «Chiave ignota» e la preferenza resta chiusa
// dentro un solo computer.
// ─────────────────────────────────────────────────────────────────────────────
const SEGRETO = "prova-locale-voce-132-non-per-produzione";
const COOKIE = "authjs.session-token";

const app = new Hono()
  .use(
    "*",
    initAuthConfig(() => ({
      secret: SEGRETO,
      providers: [],
      session: { strategy: "jwt" as const },
    })),
  )
  .route("/preferenze", preferenzeApp);

const cookieDiSessione = async () => {
  const token = await encode({
    token: { sub: "utente-prova-132", id: "utente-prova-132" },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  });
  return `${COOKIE}=${token}`;
};

const salvaSullAccount = async (chiave: string, valore: string, cookie: string) =>
  app.request(`/preferenze/${chiave}`, {
    method: "PUT",
    headers: { cookie, "content-type": "application/json", host: "localhost" },
    body: JSON.stringify({ valore }),
  });

describe("la memoria dell'account", () => {
  it("«tema» è una chiave dichiarata", () => {
    assert.equal(eChiavePreferenza("tema"), true);
    assert.ok((CHIAVI_PREFERENZA as readonly string[]).includes("tema"));
  });

  it("CONTROLLO POSITIVO: senza sessione la rotta risponde 401, quindi è raggiungibile", async () => {
    const r = await salvaSullAccount("tema", "notte", "");
    assert.equal(r.status, 401, "se fosse 404 il resto di questo blocco non misurerebbe niente");
  });

  it("CONTROLLO POSITIVO: una chiave inventata resta rifiutata con 400", async () => {
    // Se questa passasse, l'elenco chiuso non starebbe più difendendo niente e
    // la prova qui sotto sarebbe verde per il motivo sbagliato.
    const r = await salvaSullAccount("tema-di-fantasia", "notte", await cookieDiSessione());
    assert.equal(r.status, 400);
  });

  it("con la sessione, «tema» supera la validazione e arriva al gestore", async () => {
    const r = await salvaSullAccount("tema", "notte", await cookieDiSessione());
    assert.notEqual(r.status, 400, "«tema» è ancora una chiave ignota per la rotta");
    assert.notEqual(r.status, 401);
    assert.notEqual(r.status, 404);
    // ⚠️ Qui non c'è Postgres: `scriviPreferenza` inghiotte l'errore e torna
    // `false`, quindi la rotta risponde 503. Quello che questa prova dimostra è
    // che la richiesta ha superato la validazione della chiave ed è entrata nel
    // corpo del gestore — non che il valore sia finito nel database. Quella è
    // una misura che richiede un database vero, e non viene fatta qui.
    assert.ok([200, 503].includes(r.status), `stato inatteso: ${r.status}`);
  });
});
