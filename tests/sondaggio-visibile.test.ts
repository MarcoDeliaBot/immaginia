// ─────────────────────────────────────────────────────────────────────────────
// VOCE 234 — I SONDAGGI GUARDANO SE QUALCUNO STA GUARDANDO.
//
// La prova ha due metà, e servono tutte e due.
//
// ── PRIMA METÀ: IL COMPORTAMENTO ──
// `avviaSondaggioVisibile` non sa niente di React e prende l'ambiente da fuori:
// qui gliene si dà uno finto, con una scheda che si nasconde e si riapre a
// comando. Così la regola si prova per davvero — nessun giro a scheda
// nascosta, un giro SUBITO al ritorno, lo stacco che porta via orologio E
// ascoltatore — invece di provarla leggendo il sorgente.
//
// ── SECONDA METÀ: LE CINQUE SEDI ──
// Una regola giusta che nessuno importa non serve a niente: il difetto della
// voce 234 sta nei cinque sondaggi, non in una funzione. Qui si legge il
// sorgente dei cinque e si pretende che passino tutti dal gancio unico e che
// non sia rimasto un `setInterval` nudo a chiamare il server. Su questa metà,
// prima della cura, le cinque prove erano rosse 5 su 5.
//
// ⚠️ CONTROLLO POSITIVO, e non è decorazione: `admin-publish-panel.tsx` ha DUE
// timer. Quello dei 30 s è un sondaggio e va sotto guardia; quello di 1 s è
// l'OROLOGIO dei secondi a schermo, non chiama nessuna rotta, e sotto guardia
// l'orario si congelerebbe appena la scheda perde il fuoco. L'ultima prova
// pretende che l'orologio sia rimasto un `setInterval` nudo: è verde prima
// della cura e deve restare verde dopo. Una cura che mette sotto guardia anche
// lui rompe questa prova, ed è esattamente quello che deve succedere.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  avviaSondaggioVisibile,
  type AmbienteSondaggio,
} from "@/hooks/use-sondaggio-visibile";

const RADICE = join(dirname(fileURLToPath(import.meta.url)), "..");
const sorgente = (p: string) => readFileSync(join(RADICE, p), "utf8");

/** Una scheda finta: si nasconde, si riapre, e conta chi le sta addosso. */
const banco = () => {
  const conto = { giri: 0, orologi: 0, ascoltatori: 0, passo: 0 };
  let visibile = true;
  let scattoOrologio: (() => void) | null = null;
  let cambioVisibilita: (() => void) | null = null;

  const ambiente: AmbienteSondaggio = {
    visibile: () => visibile,
    aggancia: (gestore) => {
      cambioVisibilita = gestore;
      conto.ascoltatori += 1;
      return () => {
        cambioVisibilita = null;
        conto.ascoltatori -= 1;
      };
    },
    ogni: (ms, giro) => {
      scattoOrologio = giro;
      conto.passo = ms;
      conto.orologi += 1;
      return () => {
        scattoOrologio = null;
        conto.orologi -= 1;
      };
    },
  };

  return {
    conto,
    ambiente,
    giro: () => {
      conto.giri += 1;
    },
    scatta: () => scattoOrologio?.(),
    mostra: () => {
      visibile = true;
      cambioVisibilita?.();
    },
    nascondi: () => {
      visibile = false;
      cambioVisibilita?.();
    },
  };
};

test("a scheda visibile il ritmo è quello di prima: un giro al montaggio e uno per scatto", () => {
  const b = banco();
  avviaSondaggioVisibile(b.giro, 60000, b.ambiente);
  assert.equal(b.conto.giri, 1, "manca il giro d'apertura");
  assert.equal(b.conto.passo, 60000, "il passo dell'orologio non è quello chiesto");
  b.scatta();
  b.scatta();
  assert.equal(b.conto.giri, 3, "a scheda visibile ogni scatto deve fare un giro");
});

test("a scheda NASCOSTA il giro non parte: né al montaggio né agli scatti", () => {
  const b = banco();
  b.nascondi();
  avviaSondaggioVisibile(b.giro, 60000, b.ambiente);
  assert.equal(b.conto.giri, 0, "montaggio a scheda nascosta: nessuna richiesta");
  b.scatta();
  b.scatta();
  b.scatta();
  assert.equal(b.conto.giri, 0, "tre scatti a scheda nascosta: nessuna richiesta");
});

test("tornando visibile si fa un giro SUBITO, senza aspettare il passo", () => {
  const b = banco();
  b.nascondi();
  avviaSondaggioVisibile(b.giro, 60000, b.ambiente);
  assert.equal(b.conto.giri, 0);
  b.mostra();
  assert.equal(b.conto.giri, 1, "chi rientra deve vedere subito, non fra un minuto");
  b.scatta();
  assert.equal(b.conto.giri, 2, "e da lì riprende il ritmo normale");
});

test("nascondere la scheda non fa nessun giro: il gestore scatta anche allora", () => {
  const b = banco();
  avviaSondaggioVisibile(b.giro, 60000, b.ambiente);
  assert.equal(b.conto.giri, 1);
  b.nascondi();
  assert.equal(b.conto.giri, 1, "il cambio verso «nascosta» non deve chiamare niente");
});

test("subitoAlMontaggio: false non fa il giro d'apertura (la chat ce l'ha già)", () => {
  const b = banco();
  avviaSondaggioVisibile(b.giro, 20000, b.ambiente, { subitoAlMontaggio: false });
  assert.equal(b.conto.giri, 0, "l'apertura la fa il chiamante, non il sondaggio");
  b.scatta();
  assert.equal(b.conto.giri, 1);
});

test("lo stacco porta via orologio E ascoltatore: nessuna perdita", () => {
  const b = banco();
  const stacca = avviaSondaggioVisibile(b.giro, 60000, b.ambiente);
  assert.equal(b.conto.orologi, 1);
  assert.equal(b.conto.ascoltatori, 1);
  stacca();
  assert.equal(b.conto.orologi, 0, "clearInterval mancante");
  assert.equal(b.conto.ascoltatori, 0, "removeEventListener mancante");
  const prima = b.conto.giri;
  b.mostra();
  assert.equal(b.conto.giri, prima, "dopo lo stacco un ritorno non deve chiamare niente");
});

// ── LE CINQUE SEDI ───────────────────────────────────────────────────────────
// Rosse 5 su 5 prima della cura: nessuna delle cinque conosceva il gancio, e
// tutte e cinque avevano il loro `setInterval` cieco.
const SEDI = [
  { nome: "campanella", file: "src/features/social/notification-bell.tsx", timerNudiAmmessi: 0 },
  { nome: "busta", file: "src/features/social/messages-icon.tsx", timerNudiAmmessi: 0 },
  { nome: "contatti", file: "src/features/social/contatti-icon.tsx", timerNudiAmmessi: 0 },
  { nome: "chat", file: "src/app/messages/page.tsx", timerNudiAmmessi: 0 },
  // L'unico `setInterval` ammesso qui è l'orologio dei secondi: vedi il
  // controllo positivo in fondo.
  { nome: "pannello pubblicazione", file: "src/app/admin/admin-publish-panel.tsx", timerNudiAmmessi: 1 },
];

for (const sede of SEDI) {
  test(`la ${sede.nome} sonda attraverso il gancio unico, non per conto suo`, () => {
    const t = sorgente(sede.file);
    assert.ok(
      t.includes(`from "@/hooks/use-sondaggio-visibile"`),
      `${sede.file}: non importa il gancio della voce 234`,
    );
    assert.ok(
      t.includes("useSondaggioVisibile("),
      `${sede.file}: importa il gancio ma non lo usa`,
    );
    const timerNudi = (t.match(/setInterval\(/g) ?? []).length;
    assert.equal(
      timerNudi,
      sede.timerNudiAmmessi,
      `${sede.file}: ${timerNudi} setInterval nudi, ne erano ammessi ${sede.timerNudiAmmessi}`,
    );
    assert.ok(
      !t.includes("visibilitychange"),
      `${sede.file}: la regola della visibilità sta nel gancio, non qui — una sesta copia è il difetto che questa voce chiude`,
    );
  });
}

test("CONTROLLO POSITIVO: l'orologio dei secondi NON è sotto la guardia", () => {
  const t = sorgente("src/app/admin/admin-publish-panel.tsx");
  assert.ok(
    t.includes("window.setInterval(() => setAdesso(Date.now()), 1_000)"),
    "l'orologio dei secondi è stato messo sotto guardia: a scheda nascosta l'orario si congela",
  );
});
