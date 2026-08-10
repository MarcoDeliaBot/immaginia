// Prove dell'indirizzo del sito (10/8).
//
// ⚠️ Perché contano: questa funzione sta sotto `success_url` e `cancel_url`
// della cassa, e al primo collaudo live la sessione di pagamento **non è nata**
// per colpa di quell'indirizzo — «Invalid URL: An explicit scheme (such as
// https) must be provided». Nessun cliente avrebbe potuto pagare, e l'errore
// che arrivava era muto. Qui si prova che qualunque cosa ci sia nell'ambiente,
// esce un indirizzo che Stripe accetta.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DOMINIO, indirizzoApp } from "@/lib/indirizzo-app";

const env = (v: Record<string, string | undefined>) => v as unknown as NodeJS.ProcessEnv;

describe("l'indirizzo del sito esce sempre assoluto", () => {
  it("usa la variabile del sito quando è scritta bene", () => {
    assert.equal(
      indirizzoApp(env({ NEXT_PUBLIC_APP_URL: "https://www.immaginia.com" })),
      "https://www.immaginia.com",
    );
  });

  it("⚠️ e le aggiunge lo schema quando manca — è il caso che ha rotto la cassa", () => {
    assert.equal(
      indirizzoApp(env({ NEXT_PUBLIC_APP_URL: "www.immaginia.com" })),
      "https://www.immaginia.com",
    );
  });

  it("toglie la barra finale e tutto ciò che viene dopo l'origine", () => {
    // Due indirizzi diversi produrrebbero `…//dashboard`, che Stripe accetta ma
    // che porta a una pagina che non esiste.
    for (const v of ["https://www.immaginia.com/", "https://www.immaginia.com/qualcosa"]) {
      assert.equal(indirizzoApp(env({ NEXT_PUBLIC_APP_URL: v })), "https://www.immaginia.com", v);
    }
  });

  it("e se non c'è proprio niente, il dominio vero", () => {
    // È il caso reale del 10/8: la variabile mancava, e le altre venti letture
    // del progetto avevano già questo stesso ripiego. Le tre della cassa no.
    assert.equal(indirizzoApp(env({})), DOMINIO);
    assert.equal(indirizzoApp(env({ NEXT_PUBLIC_APP_URL: "" })), DOMINIO);
    assert.equal(indirizzoApp(env({ NEXT_PUBLIC_APP_URL: "   " })), DOMINIO);
  });

  it("una stringa che non è un indirizzo non passa: si va avanti", () => {
    assert.equal(indirizzoApp(env({ NEXT_PUBLIC_APP_URL: "https://" })), DOMINIO);
    // ⚠️ E non passa nemmeno mezza: `https://` da solo non e' un indirizzo,
    // e il ripiego deve essere il dominio, non quella stringa.
    assert.equal(indirizzoApp(env({ NEXT_PUBLIC_APP_URL: "://rotto" })), DOMINIO);
  });

  it("⚠️ e qualunque cosa esca è un indirizzo che si può comporre", () => {
    // Il controllo positivo generale: se una risposta non fosse un indirizzo
    // valido, `new URL` alzerebbe qui invece che dentro Stripe — cioè lo
    // scopriremmo adesso invece che davanti a un cliente.
    for (const v of [undefined, "", "  ", "immaginia.com", "http://localhost:3000", "://rotto"]) {
      const out = indirizzoApp(env({ NEXT_PUBLIC_APP_URL: v }));
      assert.doesNotThrow(() => new URL(`${out}/dashboard?success=1`), String(v));
      assert.ok(/^https?:\/\//.test(out), `${v} → ${out}`);
      assert.ok(!out.endsWith("/"), out);
    }
  });
});
