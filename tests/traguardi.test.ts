// Prove della PAGINA DEI TRAGUARDI (1/8, voce 3 della coda).
//
// Il confine: «manca la pagina che li RACCOGLIE». Ricopiare il pannello della
// Dashboard non sarebbe raccogliere niente — quello che qui c'e' e altrove no
// e' QUANDO le cose sono successe.
//
// E la cosa piu' delicata di tutta la voce e' una parola: la data in
// `quest_notice` dice quando il traguardo e' stato REGISTRATO, non quando e'
// stato raggiunto. Scrivere «raggiunto il 30 luglio» sarebbe falso in un modo
// che nessuno potrebbe correggere, perche' la data vera non ce l'ha nessuno.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { CHALLENGE_CATALOG } from "@/lib/quest-challenges";
import { REGISTRA_DA, conta, cronologia, leggiTraguardo } from "@/lib/traguardi";

const leggi = (p: string) => readFileSync(p, "utf8");

describe("da chiave a parole", () => {
  it("un livello diventa il suo nome vero, non la chiave i18n", () => {
    const t = leggiTraguardo("level:quest.level.artisan", "2026-07-30T10:00:00Z");
    assert.equal(t.genere, "livello");
    assert.equal(t.titolo, "Livello Artigiano");
  });

  it("un percorso dice anche che e' completato", () => {
    const t = leggiTraguardo("path:create", null);
    assert.equal(t.genere, "percorso");
    assert.equal(t.titolo, "Percorso Crea completato");
  });

  it("⚠️ una sfida porta la CHIAVE i18n, non una frase tradotta", () => {
    // La regola sta gia' in CLAUDE.md, pagata una volta: chi conosce la lingua
    // e' il componente, che ha `t`. Una stringa tradotta cotta nel modulo puro
    // tornerebbe in italiano a chi usa l'inglese.
    const id = CHALLENGE_CATALOG[0].id;
    const t = leggiTraguardo(`challenge:2026-W31:${id}`, null);
    assert.equal(t.genere, "sfida");
    assert.equal(t.chiaveTesto, CHALLENGE_CATALOG[0].titleKey);
    assert.equal(t.settimana, "2026-W31");
  });

  it("⚠️ una chiave che non si riconosce NON sparisce", () => {
    // Un traguardo vecchio, con un livello che nel frattempo abbiamo
    // rinominato, resta un traguardo raggiunto: nasconderlo sarebbe togliere
    // qualcosa a chi l'ha fatto.
    const t = leggiTraguardo("level:quest.level.inventato", null);
    assert.equal(t.titolo, "Livello quest.level.inventato");
    const s = leggiTraguardo("challenge:2026-W31:sfida-sparita", null);
    assert.equal(s.titolo, "sfida-sparita");
    assert.equal(s.chiaveTesto, undefined);
    const x = leggiTraguardo("boh", null);
    assert.equal(x.titolo, "boh");
  });

  it("una chiave senza due punti non manda in errore", () => {
    for (const chiave of ["level", "path", "challenge", ""]) {
      assert.doesNotThrow(() => leggiTraguardo(chiave, null));
    }
  });
});

describe("la cronologia mette in ordine, e non finge", () => {
  const righe = [
    { chiave: "path:create", registratoIl: "2026-07-30T09:00:00Z" },
    { chiave: "level:quest.level.artisan", registratoIl: "2026-08-01T09:00:00Z" },
    { chiave: "challenge:2026-W31:weekly.exports.3", registratoIl: null },
    { chiave: "path:explore", registratoIl: "2026-07-31T09:00:00Z" },
  ];

  it("dalla piu' recente", () => {
    const ordine = cronologia(righe).map((t) => t.chiave);
    assert.deepEqual(ordine.slice(0, 3), [
      "level:quest.level.artisan",
      "path:explore",
      "path:create",
    ]);
  });

  it("⚠️ quelle senza data vanno in FONDO, non in cima", () => {
    // In cima fingerebbero di essere le ultime.
    assert.equal(cronologia(righe).at(-1)!.registratoIl, null);
  });

  it("un elenco vuoto e' un elenco vuoto, non un errore", () => {
    assert.deepEqual(cronologia([]), []);
  });

  it("il conteggio separa i tre generi", () => {
    const c = conta(cronologia(righe));
    assert.deepEqual(c, { livelli: 1, percorsi: 2, sfide: 1 });
  });
});

describe("⚠️ la parola «registrato», che e' tutta la voce", () => {
  const pagina = leggi("src/app/(dashboard)/traguardi/traguardi-client.tsx");

  it("la pagina dice REGISTRATO e non «raggiunto il»", () => {
    assert.match(pagina, /<b>registrato<\/b>/);
    assert.doesNotMatch(pagina, /raggiunto il \{/);
  });

  it("e dice da quando si registra, con la data vera", () => {
    assert.match(pagina, /REGISTRA_DA/);
    assert.equal(REGISTRA_DA, "2026-07-30");
  });

  it("una riga senza data lo dice, invece di inventarne una", () => {
    assert.match(pagina, /data non registrata/);
  });
});

describe("la pagina esiste, ha una porta, e sta fuori dai motori", () => {
  it("⚠️ dal pannello Quest ci si arriva", () => {
    // Senza collegamento sarebbe una pagina che nessuno trova: e' il difetto
    // della «funzione senza porta», gia' costato tre volte in questo progetto.
    const pannello = leggi("src/app/(dashboard)/quest-panel.tsx");
    assert.match(pannello, /href="\/traguardi"/);
    assert.match(pannello, /data-testid="quest-vai-traguardi"/);
  });

  it("⚠️ e' `noindex`, in pagina E in robots.txt", () => {
    // Due porte: qui dentro ci sono le sfide settimanali e i percorsi a meta'
    // di UNA persona. Gli attestati, che sono fatti per essere condivisi,
    // hanno gia' la loro pagina pubblica.
    assert.match(
      leggi("src/app/(dashboard)/traguardi/page.tsx"),
      /robots: \{ index: false, follow: false \}/,
    );
    assert.match(leggi("src/app/robots.ts"), /"\/traguardi"/);
  });

  it("chiede la sessione: non e' una pagina da leggere sloggati", () => {
    assert.match(leggi("src/app/(dashboard)/traguardi/page.tsx"), /await protectServer\(\)/);
  });

  it("la cronologia arriva dall'API, letta DOPO che i traguardi sono stati registrati", () => {
    // Leggendola prima, un traguardo raggiunto adesso comparirebbe solo al
    // caricamento successivo.
    const rotta = leggi("src/app/api/[[...route]]/quest.ts");
    assert.ok(
      rotta.indexOf("announceQuestMilestones") < rotta.indexOf("traguardiDi(userId)"),
      "la cronologia si legge prima di registrare",
    );
  });

  it("la lettura del database cede a vuoto invece di rompere la pagina", () => {
    const store = leggi("src/lib/server/traguardi-store.ts");
    assert.match(store, /catch \{\s*return \[\];/);
    assert.match(store, /LIMIT 500/);
  });
});
