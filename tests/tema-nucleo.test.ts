import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { JSDOM } from "jsdom";

import {
  CHIAVE_TEMA,
  SCELTA_PREDEFINITA,
  SCELTE_TEMA,
  applicaTemaAllaRadice,
  attributiPerIlServer,
  eScelta,
  risolviTema,
  sceltaSuccessiva,
  sceltaSicura,
} from "@/lib/tema/nucleo";

// ─────────────────────────────────────────────────────────────────────────────
// IL CUORE DEL TEMA UNICO (voce 132)
//
// ── CHE COSA MISURA QUESTO FILE, E CHE COSA NO ──
// Misura il COMPORTAMENTO delle funzioni che decidono il tema e lo scrivono sul
// documento: le chiama davvero, con un documento vero (jsdom), e guarda che
// cosa resta scritto sulla radice. Non è una ricerca testuale nel sorgente.
//
// Non misura il primo disegno (sta in `tema-primo-disegno.test.ts`) né la
// memoria della scelta (`tema-persistenza.test.ts`).
//
// ── PERCHÉ TRE SCELTE E DUE TEMI, E PERCHÉ SONO TIPI DIVERSI ──
// «Sistema» è una SCELTA, non un tema: nessuna pagina è mai «di colore
// sistema». Tenerli nello stesso tipo è il modo esatto in cui nasce il bug
// «l'utente ha scelto Sistema e la pagina è rimasta chiara al buio»: qualcuno
// scrive `data-tema="sistema"` e il CSS non trova nessuna regola. Qui i due
// concetti hanno due tipi e due attributi distinti, e questa prova li separa.
// ─────────────────────────────────────────────────────────────────────────────

/** Una radice vuota su cui scrivere, come nel documento vero. */
const radiceNuova = () => new JSDOM("<!doctype html><html><body></body></html>").window.document
  .documentElement;

describe("le scelte ammesse", () => {
  it("sono esattamente tre, e «sistema» è la predefinita", () => {
    // ⚠️ Non è pedanteria: se un giorno ne comparisse una quarta senza passare
    // di qui, il ripiego sotto smetterebbe di coprirla e un valore ignoto
    // arriverebbe al CSS.
    assert.deepEqual([...SCELTE_TEMA], ["giorno", "notte", "sistema"]);
    assert.equal(SCELTA_PREDEFINITA, "sistema");
  });

  it("riconosce le tre e rifiuta tutto il resto", () => {
    for (const buona of SCELTE_TEMA) assert.equal(eScelta(buona), true, buona);
    // «dark» e «light» sono i nomi di next-themes: se un giorno entrassero da
    // una migrazione o da un altro browser NON devono passare per validi, o il
    // valore finirebbe nel database e poi nel CSS senza corrispondenza.
    for (const brutta of ["dark", "light", "system", "", " giorno", "GIORNO", null, 0, {}, []]) {
      assert.equal(eScelta(brutta), false, JSON.stringify(brutta));
    }
  });

  it("un valore memorizzato non valido ripiega su «sistema», non lancia", () => {
    // Il caso vero: una vecchia versione aveva scritto «chiaro», o qualcuno ha
    // modificato localStorage a mano. Una pagina bianca non è una risposta.
    for (const brutta of ["chiaro", "scuro", "dark", undefined, null, 42, "{}"]) {
      assert.equal(sceltaSicura(brutta), "sistema", JSON.stringify(brutta));
    }
    // e una scelta valida sopravvive intatta
    for (const buona of SCELTE_TEMA) assert.equal(sceltaSicura(buona), buona);
  });
});

describe("la risoluzione: da scelta a tema", () => {
  it("«sistema» segue il sistema operativo", () => {
    assert.equal(risolviTema("sistema", true), "notte");
    assert.equal(risolviTema("sistema", false), "giorno");
  });

  it("una scelta esplicita IGNORA il sistema operativo", () => {
    // È il requisito scritto nella voce: chi ha detto «Giorno» non deve
    // ritrovarsi al buio perché il portatile è passato in modalità notte alle
    // 19. Questa è la riga che lo dimostra.
    assert.equal(risolviTema("giorno", true), "giorno");
    assert.equal(risolviTema("giorno", false), "giorno");
    assert.equal(risolviTema("notte", false), "notte");
    assert.equal(risolviTema("notte", true), "notte");
  });
});

describe("che cosa resta scritto sulla radice", () => {
  it("scrive i quattro segnali, e sono coerenti fra loro", () => {
    const radice = radiceNuova();
    const risolto = applicaTemaAllaRadice(radice, "sistema", true);

    assert.equal(risolto, "notte");
    // 1. il tema RISOLTO, per il CSS nostro
    assert.equal(radice.getAttribute("data-tema"), "notte");
    // 2. la SCELTA, che il CSS non usa ma l'interfaccia sì (quale voce è attiva)
    assert.equal(radice.getAttribute("data-scelta-tema"), "sistema");
    // 3. la classe `dark`, perché `tailwind.config.ts` ha `darkMode: ["class"]`:
    //    senza, ogni `dark:` già scritto nel progetto resterebbe muto.
    assert.equal(radice.classList.contains("dark"), true);
    // 4. `color-scheme`, che è ciò che colora le barre di scorrimento e i
    //    controlli nativi del browser. Senza, in tema notte restano bianchi.
    assert.equal(radice.style.colorScheme, "dark");
  });

  it("tornando indietro non lascia residui del tema precedente", () => {
    // Il difetto classico: si aggiunge `dark` e non lo si toglie mai. La pagina
    // resta scura a metà — fondo chiaro dai token, testo chiaro dalle `dark:`.
    const radice = radiceNuova();
    applicaTemaAllaRadice(radice, "notte", false);
    assert.equal(radice.classList.contains("dark"), true);

    applicaTemaAllaRadice(radice, "giorno", true);
    assert.equal(radice.getAttribute("data-tema"), "giorno");
    assert.equal(radice.getAttribute("data-scelta-tema"), "giorno");
    assert.equal(radice.classList.contains("dark"), false, "la classe `dark` è rimasta appesa");
    assert.equal(radice.style.colorScheme, "light");
  });

  it("non tocca le altre classi della radice", () => {
    // La radice porta già classi non nostre (font, plugin). Sostituire
    // `className` invece di usare `classList` le cancellerebbe in silenzio.
    const radice = radiceNuova();
    radice.classList.add("qualcosa-di-altri");
    applicaTemaAllaRadice(radice, "notte", false);
    assert.equal(radice.classList.contains("qualcosa-di-altri"), true);
    applicaTemaAllaRadice(radice, "giorno", false);
    assert.equal(radice.classList.contains("qualcosa-di-altri"), true);
  });
});

describe("quello che il SERVER può già dire, prima di qualunque JavaScript", () => {
  it("con una scelta esplicita il server rende la pagina già del colore giusto", () => {
    // Questo è ciò che rende il tema corretto anche con JavaScript disattivato,
    // e ciò che rende lo script d'avvio una CONFERMA invece di una correzione.
    const a = attributiPerIlServer("notte");
    assert.equal(a["data-scelta-tema"], "notte");
    assert.equal(a["data-tema"], "notte");
    assert.equal(a.className, "dark");
    assert.equal(a.style?.colorScheme, "dark");

    const b = attributiPerIlServer("giorno");
    assert.equal(b["data-tema"], "giorno");
    assert.equal(b.className, undefined, "in giorno non deve uscire la classe `dark`");
    assert.equal(b.style?.colorScheme, "light");
  });

  it("con «sistema» il server NON inventa un tema", () => {
    // ⚠️ Il server non sa se il sistema operativo di chi legge è al buio: non
    // c'è nessun modo di saperlo dal cookie. Scrivere «giorno» per default
    // sarebbe una BUGIA a metà pagine, e sarebbe esattamente il lampo che
    // questa voce deve togliere. Il server dichiara solo la scelta; il tema lo
    // decide lo script, prima del primo disegno.
    const a = attributiPerIlServer("sistema");
    assert.equal(a["data-scelta-tema"], "sistema");
    assert.equal(a["data-tema"], undefined);
    assert.equal(a.className, undefined);
    assert.equal(a.style, undefined);
  });

  it("un cookie illeggibile non fa esplodere il rendering del server", () => {
    // Il cookie arriva da fuori: può essere qualunque cosa.
    for (const brutta of [undefined, null, "", "dark", "%%%", 7]) {
      const a = attributiPerIlServer(brutta);
      assert.equal(a["data-scelta-tema"], "sistema", JSON.stringify(brutta));
      assert.equal(a["data-tema"], undefined);
    }
  });
});

describe("la chiave di memoria è UNA SOLA", () => {
  it("ha un nome stabile e con spazio dei nomi", () => {
    // ⚠️ Il valore è scritto qui a mano di proposito. Se qualcuno lo cambia,
    // ogni persona che aveva già scelto un tema se lo vede dimenticato: questa
    // riga costringe a decidere che è quello che si vuole.
    assert.equal(CHIAVE_TEMA, "immaginia.tema");
  });
});

describe("il giro dell'interruttore (sceltaSuccessiva, 29/8)", () => {
  // Nella console il comando è UN solo interruttore che al clic passa alla
  // scelta successiva: chiaro → scuro → automatico → chiaro. Il giro è una
  // regola del tema, quindi sta nel nucleo e si prova qui, senza browser.

  it("percorre le tre scelte nell'ordine in cui si mostrano", () => {
    assert.equal(sceltaSuccessiva("giorno"), "notte");
    assert.equal(sceltaSuccessiva("notte"), "sistema");
    assert.equal(sceltaSuccessiva("sistema"), "giorno");
  });

  it("il giro si chiude: mai una scelta che non esiste", () => {
    // Due giri completi tornano al punto di partenza, qualunque esso sia.
    for (const partenza of SCELTE_TEMA) {
      let scelta = partenza;
      for (let passo = 0; passo < SCELTE_TEMA.length; passo += 1) {
        scelta = sceltaSuccessiva(scelta);
        assert.ok(eScelta(scelta), `passo fuori dal giro da ${partenza}: ${scelta}`);
      }
      assert.equal(scelta, partenza, `da ${partenza} il giro non torna al via`);
    }
  });
});
