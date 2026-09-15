import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  componiProposta,
  estraiTitolo,
  estraiTitoloEAvanzo,
  riconosciScopo,
  TETTO_AVANZO,
} from "../src/features/editor/utils/magic-start";
import {
  CHIAVE_PROMPT_MAGIC_START,
  leggiPromptSessione,
  salvaPromptSessione,
} from "../src/features/editor/utils/magic-start-sessione";

const formato = { larghezza: 1080, altezza: 1080 };
const sottotitoloDi = (prompt: string) =>
  componiProposta({ prompt, formato }).oggetti.find((o) => o.tipo === "sottotitolo");

// ─────────────────────────────────────────────────────────────────────────────
// COLLAUDO DEL 15/9 (voce 148) — LE TRE CONTROPROVE, UNA PER CURA.
//
// (a) il prompt si svuotava al cambio strumento (pannello pigro smontato) →
//     deposito di sessione, iniettabile;
// (b) lo scopo si riconosceva solo in italiano e inglese → l'elenco copre le
//     36 lingue dei mercati di landing-locales.ts, e resta un elenco;
// (c) il titolo tagliava a 6 parole e le scartate sparivano → tornano nel
//     sottotitolo.
// ─────────────────────────────────────────────────────────────────────────────

// ── (a) il deposito di sessione ──────────────────────────────────────────────

const depositoFinto = () => {
  const mappa = new Map<string, string>();
  return {
    getItem: (chiave: string) => mappa.get(chiave) ?? null,
    setItem: (chiave: string, valore: string) => {
      mappa.set(chiave, valore);
    },
  };
};

describe("148 (a): il prompt sopravvive alla sessione", () => {
  test("salvato e rileto: il roundtrip restituisce il testo", () => {
    const deposito = depositoFinto();
    salvaPromptSessione("invito compleanno di Giulia", deposito);
    assert.equal(leggiPromptSessione(deposito), "invito compleanno di Giulia");
  });

  test("la chiave è quella di casa, nel deposito di sessione", () => {
    const deposito = depositoFinto();
    salvaPromptSessione("x", deposito);
    assert.notEqual(deposito.getItem(CHIAVE_PROMPT_MAGIC_START), null);
    assert.equal(leggiPromptSessione(deposito), deposito.getItem(CHIAVE_PROMPT_MAGIC_START));
  });

  test("senza deposito (Node, SSR) torna vuoto e non lancia", () => {
    assert.equal(leggiPromptSessione(null), "");
    assert.doesNotThrow(() => salvaPromptSessione("x", null));
  });

  test("un deposito che lancia (navigazione privata) non rompe l'editor", () => {
    const rompito = {
      getItem: () => {
        throw new Error("boom");
      },
      setItem: () => {
        throw new Error("boom");
      },
    };
    assert.equal(leggiPromptSessione(rompito), "");
    assert.doesNotThrow(() => salvaPromptSessione("x", rompito));
  });
});

// ── (b) lo scopo nelle lingue dei mercati ────────────────────────────────────
// Una frase d'invito e una di promozione per OGNI lingua dei mercati
// configurati (landing-locales.ts). Chi cade su «generale» rende la prova rossa.

const PER_LINGUA: ReadonlyArray<{ lingua: string; invito: string; promozione: string }> = [
  { lingua: "it", invito: "invito compleanno bambina", promozione: "sconto offerta saldi" },
  { lingua: "en", invito: "birthday party invitation", promozione: "discount sale offer" },
  { lingua: "de", invito: "Einladung zur Geburtstagsparty", promozione: "Rabatt Aktion Gutschein" },
  { lingua: "fr", invito: "invitation anniversaire soirée", promozione: "réduction solde offre" },
  { lingua: "es", invito: "invitación de cumpleaños", promozione: "descuento rebajas promoción" },
  { lingua: "pt", invito: "convite de aniversário", promozione: "desconto promoção saldos" },
  { lingua: "ca", invito: "invitació d'aniversari", promozione: "descompte rebaixes promoció" },
  { lingua: "nl", invito: "uitnodiging verjaardagsfeest", promozione: "korting aanbieding uitverkoop" },
  { lingua: "pl", invito: "zaproszenie na urodziny", promozione: "zniżka promocja wyprzedaż" },
  { lingua: "cs", invito: "pozvánka na narozeniny", promozione: "sleva akce výprodej" },
  { lingua: "sk", invito: "pozvánka na narodeniny", promozione: "zľava akcia výpredaj" },
  { lingua: "hu", invito: "meghívó születésnapra", promozione: "kedvezmény akció kínálat" },
  { lingua: "ro", invito: "invitație de aniversare", promozione: "reducere ofertă lichidare" },
  { lingua: "bg", invito: "покана за рожден ден", promozione: "отстъпка промоция разпродажба" },
  { lingua: "hr", invito: "poziv na rođendan", promozione: "popust akcija rasprodaja" },
  { lingua: "sl", invito: "vabilo na rojstni dan", promozione: "popust akcija razprodaja" },
  { lingua: "el", invito: "πρόσκληση γενεθλίων", promozione: "έκπτωση προσφορά" },
  { lingua: "ru", invito: "приглашение на день рождения", promozione: "скидка распродажа акция" },
  { lingua: "uk", invito: "запрошення на день народження", promozione: "знижка акція розпродаж" },
  { lingua: "be", invito: "запрашэнне на дзень нараджэння", promozione: "зніжка распродажа" },
  { lingua: "et", invito: "kutse sünnipäevaks", promozione: "allahindlus pakkumine" },
  { lingua: "lv", invito: "ielūgums dzimšanas diena", promozione: "atlaide izpārdošana" },
  { lingua: "lt", invito: "pakvietimas gimtadieniui", promozione: "nuolaida išpardavimas" },
  { lingua: "sv", invito: "inbjudan födelsedagsfest", promozione: "rabatt kampanj erbjudande" },
  { lingua: "da", invito: "invitation fødselsdag", promozione: "rabat udsalg tilbud" },
  { lingua: "no", invito: "invitasjon bursdag", promozione: "rabatt salg kampanje" },
  { lingua: "fi", invito: "kutsu syntymäpäiväjuhliin", promozione: "alennus tarjous myynti" },
  { lingua: "is", invito: "boð á afmæli", promozione: "afsláttur útsala" },
  { lingua: "sq", invito: "ftesë ditëlindje", promozione: "zbritje shitje ofertë" },
  { lingua: "eu", invito: "gonbidapena urtebetetzea", promozione: "deskonto eskaintza" },
  { lingua: "ga", invito: "cuireadh don chóisir", promozione: "lascaine tairiscint" },
  { lingua: "mt", invito: "stiedna għaż-żwieġ", promozione: "skont offerta" },
  { lingua: "ar", invito: "دعوة عيد ميلاد", promozione: "خصم تخفيضات عرض" },
  { lingua: "zh", invito: "生日派对邀请", promozione: "折扣优惠促销" },
  { lingua: "zh_TW", invito: "生日派對邀請", promozione: "優惠促銷特價" },
  { lingua: "ja", invito: "誕生日パーティーの招待", promozione: "セール割引キャンペーン" },
  { lingua: "ko", invito: "생일 파티 초대", promozione: "할인 세일 프로모션" },
];

describe("148 (b): lo scopo si riconosce in ogni lingua di mercato", () => {
  for (const { lingua, invito, promozione } of PER_LINGUA) {
    test(`${lingua}: invito → «invito», promozione → «promozione»`, () => {
      assert.equal(riconosciScopo(invito), "invito", `${lingua}: «${invito}»`);
      assert.equal(riconosciScopo(promozione), "promozione", `${lingua}: «${promozione}»`);
    });
  }

  test("citazione e annuncio campionati nelle lingue nuove", () => {
    assert.equal(riconosciScopo("цитата великого человека"), "citazione");
    assert.equal(riconosciScopo("Zitat von Goethe"), "citazione");
    assert.equal(riconosciScopo("απόφθεγμα σοφού"), "citazione");
    assert.equal(riconosciScopo("명언 인용"), "citazione");
    assert.equal(riconosciScopo("konsert i kväll"), "annuncio");
    assert.equal(riconosciScopo("コンサートの開催"), "annuncio");
    assert.equal(riconosciScopo("anuncio de apertura"), "annuncio");
    assert.equal(riconosciScopo("wydarzenie koncert"), "annuncio");
  });

  test("i canarini restano «generale»: niente falsi colpi dalle parole nuove", () => {
    assert.equal(riconosciScopo("crea un poster per il mio negozio"), "generale");
    assert.equal(riconosciScopo("una cosa qualsiasi"), "generale");
    assert.equal(riconosciScopo("diverse ideas"), "generale", "«vers» non deve più colpire");
    assert.equal(riconosciScopo("version 2 of my logo"), "generale", "«vers» non deve più colpire");
    assert.equal(riconosciScopo("bruno e i suoi amici"), "generale", "«runo» scartata apposta");
    assert.equal(riconosciScopo("presentation slides"), "generale");
  });
});

// ── (c) le parole scartate tornano nel sottotitolo ───────────────────────────

describe("148 (c): il titolo taglia a 6, l'avanzo non sparisce", () => {
  test("sette parole pulite: sei nel titolo, la coda nell'avanzo", () => {
    const { titolo, avanzo } = estraiTitoloEAvanzo(
      "crea un invito per la festa di compleanno di Giulia che compie dieci anni",
    );
    assert.equal(titolo, "Festa Compleanno Giulia Che Compie Dieci");
    assert.equal(avanzo, "anni");
    // il titolo da solo non è cambiato (stessa firma di sempre)
    assert.equal(estraiTitolo("invito compleanno bambina"), "Compleanno Bambina");
  });

  test(`l'avanzo ha un tetto di ${TETTO_AVANZO} parole: il sottotitolo è una casella, non un muro`, () => {
    const venti = Array.from({ length: 20 }, (_, i) => `parola${i + 1}`).join(" ");
    const { avanzo } = estraiTitoloEAvanzo(venti);
    assert.equal(avanzo.split(" ").length, TETTO_AVANZO);
    assert.equal(avanzo, "parola7 parola8 parola9 parola10 parola11 parola12 parola13 parola14 parola15 parola16");
  });

  test("l'avanzo finisce nel sottotitolo", () => {
    const sottotitolo = sottotitoloDi(
      "il mio negozio di scarpe aperto da poco nel centro commerciale con sconti per tutti",
    );
    assert.equal(sottotitolo?.testo, "centro commerciale sconti tutti");
  });

  test("prompt corti: uscita identica a prima, al byte", () => {
    assert.equal(sottotitoloDi("invito compleanno bambina")?.testo, "Sabato · ore 16:00 · Via della Festa 12");
    assert.equal(sottotitoloDi("saldi")?.testo, "");
  });
});
