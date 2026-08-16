import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { JSDOM } from "jsdom";

import { CHIAVE_TEMA } from "@/lib/tema/nucleo";
import { avviaMotoreTema } from "@/lib/tema/motore";

// ─────────────────────────────────────────────────────────────────────────────
// IL MOTORE DEL TEMA — UNO SOLO, E VIVO (voce 132)
//
// ── PERCHÉ IL COMPORTAMENTO STA QUI E NON DENTRO IL COMPONENTE REACT ──
// La parte difficile di questa voce non è disegnare un interruttore: è che
// «Sistema» resti VIVO. Chi sceglie Sistema alle tre del pomeriggio deve
// vedere la pagina passare al buio da sola quando il sistema operativo lo fa,
// senza ricaricare; e chi ha scelto Giorno deve NON vederla passare, mai.
// Sono due comportamenti opposti sullo stesso evento, e sono la sorgente più
// probabile di regressione dell'intera voce.
//
// Tenerli dentro un `useEffect` vorrebbe dire poterli misurare solo montando
// React in un browser finto — cioè con una prova lenta, fragile e che non
// sopravvive a un aggiornamento di React. Il motore è codice normale: si
// accende, gli si cambia il sistema operativo sotto, e si guarda che cosa ha
// scritto sul documento. Il componente React è una fascetta sottile sopra
// questo, e non ha logica propria da sbagliare.
// ─────────────────────────────────────────────────────────────────────────────

type Ascoltatore = (evento: { matches: boolean }) => void;

/** Un `matchMedia` pilotabile: si può cambiare idea al sistema operativo. */
const sistemaOperativoFinto = (scuroAllInizio: boolean) => {
  const ascoltatori = new Set<Ascoltatore>();
  let scuro = scuroAllInizio;
  return {
    quantiAscoltano: () => ascoltatori.size,
    /** Il sistema operativo cambia modalità, come alle 19 di sera. */
    passaA(nuovoScuro: boolean) {
      scuro = nuovoScuro;
      for (const a of [...ascoltatori]) a({ matches: scuro });
    },
    matchMedia: (query: string) => ({
      media: query,
      get matches() {
        return query.includes("dark") ? scuro : false;
      },
      addEventListener: (_tipo: string, a: Ascoltatore) => ascoltatori.add(a),
      removeEventListener: (_tipo: string, a: Ascoltatore) => ascoltatori.delete(a),
    }),
  };
};

const browser = (opzioni: { memoria?: string; sistemaScuro?: boolean }) => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://localhost/",
  });
  if (opzioni.memoria) dom.window.localStorage.setItem(CHIAVE_TEMA, opzioni.memoria);
  const so = sistemaOperativoFinto(opzioni.sistemaScuro === true);
  Object.defineProperty(dom.window, "matchMedia", { value: so.matchMedia });
  return { dom, so, radice: dom.window.document.documentElement };
};

describe("all'accensione il motore applica quello che era stato scelto", () => {
  it("con «notte» in memoria scrive notte, qualunque cosa dica il sistema", () => {
    const { dom, radice } = browser({ memoria: "notte", sistemaScuro: false });
    const motore = avviaMotoreTema(dom.window);
    assert.equal(motore.stato().scelta, "notte");
    assert.equal(motore.stato().tema, "notte");
    assert.equal(radice.getAttribute("data-tema"), "notte");
    motore.ferma();
  });

  it("senza memoria vale «sistema», e il tema lo detta il sistema", () => {
    const { dom, radice } = browser({ sistemaScuro: true });
    const motore = avviaMotoreTema(dom.window);
    assert.equal(motore.stato().scelta, "sistema");
    assert.equal(radice.getAttribute("data-tema"), "notte");
    motore.ferma();
  });
});

describe("«Sistema» resta vivo", () => {
  it("il sistema operativo passa al buio e la pagina lo segue, senza ricaricare", () => {
    const { dom, so, radice } = browser({ memoria: "sistema", sistemaScuro: false });
    const motore = avviaMotoreTema(dom.window);
    assert.equal(radice.getAttribute("data-tema"), "giorno");

    so.passaA(true);

    assert.equal(radice.getAttribute("data-tema"), "notte", "la pagina non ha seguito il sistema");
    assert.equal(radice.classList.contains("dark"), true);
    assert.equal(motore.stato().tema, "notte");
    // ⚠️ La SCELTA non cambia: resta «sistema». Se il motore la riscrivesse a
    // «notte» l'utente perderebbe l'automatismo dopo il primo tramonto.
    assert.equal(motore.stato().scelta, "sistema");
    motore.ferma();
  });

  it("e torna indietro quando il sistema torna chiaro", () => {
    const { dom, so, radice } = browser({ memoria: "sistema", sistemaScuro: true });
    const motore = avviaMotoreTema(dom.window);
    so.passaA(false);
    assert.equal(radice.getAttribute("data-tema"), "giorno");
    motore.ferma();
  });
});

describe("una scelta esplicita è un ORDINE, non un suggerimento", () => {
  it("scelto «Giorno», il sistema che passa al buio NON cambia la pagina", () => {
    // È la riga che difende il requisito scritto nella voce.
    const { dom, so, radice } = browser({ memoria: "giorno", sistemaScuro: false });
    const motore = avviaMotoreTema(dom.window);

    so.passaA(true);

    assert.equal(radice.getAttribute("data-tema"), "giorno", "una scelta esplicita è stata scavalcata");
    assert.equal(motore.stato().scelta, "giorno");
    motore.ferma();
  });

  it("scelto «Notte», il sistema che torna chiaro NON schiarisce la pagina", () => {
    const { dom, so, radice } = browser({ memoria: "notte", sistemaScuro: true });
    const motore = avviaMotoreTema(dom.window);
    so.passaA(false);
    assert.equal(radice.getAttribute("data-tema"), "notte");
    motore.ferma();
  });
});

describe("cambiare scelta a pagina aperta", () => {
  it("applica subito, ricorda, e avvisa chi ascolta", () => {
    const { dom, radice } = browser({ memoria: "giorno", sistemaScuro: true });
    const motore = avviaMotoreTema(dom.window);

    const visti: string[] = [];
    const disiscrivi = motore.sottoscrivi(() => visti.push(motore.stato().tema));

    motore.imposta("notte");

    assert.equal(radice.getAttribute("data-tema"), "notte");
    assert.equal(dom.window.localStorage.getItem(CHIAVE_TEMA), "notte");
    assert.deepEqual(visti, ["notte"], "chi ascolta non è stato avvisato una volta sola");

    disiscrivi();
    motore.ferma();
  });

  it("passando da «Giorno» a «Sistema» l'automatismo si RIACCENDE", () => {
    // Il difetto che questa riga impedisce: ci si iscrive a `matchMedia` una
    // volta sola all'avvio e, dopo una scelta esplicita, si dimentica di
    // riapplicare quando l'utente torna a «Sistema». La pagina resterebbe
    // ferma sull'ultimo colore per sempre.
    const { dom, so, radice } = browser({ memoria: "giorno", sistemaScuro: false });
    const motore = avviaMotoreTema(dom.window);

    so.passaA(true);
    assert.equal(radice.getAttribute("data-tema"), "giorno");

    motore.imposta("sistema");
    assert.equal(radice.getAttribute("data-tema"), "notte", "tornando a Sistema non ha riletto il sistema");

    so.passaA(false);
    assert.equal(radice.getAttribute("data-tema"), "giorno", "l'automatismo non si è riacceso");
    motore.ferma();
  });
});

describe("un motore solo, e che si spegne", () => {
  it("ascolta il sistema operativo una volta sola, anche con più iscritti", () => {
    // Un ascoltatore per componente montato è il modo in cui una pagina con
    // dieci interruttori finisce a fare dieci volte lo stesso lavoro a ogni
    // tramonto.
    const { dom, so } = browser({ memoria: "sistema" });
    const motore = avviaMotoreTema(dom.window);
    const a = motore.sottoscrivi(() => {});
    const b = motore.sottoscrivi(() => {});
    assert.equal(so.quantiAscoltano(), 1);
    a();
    b();
    motore.ferma();
  });

  it("spegnendosi lascia il sistema operativo senza ascoltatori appesi", () => {
    const { dom, so } = browser({ memoria: "sistema" });
    const motore = avviaMotoreTema(dom.window);
    assert.equal(so.quantiAscoltano(), 1);
    motore.ferma();
    assert.equal(so.quantiAscoltano(), 0, "l'ascoltatore è rimasto appeso dopo lo spegnimento");
  });

  it("acceso due volte sulla stessa finestra resta UNO", () => {
    // La navigazione dell'App Router rimonta i layout: se ogni montaggio
    // accendesse un motore nuovo, gli ascoltatori crescerebbero a ogni pagina.
    const { dom, so } = browser({ memoria: "sistema" });
    const primo = avviaMotoreTema(dom.window);
    const secondo = avviaMotoreTema(dom.window);
    assert.equal(primo, secondo, "due motori diversi sulla stessa finestra");
    assert.equal(so.quantiAscoltano(), 1);
    primo.ferma();
  });
});
