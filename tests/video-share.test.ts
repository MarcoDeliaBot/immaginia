import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import {
  condividiVideo,
  fileDaBlobUrl,
  puoCondividere,
} from "../src/features/video/share";

// ─────────────────────────────────────────────────────────────────────────────
// La condivisione nativa ha regole sottili, e sbagliarle non produce un errore
// visibile: produce un pulsante che non fa niente, oppure un messaggio rosso
// mostrato a chi ha semplicemente cambiato idea.
//
// Qui si fissano le tre che contano:
//  1) il supporto si chiede con il FILE vero, non col tipo;
//  2) un browser che LANCIA invece di rispondere «no» va trattato come un no;
//  3) chiudere il foglio di condivisione NON è un errore.
// ─────────────────────────────────────────────────────────────────────────────

const originale = globalThis.navigator;

/** Sostituisce `navigator` con uno finto per la durata di una prova. */
const conNavigator = (finto: unknown) => {
  Object.defineProperty(globalThis, "navigator", {
    value: finto,
    configurable: true,
    writable: true,
  });
};

afterEach(() => {
  Object.defineProperty(globalThis, "navigator", {
    value: originale,
    configurable: true,
    writable: true,
  });
});

const video = () =>
  new File([new Uint8Array([0, 0, 0, 1])], "movie.mp4", { type: "video/mp4" });

describe("il browser sa condividere questo file?", () => {
  it("no, se non esiste né share né canShare", () => {
    conNavigator({});
    assert.equal(puoCondividere(video()), false);
  });

  it("no, se c'è share ma non canShare: senza il controllo si aprirebbe alla cieca", () => {
    conNavigator({ share: async () => {} });
    assert.equal(puoCondividere(video()), false);
  });

  it("sì, quando canShare accetta il file", () => {
    conNavigator({ share: async () => {}, canShare: () => true });
    assert.equal(puoCondividere(video()), true);
  });

  it("no, quando canShare rifiuta — è il caso del desktop", () => {
    conNavigator({ share: async () => {}, canShare: () => false });
    assert.equal(puoCondividere(video()), false);
  });

  it("un browser che LANCIA invece di rispondere «no» vale come un no", () => {
    // Succede davvero su alcune versioni: un'eccezione qui non deve far
    // cadere l'interfaccia, deve solo nascondere il pulsante.
    conNavigator({
      share: async () => {},
      canShare: () => {
        throw new TypeError("non supportato");
      },
    });
    assert.equal(puoCondividere(video()), false);
  });

  it("la domanda si fa col FILE, non col tipo", () => {
    // Un browser può accettare un'immagine e rifiutare un video grande: se
    // chiedessimo «sai condividere i file?» in astratto avremmo la risposta
    // sbagliata proprio nel caso che ci interessa.
    let ricevuto: unknown = null;
    conNavigator({
      share: async () => {},
      canShare: (d: { files?: File[] }) => {
        ricevuto = d.files?.[0];
        return true;
      },
    });
    const f = video();
    puoCondividere(f);
    assert.equal(ricevuto, f, "canShare riceve proprio quel file");
  });
});

describe("condividere", () => {
  it("senza supporto lo dice, invece di provarci", async () => {
    conNavigator({});
    assert.equal(await condividiVideo(video(), "Titolo"), "non-supportato");
  });

  it("con successo torna «condiviso» e passa file e titolo", async () => {
    let payload: { files?: File[]; title?: string } | null = null;
    conNavigator({
      canShare: () => true,
      share: async (d: { files?: File[]; title?: string }) => {
        payload = d;
      },
    });
    const f = video();
    assert.equal(await condividiVideo(f, "Il mio video"), "condiviso");
    assert.equal(payload!.files?.[0], f);
    assert.equal(payload!.title, "Il mio video");
  });

  it("chiudere il foglio è «annullato», NON un errore", async () => {
    // È la distinzione che evita di mostrare un messaggio rosso a chi ha
    // semplicemente cambiato idea.
    conNavigator({
      canShare: () => true,
      share: async () => {
        throw new DOMException("cambiato idea", "AbortError");
      },
    });
    assert.equal(await condividiVideo(video(), "T"), "annullato");
  });

  it("un guasto vero è «errore»", async () => {
    conNavigator({
      canShare: () => true,
      share: async () => {
        throw new DOMException("qualcosa non va", "NotAllowedError");
      },
    });
    assert.equal(await condividiVideo(video(), "T"), "errore");
  });

  it("anche un'eccezione qualunque è «errore», non una promessa non gestita", async () => {
    conNavigator({
      canShare: () => true,
      share: async () => {
        throw new Error("boom");
      },
    });
    assert.equal(await condividiVideo(video(), "T"), "errore");
  });
});

describe("dal blob URL al file", () => {
  it("una URL irraggiungibile torna null invece di far cadere tutto", async () => {
    const fetchOriginale = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw new Error("non raggiungibile");
    }) as typeof fetch;
    assert.equal(await fileDaBlobUrl("blob:inventata", "movie.mp4"), null);
    globalThis.fetch = fetchOriginale;
  });

  it("conserva nome e tipo", async () => {
    const fetchOriginale = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { "content-type": "video/mp4" },
      })) as typeof fetch;
    const f = await fileDaBlobUrl("blob:finta", "montaggio.mp4");
    assert.ok(f);
    assert.equal(f.name, "montaggio.mp4");
    assert.equal(f.type, "video/mp4");
    globalThis.fetch = fetchOriginale;
  });
});
