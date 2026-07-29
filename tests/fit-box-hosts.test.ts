import { describe, it } from "node:test";
import assert from "node:assert/strict";

// La regola di ammissione della rotta /api/fit-box, isolata: e' la riga che ha
// fatto rispondere «controlla la connessione» mentre la connessione stava
// benissimo. Il server rifiutava i file DEI NOSTRI UTENTI perche' i loro domini
// non erano nell'elenco nato per le CDN di foto libere.
const hostNostro = (host: string): boolean => {
  if (/^pub-[a-z0-9]+\.r2\.dev$/i.test(host)) return true;
  if (host === "utfs.io" || host.endsWith(".utfs.io")) return true;
  if (host.endsWith(".ufs.sh")) return true;
  return false;
};

describe("Quali domini può leggere «Adatta il riquadro»", () => {
  it("il nostro spazio, in tutte le forme che ha avuto", () => {
    assert.equal(hostNostro("pub-0b7e9d4d208f412bb5fda229dbe704e5.r2.dev"), true);
    assert.equal(hostNostro("utfs.io"), true);
    assert.equal(hostNostro("abc123.ufs.sh"), true);
  });

  it("e nient'altro: e' la protezione contro le richieste pilotate", () => {
    // Se bastasse un indirizzo qualsiasi, chiunque potrebbe far bussare il
    // nostro server dove vuole — reti interne comprese.
    assert.equal(hostNostro("192.168.1.1"), false);
    assert.equal(hostNostro("localhost"), false);
    assert.equal(hostNostro("r2.dev.attaccante.example"), false);
    assert.equal(hostNostro("pub-abc.r2.dev.attaccante.example"), false);
    assert.equal(hostNostro("utfs.io.attaccante.example"), false);
  });
});

describe("Lo spostamento dopo il ritaglio: il soggetto NON si muove", () => {
  // La formula che era sbagliata di segno: togliendo 40 pixel da sinistra, il
  // primo pixel rimasto era il 40° — quindi l'oggetto va spostato IN AVANTI di
  // 40, non indietro. Con il segno invertito l'immagine saltava di 80.
  const nuovaPosizione = (
    left: number,
    dx: number,
    scala: number,
    angolo = 0,
  ): number => {
    const rad = (angolo * Math.PI) / 180;
    return left + dx * scala * Math.cos(rad);
  };

  it("compensa esattamente il margine tolto", () => {
    assert.equal(nuovaPosizione(100, 40, 1), 140);
    assert.equal(nuovaPosizione(100, 40, 2), 180);
  });

  it("non si muove se non è stato tolto niente", () => {
    assert.equal(nuovaPosizione(100, 0, 3), 100);
  });

  it("su un'immagine ruotata di 180° lo spostamento si inverte da solo", () => {
    assert.equal(Math.round(nuovaPosizione(100, 40, 1, 180)), 60);
  });
});
