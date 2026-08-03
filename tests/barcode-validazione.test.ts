import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  cifraDiControllo,
  validaValore,
  vuoleAvvisoGuardie,
} from "@/features/barcode/validazione";
import {
  CATEGORIE_CON_SAGOME,
  SAGOME,
  sagomaPerId,
  sagomePerCategoria,
} from "@/features/barcode/sagome";
import {
  PALETTE,
  coloreBarra,
  contrastoInsufficiente,
  nomeFileSvg,
} from "@/features/barcode/disegna";
import {
  ALTEZZA_ARTE_MAX,
  ALTEZZA_ARTE_MIN,
  ALTEZZA_ARTE_PREDEFINITA,
  ZONA_PROTETTA_MAX,
  ZONA_PROTETTA_MIN,
  ZONA_PROTETTA_PREDEFINITA,
  altezzaArteValida,
  zonaProtettaValida,
} from "@/features/barcode/tipi";

const ok = (v: string, f: Parameters<typeof validaValore>[1]) => {
  const e = validaValore(v, f);
  assert.equal(e.ok, true, `doveva accettare «${v}»`);
  if (!e.ok) throw new Error("irraggiungibile");
  return e;
};
const ko = (v: string, f: Parameters<typeof validaValore>[1]) => {
  const e = validaValore(v, f);
  assert.equal(e.ok, false, `doveva rifiutare «${v}»`);
  return e.ok ? "" : e.motivo;
};

describe("la cifra di controllo", () => {
  it("è quella vera su codici noti", () => {
    // 5901234123457: EAN-13 d'esempio usato dal generatore stesso.
    assert.equal(cifraDiControllo("590123412345"), 7);
    // 96385074: EAN-8.
    assert.equal(cifraDiControllo("9638507"), 4);
    // 012345678905: UPC-A.
    assert.equal(cifraDiControllo("01234567890"), 5);
    // 10012345000017: ITF-14.
    assert.equal(cifraDiControllo("1001234500001"), 7);
  });

  it("⚠️ il peso 3 parte dall'ULTIMA cifra, e questo caso lo dimostra", () => {
    // Partendo dalla PRIMA cifra si otterrebbe un algoritmo che sembra giusto e
    // sbaglia su metà dei codici. Serve un caso che distingua i due versi, e
    // non tutti lo fanno: su «01» le due strade danno lo stesso numero, quindi
    // una prova scritta lì sarebbe passata per il motivo sbagliato.
    //
    // Su «12»: da destra 2×3 + 1×1 = 7 → cifra 3. Da sinistra 1×3 + 2×1 = 5
    // → cifra 5. Se questa prova diventa rossa con «5», qualcuno ha girato il
    // ciclo.
    assert.equal(cifraDiControllo("12"), 3);
    assert.equal(cifraDiControllo("1"), 7);
  });
});

describe("la validazione per formato", () => {
  it("EAN-13: COMPLETA a 12 cifre invece di rifiutare", () => {
    // Chi ha in mano 12 cifre ha un codice giusto a cui manca il controllo:
    // rifiutarlo sarebbe tecnicamente corretto e praticamente ostile.
    const e = ok("590123412345", "EAN13");
    assert.equal(e.normalizzato, "5901234123457");
    assert.equal(e.completato, true);
  });

  it("EAN-13: accetta 13 cifre col controllo giusto e rifiuta quello sbagliato", () => {
    assert.equal(ok("5901234123457", "EAN13").completato, false);
    assert.equal(ko("5901234123450", "EAN13"), "checksum");
  });

  it("EAN-8, UPC-A e ITF-14 seguono la stessa regola", () => {
    assert.equal(ok("9638507", "EAN8").normalizzato, "96385074");
    assert.equal(ok("01234567890", "UPC").normalizzato, "012345678905");
    assert.equal(ok("1001234500001", "ITF14").normalizzato, "10012345000017");
    assert.equal(ko("96385070", "EAN8"), "checksum");
  });

  it("i formati numerici rifiutano le lettere, e dicono quale lunghezza vogliono", () => {
    assert.equal(ko("59012341234A", "EAN13"), "solo-cifre");
    const e = validaValore("123", "EAN13");
    assert.equal(e.ok, false);
    if (!e.ok) {
      assert.equal(e.motivo, "lunghezza");
      assert.deepEqual(e.lunghezzeAmmesse, [12, 13]);
      assert.equal(e.lunghezzaAttuale, 3);
    }
  });

  it("CODE 39 alza il maiuscolo, perché le minuscole non sono nel suo alfabeto", () => {
    const e = ok("immaginia", "CODE39");
    assert.equal(e.normalizzato, "IMMAGINIA");
    assert.equal(e.completato, true, "va detto che abbiamo cambiato qualcosa");
    assert.equal(ko("IMMA#GINIA", "CODE39"), "caratteri-non-ammessi");
  });

  it("CODE 128 accetta l'ASCII stampabile e rifiuta il resto", () => {
    assert.equal(ok("IMMAGINIA-2026", "CODE128").normalizzato, "IMMAGINIA-2026");
    assert.equal(ko("cioè€", "CODE128"), "caratteri-non-ammessi");
  });

  it("il vuoto è un motivo suo, non «lunghezza»", () => {
    assert.equal(ko("   ", "CODE128"), "vuoto");
  });

  it("i formati con le guardie sono dichiarati", () => {
    assert.equal(vuoleAvvisoGuardie("EAN13"), true);
    assert.equal(vuoleAvvisoGuardie("CODE128"), false);
  });
});

describe("il registro delle sagome", () => {
  it("ce ne sono almeno ventiquattro, come chiesto", () => {
    assert.ok(SAGOME.length >= 24, `sono ${SAGOME.length}`);
  });

  it("nessun id ripetuto: un id doppio farebbe scegliere la sagoma sbagliata", () => {
    const id = new Set(SAGOME.map((s) => s.id));
    assert.equal(id.size, SAGOME.length);
  });

  it("ogni sagoma porta ciò che serve alla sua famiglia, e niente di meno", () => {
    for (const s of SAGOME) {
      if (s.famiglia === "envelope") {
        assert.equal(typeof s.altezzaA, "function", `${s.id}: manca il profilo`);
      } else {
        assert.ok(s.path && s.path.length > 10, `${s.id}: manca il tracciato`);
      }
      assert.ok(s.labelKey.startsWith("bc.shape."), `${s.id}: chiave i18n fuori standard`);
    }
  });

  it("⚠️ nessun profilo produce un'altezza fuori da 0..1", () => {
    // Un'altezza negativa o sopra 1 uscirebbe dall'area artistica e mangerebbe
    // la fascia protetta: il divieto principale, violato da un errore di segno.
    for (const s of SAGOME) {
      if (!s.altezzaA) continue;
      for (let i = 0; i <= 40; i += 1) {
        const h = s.altezzaA(i / 40);
        assert.ok(h >= 0 && h <= 1, `${s.id} a u=${i / 40} dà ${h}`);
      }
    }
  });

  it("i profili sono deterministici: due chiamate, lo stesso numero", () => {
    for (const s of SAGOME) {
      if (!s.altezzaA) continue;
      assert.equal(s.altezzaA(0.37), s.altezzaA(0.37), `${s.id} non è deterministica`);
    }
  });

  it("le categorie si derivano dalle sagome, non da un elenco a mano", () => {
    for (const c of CATEGORIE_CON_SAGOME) {
      assert.ok(sagomePerCategoria(c).length > 0, `categoria vuota: ${c}`);
    }
    assert.equal(sagomePerCategoria("all").length, SAGOME.length);
  });

  it("una sagoma sconosciuta non esplode: torna `undefined`", () => {
    assert.equal(sagomaPerId("non-esiste"), undefined);
    assert.equal(sagomaPerId(undefined), undefined);
  });
});

describe("colori e palette", () => {
  it("⚠️ il colore di una barra è DETERMINISTICO", () => {
    // Un `Math.random()` qui darebbe due disegni diversi per la stessa
    // configurazione, e l'anteprima smetterebbe di essere un'anteprima.
    const colori = ["#111111", "#222222", "#333333"];
    for (let i = 0; i < 20; i += 1) {
      assert.equal(coloreBarra(colori, i), colori[i % 3]);
      assert.equal(coloreBarra(colori, i), coloreBarra(colori, i));
    }
  });

  it("senza colori non esplode: ripiega su uno scuro", () => {
    assert.ok(coloreBarra([], 3).startsWith("#"));
  });

  it("ogni palette ha almeno un colore, e nessuna è tutta chiara", () => {
    for (const p of PALETTE) {
      assert.ok(p.colori.length > 0, `${p.id} è vuota`);
      assert.equal(
        contrastoInsufficiente(p.colori, "#ffffff"),
        false,
        `${p.id} non si legge su fondo bianco`,
      );
    }
  });

  it("il contrasto insufficiente si segnala, e sul trasparente si tace", () => {
    assert.equal(contrastoInsufficiente(["#eeeeee"], "#ffffff"), true);
    assert.equal(contrastoInsufficiente(["#eeeeee"], null), false, "trasparente: dipende da dove finisce");
  });
});

describe("i confini", () => {
  it("la zona protetta non scende sotto il minimo, comunque la si chieda", () => {
    assert.equal(zonaProtettaValida(0), ZONA_PROTETTA_MIN);
    assert.equal(zonaProtettaValida(-5), ZONA_PROTETTA_MIN);
    // ⚠️ Dal 3/8 il tetto è 1: la striscia del codice può restare INTERA.
    // Prima era 0,7 perché la sagoma viveva dentro le barre e proteggerle tutte
    // avrebbe voluto dire non disegnare niente. Adesso il disegno sta sopra,
    // quindi «tutto protetto» è la scelta migliore, non un estremo.
    assert.equal(zonaProtettaValida(0.95), 0.95);
    assert.equal(zonaProtettaValida(4), ZONA_PROTETTA_MAX);
    assert.equal(zonaProtettaValida(Number.NaN), ZONA_PROTETTA_PREDEFINITA);
    assert.equal(zonaProtettaValida("mezzo" as unknown), ZONA_PROTETTA_PREDEFINITA);
    assert.equal(zonaProtettaValida(0.55), 0.55);
  });

  it("l'altezza del disegno resta dentro i suoi limiti", () => {
    assert.equal(altezzaArteValida(-1), ALTEZZA_ARTE_MIN);
    assert.equal(altezzaArteValida(99), ALTEZZA_ARTE_MAX);
    assert.equal(altezzaArteValida(Number.NaN), ALTEZZA_ARTE_PREDEFINITA);
    // ⚠️ Assente vuol dire «predefinito», non «zero»: un progetto salvato prima
    // del 3/8 non ha il campo, e a zero si rivedrebbe il barcode indistinguibile
    // che questa modifica è nata per togliere.
    assert.equal(altezzaArteValida(undefined), ALTEZZA_ARTE_PREDEFINITA);
    assert.equal(altezzaArteValida(2), 2);
  });

  it("il nome del file scaricato è sicuro", () => {
    assert.equal(
      nomeFileSvg({ format: "CODE128", normalizedValue: "IMMAGINIA 2026/x" }),
      "immaginia-barcode-code128-immaginia-2026-x.svg",
    );
    assert.equal(
      nomeFileSvg({ format: "EAN13", normalizedValue: "" }),
      "immaginia-barcode-ean13.svg",
    );
  });
});
