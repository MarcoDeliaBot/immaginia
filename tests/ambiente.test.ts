// Prove del catalogo delle variabili d'ambiente (1/8, punto 4 dell'audit).
//
// ⚠️ LA COSA PIU' IMPORTANTE CHE VERIFICANO: che `validaAmbiente` **non lanci
// mai**. La tentazione, leggendo «validazione con Zod», e' morire all'avvio se
// manca qualcosa. Su Vercel ogni rotta e' la stessa funzione: una variabile
// facoltativa mancante abbatterebbe tutto il sito. Questo progetto ha gia' la
// regola scritta al contrario — «un database muto non deve abbattere la
// dashboard» — e qui vale identica.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  AMBIENTE,
  NOMI_AMBIENTE,
  statoAmbiente,
  validaAmbiente,
} from "@/lib/ambiente";

const MINIMO = {
  DATABASE_URL: "postgres://x",
  AUTH_SECRET: "abcdefghijklmnop",
  NEXT_PUBLIC_APP_URL: "https://www.immaginia.com",
};

describe("il catalogo si descrive da solo", () => {
  it("nessun nome ripetuto: due voci per la stessa variabile sono due verita'", () => {
    assert.equal(new Set(NOMI_AMBIENTE).size, NOMI_AMBIENTE.length);
  });

  it("ogni voce dice cosa si rompe senza, con una frase e non un'etichetta", () => {
    for (const v of AMBIENTE) {
      assert.ok(v.senza.length > 12, `«${v.nome}» non spiega cosa si perde`);
      assert.ok(v.area.length >= 2, `«${v.nome}» non ha un'area`);
    }
  });

  it("⚠️ le chiavi che legge NextAuth dicono CHI le legge", () => {
    // Non compaiono in nessun `process.env.` nostro: un controllo che cercasse
    // solo quello le direbbe morte, e toglierle spegnerebbe l'accesso in
    // silenzio. `letta` esiste per questo.
    for (const nome of ["AUTH_GOOGLE_SECRET", "AUTH_GITHUB_SECRET"]) {
      const v = AMBIENTE.find((x) => x.nome === nome);
      assert.ok(v, `${nome} non e' dichiarata`);
      assert.match(String(v.letta), /NextAuth/);
    }
  });

  it("le obbligatorie sono poche e sono quelle vere", () => {
    // Se questa lista cresce, il prodotto e' diventato piu' fragile: deve
    // costare una riga qui e una discussione.
    const obbligatorie = AMBIENTE.filter((v) => v.classe === "obbligatoria").map((v) => v.nome);
    assert.deepEqual(obbligatorie.sort(), [
      "AUTH_SECRET",
      "DATABASE_URL",
      "NEXT_PUBLIC_APP_URL",
    ]);
  });
});

describe("⚠️ la validazione descrive, non interrompe", () => {
  it("con l'ambiente VUOTO non lancia: torna il quadro", () => {
    // E' il caso che conta: se lanciasse, su Vercel un ambiente incompleto
    // spegnerebbe ogni rotta, comprese quelle che non c'entrano niente.
    assert.doesNotThrow(() => validaAmbiente({}));
    const esito = validaAmbiente({});
    assert.equal(esito.ok, false);
    assert.equal(esito.esiti.length, AMBIENTE.length);
  });

  it("con valori malformati non lancia", () => {
    assert.doesNotThrow(() =>
      validaAmbiente({ ...MINIMO, NEXT_PUBLIC_APP_URL: "non-un-indirizzo" }),
    );
  });

  it("`ok` guarda solo le obbligatorie: una funzione spenta non e' un guasto", () => {
    const esito = validaAmbiente(MINIMO);
    assert.equal(esito.ok, true, "con le tre obbligatorie deve bastare");
    assert.ok(
      esito.esiti.some((e) => e.stato === "assente"),
      "e le facoltative devono comunque risultare assenti",
    );
  });

  it("una obbligatoria non valida rende `ok` falso", () => {
    assert.equal(validaAmbiente({ ...MINIMO, NEXT_PUBLIC_APP_URL: "boh" }).ok, false);
  });

  it("dice PERCHE' e' assente, non solo che manca", () => {
    const e = validaAmbiente({}).esiti.find((x) => x.nome === "STRIPE_WEBHOOK_SECRET");
    assert.match(String(e?.nota), /Pro/);
  });
});

describe("⚠️ l'esito si puo' mostrare: non contiene valori", () => {
  it("nessun valore compare nel quadro, nemmeno per le variabili presenti", () => {
    // `statoAmbiente` finisce in un pannello. Se ci finisse dentro il valore di
    // AUTH_SECRET sarebbe una credenziale su uno schermo.
    const segreto = "sk_live_segretissimo_non_deve_uscire";
    const quadro = statoAmbiente({ ...MINIMO, STRIPE_SECRET_KEY: segreto });
    assert.doesNotMatch(JSON.stringify(quadro), new RegExp(segreto));
  });

  it("raggruppa per area e dice quali sono accese", () => {
    const quadro = statoAmbiente({ ...MINIMO });
    const database = quadro.aree.find((a) => a.area === "database");
    assert.equal(database?.acceso, true);
    const pagamenti = quadro.aree.find((a) => a.area === "pagamenti");
    assert.equal(pagamenti?.acceso, false);
    assert.ok((pagamenti?.mancano.length ?? 0) > 0);
  });

  it("le storiche non compaiono come area da accendere", () => {
    // Un ripiego non e' una funzione: metterlo fra le cose «spente» farebbe
    // configurare a qualcuno una variabile che non deve piu' esistere.
    const quadro = statoAmbiente(MINIMO);
    const nomi = quadro.aree.flatMap((a) => a.mancano.map((m) => m.nome));
    assert.ok(!nomi.includes("NEXTAUTH_SECRET"));
    assert.ok(!nomi.includes("UPLOADTHING_SECRET"));
  });
});

describe("il catalogo e' l'unico elenco, e il gate lo verifica", () => {
  it("`npm run check` esegue il controllo delle variabili", () => {
    // Un controllo che nessuno esegue e' copertura che tutti credono di avere:
    // e' la lezione dei diciannove file di prova orfani del 27/7.
    const pkg = readFileSync("package.json", "utf8");
    assert.match(pkg, /check-env\.mjs/);
    assert.match(pkg, /npm run test:env/);
  });
});
