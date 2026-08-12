// Il cancello sulle lingue della home (12/8).
//
// ── PERCHE' ESISTE ──
// Fino al 12/8 l'applicazione parlava trentadue lingue e la home ne parlava
// quattro: **ventotto lingue su trentadue atterravano sulla home INGLESE**.
// Non era «manca il tedesco», come sembrava guardando un caso solo: era quasi
// tutta l'Europa. Il difetto era invisibile perche' nessuno lo guardava — la
// home rispondeva 200 e sembrava a posto, solo in un'altra lingua.
//
// ── COSA GUARDA DAVVERO ──
// Non che esistano N home: quello lo si puo' soddisfare aggiungendo file.
// Guarda che **ogni lingua che l'interfaccia parla** atterri sulla propria, e
// prende l'elenco delle lingue da `CODICI_LINGUA`, che e' la fonte. Se domani
// entra una lingua nuova nell'interfaccia senza la sua home, questo diventa
// rosso da solo — senza che nessuno si ricordi di aggiornare un elenco.
//
// ── E IL CONTROLLO POSITIVO ──
// Una sonda che dice «nessuno cade sull'inglese» sarebbe verde anche se
// `resolveLandingLocale` restituisse sempre la stessa cosa. Quindi si verifica
// anche il verso opposto: una lingua che NON parliamo deve ancora cadere
// sull'inglese. Senza, questo controllo potrebbe passare rotto.
import { test } from "node:test";
import assert from "node:assert/strict";

import { CODICI_LINGUA } from "@/lib/i18n/lingue";
import {
  DEFAULT_LANDING_LOCALE,
  LANDING_LOCALE_CODES,
  landingLanguageAlternates,
  resolveLandingLocale,
} from "@/lib/landing-locales";

const perBrowser = (lingua: string) =>
  resolveLandingLocale({ acceptLanguage: `${lingua}-XX,${lingua};q=0.9,en;q=0.5` });

test("ogni lingua dell'interfaccia ha la sua home, non quella inglese", () => {
  const caduti = CODICI_LINGUA.filter(
    (l) => l !== "en" && perBrowser(l) === DEFAULT_LANDING_LOCALE,
  );
  assert.deepEqual(
    caduti,
    [],
    `queste lingue atterrano ancora sulla home inglese: ${caduti.join(", ")}`,
  );
});

test("la home scelta dall'intestazione e quella scelta dalla preferenza coincidono", () => {
  const diverse = CODICI_LINGUA.filter(
    (l) => perBrowser(l) !== resolveLandingLocale({ preference: l }),
  );
  assert.deepEqual(diverse, [], `intestazione e preferenza divergono su: ${diverse.join(", ")}`);
});

test("controllo positivo: una lingua che non parliamo cade ancora sull'inglese", () => {
  assert.equal(perBrowser("xx"), DEFAULT_LANDING_LOCALE);
  assert.equal(resolveLandingLocale({ preference: "zz" }), DEFAULT_LANDING_LOCALE);
});

test("ogni home dichiara il suo hreflang, piu' x-default", () => {
  assert.equal(
    Object.keys(landingLanguageAlternates).length,
    LANDING_LOCALE_CODES.length + 1,
    "hreflang e home devono contarsi uguale, piu' x-default",
  );
  assert.ok(landingLanguageAlternates["x-default"], "manca x-default");
});
