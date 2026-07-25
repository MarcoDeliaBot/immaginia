import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  APP_HOSTS,
  UNIVERSAL_LINK_PATHS,
  isInternalPath,
  resolveDeepLink,
  schemeUrl,
  shareUrl,
} from "../src/lib/deep-links";

describe("link che entrano nell'app", () => {
  it("apre la schermata giusta da un link universale", () => {
    assert.deepEqual(resolveDeepLink("https://www.immaginia.com/d/abc123"), {
      kind: "internal",
      path: "/d/abc123",
    });
  });

  it("funziona anche senza www", () => {
    assert.equal(resolveDeepLink("https://immaginia.com/board").kind, "internal");
  });

  it("accetta lo schema personalizzato usato come ripiego", () => {
    assert.deepEqual(resolveDeepLink("immaginia://editor/p42"), {
      kind: "internal",
      path: "/editor/p42",
    });
  });

  it("conserva parametri e ancora: servono a portare al punto esatto", () => {
    assert.deepEqual(resolveDeepLink("https://www.immaginia.com/u/marco?tab=post#top"), {
      kind: "internal",
      path: "/u/marco?tab=post#top",
    });
  });

  it("il maiuscolo nel dominio non è un dominio diverso", () => {
    assert.equal(resolveDeepLink("https://WWW.Immaginia.com/gallery").kind, "internal");
  });
});

describe("link che NON devono entrare nell'app", () => {
  it("un sito estraneo esce nel browser di sistema, non nel webview", () => {
    const resolved = resolveDeepLink("https://evil.example.com/phishing");
    assert.equal(resolved.kind, "external");
  });

  it("un dominio che ci somiglia non è nostro", () => {
    // immaginia.com.evil.example passa qualunque controllo fatto con "include"
    for (const url of [
      "https://immaginia.com.evil.example/d/1",
      "https://notimmaginia.com/d/1",
      "https://immaginia.com.br/d/1",
    ]) {
      assert.equal(resolveDeepLink(url).kind, "external", url);
    }
  });

  it("javascript:, data: e file: si ignorano e basta", () => {
    for (const url of ["javascript:alert(1)", "data:text/html,<script>x</script>", "file:///etc/passwd"]) {
      assert.deepEqual(resolveDeepLink(url), { kind: "ignore" }, url);
    }
  });

  it("un indirizzo con credenziali dentro si ignora", () => {
    // https://www.immaginia.com@evil.example/ finisce su evil.example
    assert.deepEqual(resolveDeepLink("https://www.immaginia.com@evil.example/d/1"), {
      kind: "ignore",
    });
  });

  it("uno schema personalizzato verso un percorso sconosciuto non apre nulla", () => {
    assert.deepEqual(resolveDeepLink("immaginia://admin/segreti"), { kind: "ignore" });
  });

  it("una nostra pagina che l'app non conosce va nel browser, non in un vicolo cieco", () => {
    assert.equal(resolveDeepLink("https://www.immaginia.com/termini").kind, "external");
  });

  it("niente indirizzo, niente da fare", () => {
    for (const value of ["", "   ", null, undefined, "non-un-url"]) {
      assert.deepEqual(resolveDeepLink(value), { kind: "ignore" }, String(value));
    }
  });
});

describe("percorsi ammessi", () => {
  it("riconosce i percorsi dell'app e rifiuta il resto", () => {
    assert.equal(isInternalPath("/editor/abc"), true);
    assert.equal(isInternalPath("/admin"), false);
    assert.equal(isInternalPath("/api/admin/migrate"), false);
  });

  it("un percorso travestito da indirizzo assoluto non passa", () => {
    // "//evil.example" in un href è un altro sito, non una sottocartella
    assert.equal(resolveDeepLink("immaginia:////evil.example/d/1").kind, "ignore");
  });
});

describe("indirizzi da condividere", () => {
  it("condivide sempre https e www: un solo indirizzo canonico", () => {
    assert.equal(shareUrl("/d/abc"), "https://www.immaginia.com/d/abc");
    assert.equal(shareUrl("d/abc"), "https://www.immaginia.com/d/abc");
  });

  it("la forma con schema personalizzato è coerente con quella universale", () => {
    assert.equal(schemeUrl("/d/abc"), "immaginia://d/abc");
    assert.equal(resolveDeepLink(schemeUrl("/d/abc")).kind, "internal");
  });
});

describe("configurazioni di piattaforma", () => {
  it("ogni percorso dichiarato ai link universali è davvero apribile nell'app", () => {
    for (const pattern of UNIVERSAL_LINK_PATHS) {
      const sample = pattern.replace("*", "esempio");
      assert.equal(isInternalPath(sample.replace(/\/$/, "") || "/"), true, pattern);
    }
  });

  it("i domini dichiarati sono esattamente due, senza sorprese", () => {
    assert.deepEqual([...APP_HOSTS], ["www.immaginia.com", "immaginia.com"]);
  });
});
