import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { proBloccatoSu } from "../src/features/editor/components/floating-toolbar";

// ─────────────────────────────────────────────────────────────────────────────
// IL BADGE DELL'OGGETTO PRO BLOCCATO (145-bis, voce 293 tranche 0).
//
// La condizione è pura: bandierina `immaginiaPro` sull'oggetto selezionato
// (114) e utente SENZA il Pro → il badge appare; altrimenti no. I tre casi
// della lettera, più la selezione mista.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const TOOLBAR = join(
  QUI,
  "..",
  "src",
  "features",
  "editor",
  "components",
  "floating-toolbar.tsx",
);

describe("badge oggetto Pro bloccato (145-bis): la condizione", () => {
  test("free + oggetto con la bandierina → il badge appare", () => {
    assert.equal(proBloccatoSu(false, [{ immaginiaPro: true }]), true);
  });

  test("chi ha il Pro non vede il badge, anche sull'oggetto Pro", () => {
    assert.equal(proBloccatoSu(true, [{ immaginiaPro: true }]), false);
  });

  test("oggetto senza la bandierina → nessun badge, nemmeno per un free", () => {
    assert.equal(proBloccatoSu(false, [{ immaginiaPro: false }]), false);
    assert.equal(proBloccatoSu(false, [{ }]), false);
  });

  test("selezione mista: basta un oggetto Pro bloccato", () => {
    assert.equal(
      proBloccatoSu(false, [{ immaginiaPro: false }, { immaginiaPro: true }]),
      true,
    );
  });
});

describe("badge oggetto Pro bloccato (145-bis): il cricchetto statico", () => {
  test("la barra porta il badge col lucchetto e l'etichetta della chiave", () => {
    const toolbar = readFileSync(TOOLBAR, "utf8");
    assert.ok(
      toolbar.includes('label={t("pro.elementoBloccato")}'),
      "manca l'etichetta pro.elementoBloccato",
    );
    // il badge sta in cima alla barra, prima del ternario del lucchetto
    const badge = toolbar.indexOf("{proBloccato && (");
    const lucchetto = toolbar.indexOf('{pos.locked ? (');
    assert.ok(badge > 0 && lucchetto > badge, "il badge non sta prima del lucchetto");
  });

  test("la chiave è tornata nell'unione: en.ts la porta e chiavi.ts deriva", () => {
    const en = readFileSync(
      join(QUI, "..", "src", "lib", "i18n", "en.ts"),
      "utf8",
    );
    assert.match(en, /"pro\.elementoBloccato": "Pro element: you can edit it only with an active plan"/);
    const chiavi = readFileSync(
      join(QUI, "..", "src", "lib", "i18n", "chiavi.ts"),
      "utf8",
    );
    assert.match(chiavi, /TranslationKey/, "chiavi.ts deve derivare l'unione");
  });

  test("le 36 lingue hanno la riga identica a quella rimossa in ba1cf00e", () => {
    const CODICI = ["ar","be","bg","ca","cs","da","de","el","en","es","et","eu","fi","fr","ga","hr","hu","is","it","ja","ko","lt","lv","mt","nl","no","pl","pt","ro","ru","sk","sl","sq","sv","uk","zh"];
    assert.equal(CODICI.length, 36);
    const ATTESI: Record<string, string> = {
      ar: "عنصر Pro: يمكنك تعديله فقط مع اشتراك نشط",
      be: "Pro-элемент: змяніць яго можна толькі з актыўнай падпіскай",
      bg: "Pro елемент: променя се само с активен план",
      ca: "Element Pro: només es pot modificar amb un pla actiu",
      cs: "Prvek Pro: upravit ho lze jen s aktivním plánem",
      da: "Pro-element: kan kun redigeres med et aktivt abonnement",
      de: "Pro-Element: nur mit aktivem Tarif bearbeitbar",
      el: "Στοιχείο Pro: επεξεργάζεται μόνο με ενεργό πλάνο",
      en: "Pro element: you can edit it only with an active plan",
      es: "Elemento Pro: solo se puede editar con un plan activo",
      et: "Pro-element: muuta saab seda ainud aktiivse plaaniga",
      eu: "Pro elementua: plan aktiboarekin bakarrik edita daiteke",
      fi: "Pro-elementti: muokattavissa vain aktiivisella tilauksella",
      fr: "Élément Pro : modifiable uniquement avec un forfait actif",
      ga: "Eilimint Pro: is féidir é a chur in eagar ach le plean gníomhach",
      hr: "Pro element: možete ga urediti samo s aktivnim planom",
      hu: "Pro elem: csak aktív csomaggal szerkeszthető",
      is: "Pro-hlutur: aðeins hægt að breyta honum með virku áskriftarplan",
      it: "Elemento Pro: puoi modificarlo solo con un piano attivo",
      ja: "Pro要素はアクティブなプランでのみ編集できます",
      ko: "Pro 요소는 활성 플랜에서만 편집할 수 있어요",
      lt: "Pro elementas: redaguoti galima tik turint aktyvų planą",
      lv: "Pro elementu var rediģēt tikai ar aktīvu plānu",
      mt: "L-element Pro tista tieditjah biss b'pjan attiv",
      nl: "Pro-element: alleen bewerkbaar met een actief abonnement",
      no: "Pro-elementet kan bare redigeres med et aktivt abonnement",
      pl: "Element Pro: możesz go edytować tylko z aktywnym planem",
      pt: "Elemento Pro: só dá para editar com um plano ativo",
      ro: "Elementul Pro poate fi modificat doar cu un plan activ",
      ru: "Pro-элемент: изменить его можно только с активным тарифом",
      sk: "Prvok Pro: upraviť ho možno len s aktívnym plánom",
      sl: "Element Pro: urejate ga lahko samo z aktivnim paketom",
      sq: "Elementi Pro: mund ta modifikosh vetëm me një plan aktiv",
      sv: "Pro-element: du kan bara redigera det med en aktiv plan",
      uk: "Pro-елемент: змінити його можна лише з активним планом",
      zh: "Pro 元素：只有订阅有效时才能编辑",
    };
    for (const codice of CODICI) {
      const testo = readFileSync(
        join(QUI, "..", "src", "lib", "i18n", `${codice}.ts`),
        "utf8",
      );
      const atteso = `": "${ATTESI[codice]}"`;
      assert.ok(
        testo.includes(`"pro.elementoBloccato${atteso}`) || testo.includes(`pro.elementoBloccato${atteso}`),
        `${codice}.ts: il valore non è quello recuperato da ba1cf00e^`,
      );
    }
  });
});
