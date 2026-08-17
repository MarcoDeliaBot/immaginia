// ─────────────────────────────────────────────────────────────────────────────
// LA RICEVUTA DELLA RIPROVA: LA PROVA CHE LA GENERAZIONE C'E' STATA
// (voce 131, giro correttivo del 15/8).
//
// ── IL DIFETTO CHE QUESTO FILE INCHIODA ──
// La prima stesura della riprova accettava, da una persona autenticata, una
// chiave UUID QUALUNQUE piu' byte QUALUNQUE che `sharp` sapesse leggere.
// Nessuno stato del server, nessuna firma: niente legava quella chiave e quei
// byte a una generazione fatta davvero per quella persona. Il prefisso
// `generate/<utente>/` impediva di toccare i file altrui, e quello era
// verificato; ma «non posso scrivere da te» non e' «questo l'ho generato io».
// Una rotta chiamata «riprova» era un deposito di immagini arbitrarie:
// autenticato, limitato a raffica, e pur sempre un deposito.
//
// ── LA RISPOSTA, IN UNA RIGA ──
// Chi consegna firma una RICEVUTA che dice che cosa e' stato generato, per chi,
// e fino a quando si puo' rimetterlo via. La riprova non crede piu' a niente
// che arrivi dal browser: rilegge i byte e li confronta con la ricevuta.
//
// ── ⚠️ PERCHE' QUI IL SEGRETO NON HA UN RIPIEGO DI SVILUPPO ──
// `verify-token.ts`, `team-invite.ts` e `features/images/providers.ts` tornano
// tutti una stringa fissa quando `AUTH_SECRET` manca fuori da produzione. Per
// questa firma sarebbe il difetto peggiore possibile: con un segreto noto e
// costante la contraffazione riesce, e riesce PROPRIO DOVE GIRANO QUESTE PROVE.
// Quindi qui si solleva sempre, e la consegna se ne fa carico smettendo di
// offrire la riprova — mai offrendone una insicura.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, it } from "node:test";

import {
  SCOPO_RICEVUTA,
  TTL_MASSIMO_MS,
  emettiRicevuta,
  verificaRicevuta,
  type DatiRicevuta,
} from "../src/lib/server/ricevuta-conservazione";

const SEGRETO = "un-segreto-di-prova-lungo-abbastanza-0123456789";
const segreto = () => SEGRETO;
const T0 = 1_760_000_000_000;

/** I sette campi che la ricevuta lega insieme, piu' i due istanti. */
interface CampiRicevuta {
  userId: string;
  chiave: string;
  sha256: string;
  contentType: string;
  width: number;
  height: number;
  promptSha256: string;
}

const BASE: CampiRicevuta = {
  userId: "utente-1",
  chiave: "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70",
  sha256: "a".repeat(64),
  contentType: "image/png",
  width: 1216,
  height: 688,
  promptSha256: "b".repeat(64),
};

const emetti = (
  sovrascrivi: Partial<CampiRicevuta> = {},
  opzioni: { adesso?: () => number; ttlMs?: number } = {},
) =>
  emettiRicevuta(
    { ...BASE, ...sovrascrivi },
    {
      segreto,
      adesso: opzioni.adesso ?? (() => T0),
      ...(opzioni.ttlMs === undefined ? {} : { ttlMs: opzioni.ttlMs }),
    },
  );

const verifica = (grezza: unknown, adesso = () => T0) =>
  verificaRicevuta(grezza, { segreto, adesso });

const dentro = (ricevuta: string): DatiRicevuta => {
  const esito = verifica(ricevuta);
  if (!esito.ok) throw new Error(`attesa valida, invece: ${esito.motivo}`);
  return esito.dati;
};

// ═══════════════════════════════════════════════════════════════════════════

describe("una ricevuta emessa si rilegge intera", () => {
  it("⚠️ CONTROLLO POSITIVO: i campi tornano indietro identici", () => {
    // Senza questa riga, ogni prova qui sotto sarebbe verde anche con una
    // verifica che rifiuta tutto — cioe' con la riprova spenta per sempre.
    const dati = dentro(emetti());
    assert.equal(dati.userId, BASE.userId);
    assert.equal(dati.chiave, BASE.chiave);
    assert.equal(dati.sha256, BASE.sha256);
    assert.equal(dati.contentType, BASE.contentType);
    assert.equal(dati.width, BASE.width);
    assert.equal(dati.height, BASE.height);
    assert.equal(dati.promptSha256, BASE.promptSha256);
    assert.equal(dati.emessaIl, T0);
    assert.equal(dati.scadeIl, T0 + TTL_MASSIMO_MS);
  });

  it("il gettone e' base64url: niente +, / o = da riscrivere per strada", () => {
    const r = emetti();
    assert.equal(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(r), true, r.slice(0, 40));
  });

  it("⚠️ non porta il testo del prompt: solo la sua impronta", () => {
    // La ricevuta viaggia nel browser. Il prompt e' roba di chi l'ha scritto, e
    // la voce dice di non allargare la conservazione del prompt.
    const r = emetti({ promptSha256: "c".repeat(64) });
    const chiaro = Buffer.from(r.split(".")[0], "base64url").toString("utf8");
    assert.equal(chiaro.includes("un faro sulla scogliera"), false);
    assert.equal(chiaro.includes("c".repeat(64)), true, "l'impronta invece c'e'");
  });
});

describe("⚠️ ogni campo e' legato dalla firma: mutarne uno solo chiude la porta", () => {
  // Il difetto da prendere e' una ricevuta vera riusata per un'altra immagine,
  // un'altra persona o un'altra misura. Si muta un campo per volta, e ogni
  // volta si pretende un rifiuto.
  const mutazioni: Array<[string, Partial<CampiRicevuta>]> = [
    ["userId", { userId: "utente-2" }],
    ["chiave", { chiave: "11111111-2222-4333-8444-555555555555" }],
    ["sha256 dei byte", { sha256: "d".repeat(64) }],
    ["contentType", { contentType: "image/webp" }],
    ["width", { width: 1217 }],
    ["height", { height: 689 }],
    ["sha256 del prompt", { promptSha256: "e".repeat(64) }],
  ];

  for (const [nome, cambio] of mutazioni) {
    it(`«${nome}» cambiato: la firma non regge`, () => {
      // Si prende il payload dell'una e la firma dell'altra: e' esattamente
      // quello che puo' fare chi ha in mano una ricevuta legittima.
      const buona = emetti();
      const altra = emetti(cambio);
      assert.notEqual(altra.split(".")[0], buona.split(".")[0], "il payload deve cambiare");
      const contraffatta = `${altra.split(".")[0]}.${buona.split(".")[1]}`;
      const esito = verifica(contraffatta);
      assert.equal(esito.ok, false, nome);
      if (!esito.ok) assert.equal(esito.motivo, "firma", nome);
    });
  }

  it("«emessa il» e «scade il» sono firmati come gli altri", () => {
    const buona = emetti();
    const spostata = emetti({}, { adesso: () => T0 + 60_000 });
    const contraffatta = `${spostata.split(".")[0]}.${buona.split(".")[1]}`;
    assert.equal(verifica(contraffatta, () => T0 + 60_000).ok, false);
  });
});

describe("⚠️ scopo e segreto: due domini non si confondono", () => {
  it("lo scopo separa i domini: la stessa chiave non firma un'altra cosa", () => {
    // Senza dominio, un gettone firmato altrove con AUTH_SECRET — un invito, un
    // token di verifica — potrebbe valere qui.
    const chiaro = Buffer.from(emetti().split(".")[0], "base64url").toString("utf8");
    assert.equal(
      chiaro.includes(SCOPO_RICEVUTA),
      true,
      "lo scopo deve stare DENTRO cio' che si firma",
    );
    const altroScopo = chiaro.replace(SCOPO_RICEVUTA, "immaginia/altro-scopo/v1");
    const p2 = Buffer.from(altroScopo, "utf8").toString("base64url");
    const f2 = createHmac("sha256", SEGRETO).update(altroScopo).digest("base64url");
    assert.equal(verifica(`${p2}.${f2}`).ok, false, "un altro dominio non vale qui");
  });

  it("una firma fatta con un altro segreto non vale", () => {
    const chiaro = Buffer.from(emetti().split(".")[0], "base64url").toString("utf8");
    const p = Buffer.from(chiaro, "utf8").toString("base64url");
    const f = createHmac("sha256", "un-altro-segreto").update(chiaro).digest("base64url");
    const esito = verifica(`${p}.${f}`);
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.motivo, "firma");
  });
});

describe("la scadenza e' deterministica, con l'orologio iniettato", () => {
  it("⚠️ il tetto e' quindici minuti, e una richiesta piu' lunga non lo alza", () => {
    const dati = dentro(emetti({}, { ttlMs: 60 * 60_000 }));
    assert.equal(TTL_MASSIMO_MS, 15 * 60_000);
    assert.equal(dati.scadeIl - dati.emessaIl, TTL_MASSIMO_MS);
  });

  it("un TTL piu' corto si rispetta: il tetto e' un massimo, non un valore fisso", () => {
    const dati = dentro(emetti({}, { ttlMs: 60_000 }));
    assert.equal(dati.scadeIl - dati.emessaIl, 60_000);
  });

  it("⚠️ il confine: valida a scadeIl-1, scaduta a scadeIl e a scadeIl+1", () => {
    const r = emetti();
    const scadeIl = T0 + TTL_MASSIMO_MS;
    assert.equal(verifica(r, () => scadeIl - 1).ok, true, "un millisecondo prima e' buona");
    const alLimite = verifica(r, () => scadeIl);
    assert.equal(alLimite.ok, false, "all'istante esatto e' scaduta");
    if (!alLimite.ok) assert.equal(alLimite.motivo, "scaduta");
    const dopo = verifica(r, () => scadeIl + 1);
    assert.equal(dopo.ok, false);
    if (!dopo.ok) assert.equal(dopo.motivo, "scaduta");
  });

  it("una ricevuta emessa nel futuro non vale", () => {
    assert.equal(verifica(emetti({}, { adesso: () => T0 + 3_600_000 }), () => T0).ok, false);
  });
});

describe("⚠️ senza segreto non si firma, e non si accetta niente", () => {
  const senzaSegreti = (azione: () => void): void => {
    const a = process.env.AUTH_SECRET;
    const n = process.env.NEXTAUTH_SECRET;
    delete process.env.AUTH_SECRET;
    delete process.env.NEXTAUTH_SECRET;
    try {
      azione();
    } finally {
      if (a === undefined) delete process.env.AUTH_SECRET;
      else process.env.AUTH_SECRET = a;
      if (n === undefined) delete process.env.NEXTAUTH_SECRET;
      else process.env.NEXTAUTH_SECRET = n;
    }
  };

  it("emettere solleva: nessun ripiego a un segreto di sviluppo", () => {
    senzaSegreti(() => {
      assert.throws(
        () => emettiRicevuta(BASE, { adesso: () => T0 }),
        /AUTH_SECRET/,
        "un segreto fisso renderebbe la contraffazione possibile proprio qui",
      );
    });
  });

  it("verificare si CHIUDE: senza segreto nessuna ricevuta e' valida", () => {
    const r = emetti();
    let esito: ReturnType<typeof verificaRicevuta> | null = null;
    senzaSegreti(() => {
      esito = verificaRicevuta(r, { adesso: () => T0 });
    });
    assert.notEqual(esito, null);
    const letto = esito as unknown as ReturnType<typeof verificaRicevuta>;
    assert.equal(letto.ok, false);
    if (!letto.ok) assert.equal(letto.motivo, "senza-segreto");
    // ⚠️ Controllo positivo: la STESSA ricevuta, col segreto, passa. Senza
    // questa riga il rifiuto qui sopra non proverebbe niente.
    assert.equal(verifica(r).ok, true);
  });

  it("NEXTAUTH_SECRET regge da solo: il ripiego che il repository gia' ammette", () => {
    const a = process.env.AUTH_SECRET;
    const n = process.env.NEXTAUTH_SECRET;
    delete process.env.AUTH_SECRET;
    process.env.NEXTAUTH_SECRET = SEGRETO;
    try {
      const r = emettiRicevuta(BASE, { adesso: () => T0 });
      assert.equal(verificaRicevuta(r, { adesso: () => T0 }).ok, true);
    } finally {
      if (a === undefined) delete process.env.AUTH_SECRET;
      else process.env.AUTH_SECRET = a;
      if (n === undefined) delete process.env.NEXTAUTH_SECRET;
      else process.env.NEXTAUTH_SECRET = n;
    }
  });
});

describe("cio' che non e' una ricevuta non manda in pezzi la verifica", () => {
  for (const spazzatura of ["", "a", "a.", ".b", "a.b.c", "@@@.###"]) {
    it(`«${spazzatura}» → rifiutata, senza eccezioni`, () => {
      assert.equal(verifica(spazzatura).ok, false);
    });
  }

  for (const [nome, valore] of [
    ["null", null],
    ["undefined", undefined],
    ["numero", 42],
    ["oggetto", {}],
    ["elenco", []],
  ] as Array<[string, unknown]>) {
    it(`«${nome}» → rifiutata, senza eccezioni`, () => {
      assert.equal(verifica(valore).ok, false);
    });
  }

  it("⚠️ una firma di lunghezza diversa non fa esplodere `timingSafeEqual`", () => {
    // `timingSafeEqual` solleva se i due buffer hanno lunghezze diverse: se il
    // confronto non lo prevede, un gettone corto diventa un 500 invece di un
    // rifiuto — e un 500 e' un modo di dire «qui c'e' qualcosa».
    const r = emetti();
    const esito = verifica(`${r.split(".")[0]}.corta`);
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.motivo, "firma");
  });
});
