// ─────────────────────────────────────────────────────────────────────────────
// LA TOLLERANZA SUL RAPPORTO, PROVATA INVECE CHE DICHIARATA (voce 106, 12/8).
//
// Il 5 % di `TOLLERANZA_RAPPORTO` non è un numero scelto a occhio, e questo file
// è il motivo per cui si può dirlo. Le due prove che contano lo **stringono da
// sopra e da sotto**, ricalcolando i due limiti da `IMAGE_RATIOS` a ogni corsa:
//
//   · da sotto — deve essere più larga dello scarto che produciamo DA SOLI
//     arrotondando i lati a multipli di 16 (il massimo è «Ritratto 3:4», 0,90 %);
//   · da sopra — deve essere molto più stretta della distanza fra due preset
//     diversi (il minimo è 24,3 %), altrimenti smetterebbe di distinguerli, che
//     è esattamente il difetto della voce 106.
//
// Se domani qualcuno aggiunge un preset che rompe uno dei due limiti, queste
// prove diventano rosse **prima** che il difetto arrivi in produzione: è la
// differenza fra una costante commentata e una costante sorvegliata.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { IMAGE_RATIOS } from "../src/lib/image-prompt";
import {
  TOLLERANZA_RAPPORTO,
  confrontaProporzioni,
  rapportoArrotondato,
  rapportoDi,
  spiegaProporzioneNonMisurabile,
  spiegaProporzioneSbagliata,
} from "../src/lib/proporzioni-immagine";

/** Il rapporto scritto nell'etichetta: «Orizzontale 16:9» → 16/9. */
const rapportoDellEtichetta = (label: string): number => {
  const m = /(\d+):(\d+)/.exec(label);
  assert.ok(m, `l'etichetta «${label}» non dichiara un rapporto`);
  return Number(m![1]) / Number(m![2]);
};

const percento = (x: number) => `${(x * 100).toFixed(3)} %`;

describe("la tolleranza è stretta fra due limiti misurati", () => {
  it("è più larga dello scarto che i nostri stessi preset hanno dalla loro etichetta", () => {
    // I lati sono multipli di 16 perché FLUX li pretende: «16:9» è 1216 × 688,
    // che non fa 1,7778 ma 1,7674. Una tolleranza zero rifiuterebbe le misure
    // che chiediamo noi.
    let peggiore = { id: "", scarto: 0 };
    for (const preset of IMAGE_RATIOS) {
      const nominale = rapportoDellEtichetta(preset.label);
      const scarto = Math.abs(rapportoDi(preset) - nominale) / nominale;
      if (scarto > peggiore.scarto) peggiore = { id: preset.id, scarto };
    }
    console.log(
      `  scarto massimo di un preset dalla propria etichetta: ${peggiore.id} = ${percento(peggiore.scarto)}`,
    );
    assert.ok(
      peggiore.scarto < TOLLERANZA_RAPPORTO,
      `«${peggiore.id}» si scosta di ${percento(peggiore.scarto)} dalla propria etichetta: la tolleranza di ${percento(TOLLERANZA_RAPPORTO)} lo rifiuterebbe`,
    );
    // E non di poco: almeno il triplo di margine, altrimenti basterebbe un
    // preset nuovo un po' più sbilenco per far cadere il confronto.
    assert.ok(peggiore.scarto * 3 < TOLLERANZA_RAPPORTO, "margine sotto il triplo");
  });

  it("è molto più stretta della distanza fra due preset diversi", () => {
    let piuVicini = { coppia: "", scarto: Number.POSITIVE_INFINITY };
    for (const chiesta of IMAGE_RATIOS) {
      for (const ricevuta of IMAGE_RATIOS) {
        if (chiesta.id === ricevuta.id) continue;
        const { scarto } = confrontaProporzioni(chiesta, ricevuta);
        if (scarto < piuVicini.scarto) {
          piuVicini = { coppia: `${chiesta.id} ← ${ricevuta.id}`, scarto };
        }
      }
    }
    console.log(
      `  distanza minima fra due preset diversi: ${piuVicini.coppia} = ${percento(piuVicini.scarto)}`,
    );
    assert.ok(
      piuVicini.scarto > TOLLERANZA_RAPPORTO * 3,
      `«${piuVicini.coppia}» distano ${percento(piuVicini.scarto)}: troppo vicini per una tolleranza di ${percento(TOLLERANZA_RAPPORTO)}`,
    );
  });
});

describe("ogni preset riconosce sé stesso e rifiuta gli altri", () => {
  // Copre 1:1, 16:9, 9:16, 3:4 e 4:3 — cioè anche i verticali già presenti.
  for (const chiesta of IMAGE_RATIOS) {
    it(`«${chiesta.label}» accetta ${chiesta.width}×${chiesta.height}`, () => {
      const esito = confrontaProporzioni(chiesta, {
        width: chiesta.width,
        height: chiesta.height,
      });
      assert.ok(esito.ok);
      assert.equal(esito.scarto, 0);
    });

    for (const ricevuta of IMAGE_RATIOS) {
      if (ricevuta.id === chiesta.id) continue;
      it(`«${chiesta.label}» rifiuta ${ricevuta.width}×${ricevuta.height} (${ricevuta.id})`, () => {
        const esito = confrontaProporzioni(chiesta, {
          width: ricevuta.width,
          height: ricevuta.height,
        });
        assert.equal(
          esito.ok,
          false,
          `scarto ${percento(esito.scarto)} accettato: due proporzioni diverse passano per la stessa`,
        );
      });
    }
  }
});

describe("i due casi scritti nell'incarico", () => {
  const orizzontale = IMAGE_RATIOS.find((r) => r.id === "orizzontale")!;

  it("1216×688 è accettato come 16:9", () => {
    // Due letture, entrambe devono passare: contro la misura CHIESTA (che è
    // 1216×688, scarto zero) e contro il 16:9 **nominale**, da cui i multipli
    // di 16 ci allontanano dello 0,58 %.
    const controLaRichiesta = confrontaProporzioni(orizzontale, {
      width: 1216,
      height: 688,
    });
    assert.ok(controLaRichiesta.ok);
    assert.equal(controLaRichiesta.scarto, 0);

    const controIlNominale = confrontaProporzioni(
      { width: 16, height: 9 },
      { width: 1216, height: 688 },
    );
    console.log(`  1216×688 contro il 16:9 nominale: ${percento(controIlNominale.scarto)}`);
    assert.ok(controIlNominale.ok);
    assert.ok(controIlNominale.scarto < 0.01);
  });

  it("un quadrato ricevuto per una richiesta 16:9 è rifiutato", () => {
    const esito = confrontaProporzioni(orizzontale, { width: 1024, height: 1024 });
    assert.equal(esito.ok, false);
    console.log(`  quadrato ricevuto per un 16:9: ${percento(esito.scarto)}`);
    assert.ok(esito.scarto > 0.4);
  });

  it("e l'errore lo si può leggere senza sapere che cos'è un rapporto", () => {
    const messaggio = spiegaProporzioneSbagliata(orizzontale, {
      width: 1024,
      height: 1024,
    });
    assert.ok(messaggio.includes("1024×1024"), "manca la misura arrivata");
    assert.ok(messaggio.includes("1216×688"), "manca la misura chiesta");
    assert.ok(messaggio.includes(orizzontale.label), "manca il nome del formato");
    assert.ok(/riprova/i.test(messaggio), "non dice che cosa fare");
    assert.ok(!/rapporto|scarto|tolleranza/i.test(messaggio), "parla in gergo");
    // ⚠️ E NON PROMETTE NIENTE SULLA PROSSIMA VOLTA (revisione Codex, 12/8).
    // La prima stesura chiudeva con «di solito al secondo tentativo arriva
    // giusta»: gentile, e senza un solo dato dietro — di questi rifiuti non
    // abbiamo ancora una misura, perché il controllo nasce oggi. È la stessa
    // famiglia del «fino a 8 immagini al minuto» che la pagina dei prezzi ha
    // dichiarato per settimane mentre il codice ne faceva 8 ogni quindici.
    assert.ok(
      !/di solito|quasi sempre|nella maggior parte|secondo tentativo|dovrebbe/i.test(
        messaggio,
      ),
      "promette una probabilità di riuscita che non abbiamo misurato",
    );

    const nonMisurabile = spiegaProporzioneNonMisurabile(orizzontale);
    assert.ok(nonMisurabile.includes("1216×688"));
    assert.ok(/riprova/i.test(nonMisurabile));
    // «Non l'ho potuta misurare» e «l'ha mandata sbagliata» non possono avere
    // la stessa faccia: sono due cose diverse per chi legge e per chi riprova.
    assert.notEqual(nonMisurabile, messaggio);
  });
});

describe("il confine della tolleranza", () => {
  const orizzontale = IMAGE_RATIOS.find((r) => r.id === "orizzontale")!;

  it("uno spostamento di 16 pixel su entrambi i lati passa, uno di 32 no", () => {
    // 16 è il quanto che FLUX dichiara: un fornitore che arrotonda di un quanto
    // sta rispondendo alla richiesta. Uno che ne sposta due non più.
    const unQuanto = confrontaProporzioni(orizzontale, {
      width: orizzontale.width + 16,
      height: orizzontale.height - 16,
    });
    const dueQuanti = confrontaProporzioni(orizzontale, {
      width: orizzontale.width + 32,
      height: orizzontale.height - 32,
    });
    console.log(
      `  ±16 px su entrambi i lati: ${percento(unQuanto.scarto)} · ±32 px: ${percento(dueQuanti.scarto)}`,
    );
    assert.ok(unQuanto.ok, "un quanto solo dovrebbe passare");
    assert.equal(dueQuanti.ok, false, "due quanti non dovrebbero passare");
  });

  it("il confine è incluso: si rifiuta oltre, non a partire da", () => {
    const misura = { width: 1216, height: 600 };
    const { scarto } = confrontaProporzioni(orizzontale, misura);
    assert.ok(confrontaProporzioni(orizzontale, misura, scarto).ok);
    assert.equal(
      confrontaProporzioni(orizzontale, misura, scarto * (1 - 1e-9)).ok,
      false,
    );
  });
});

describe("misure impossibili non sono «vicine» a niente", () => {
  const orizzontale = IMAGE_RATIOS.find((r) => r.id === "orizzontale")!;

  // ⚠️ I nomi sono scritti a mano e non con `JSON.stringify`: quello scrive
  // `null` sia per NaN sia per infinito, e due prove diverse finirebbero con la
  // stessa riga — cioè una prova che sembra esserci due volte e una che sembra
  // non esserci mai.
  for (const [nome, rotta] of [
    ["larghezza zero", { width: 0, height: 688 }],
    ["altezza zero", { width: 1216, height: 0 }],
    ["larghezza negativa", { width: -1216, height: 688 }],
    ["larghezza NaN", { width: Number.NaN, height: 688 }],
    ["larghezza infinita", { width: Number.POSITIVE_INFINITY, height: 688 }],
  ] as const) {
    it(`rifiuta ${nome} invece di lasciar passare un NaN`, () => {
      const esito = confrontaProporzioni(orizzontale, rotta);
      assert.equal(esito.ok, false);
      // ⚠️ Il difetto che questa riga previene: `Math.abs(NaN) <= 0.05` è
      // `false`, ma `!(NaN > 0.05)` sarebbe `true`. Un confronto scritto al
      // rovescio avrebbe accettato ogni misura rotta, e in silenzio.
      assert.equal(Number.isNaN(esito.scarto), false);
    });
  }

  it("e un rapporto arrotondato non inventa cifre", () => {
    assert.equal(rapportoArrotondato({ width: 1216, height: 688 }), 1.7674);
    assert.equal(rapportoArrotondato({ width: 1024, height: 1024 }), 1);
    assert.equal(rapportoArrotondato({ width: 0, height: 0 }), 0);
  });
});
