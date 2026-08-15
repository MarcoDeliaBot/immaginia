// ─────────────────────────────────────────────────────────────────────────────
// LA POLITICA DEL PROFILO QUANDO SI GUASTA UNA LETTURA SOLA (voce 36, 15/8).
//
// ── PERCHÉ IL NOME NON FINISCE IN `.test.ts` ──
// Le prove qui sotto intercettano `@/db/drizzle` con `mock.module`, che su Node
// 22 richiede `--experimental-test-module-mocks`. Il runner della suite
// (`tsx --test tests/*.test.ts`) quel flag non lo passa — e non glielo si passa
// apposta: cambiare il lanciatore condiviso per una prova sola tocca ogni altra
// sessione che lavora su questo repository. Un file che si auto-salta in
// silenzio sarebbe però peggio: una prova che non corre mai è verde per
// distrazione. Quindi il file resta FUORI dal glob e ha uno script suo:
//
//     npm run test:contatti-politica
//
// ── IL DIFETTO CHE QUESTE PROVE HANNO TROVATO ──
// `politicaContatto` decide se sul profilo pubblico si accende il bottone
// «Contatta». Aveva già un `catch` suo che rispondeva con la politica chiusa, e
// da fuori sembrava bastare. Non bastava. La lettura «fra noi due c'è già
// qualcosa?» (`statoFraDue`) aveva un `catch` PIÙ INTERNO che rispondeva
// `null` — e lì `null` non vuol dire «non lo so», vuol dire «fra voi non c'è
// niente», che è esattamente il valore che ACCENDE il bottone. Il `catch`
// esterno quell'errore non lo vedeva mai, perché quello interno se l'era già
// mangiato. Un singhiozzo del database diventava un permesso.
//
// ── ⚠️ LA DISTINZIONE CHE QUESTO FILE TIENE FERMA ──
// «Fra i due non c'è nessuna richiesta» e «non ho potuto leggere» arrivavano
// tutti e due come `null`. Il primo è un ELENCO VUOTO ed è giusto che il
// bottone si accenda: è la riservatezza che funziona, non un permesso. Il
// secondo è un GUASTO, e lì il bottone deve restare spento. Le due prove stanno
// una accanto all'altra apposta: stesse dipendenze tranne una riga, e devono
// dare risposte OPPOSTE. Una sola delle due, da sola, non proverebbe niente.
//
// ── E OGNI GUASTO HA IL SUO CONTROLLO POSITIVO ──
// Una guardia che dice sempre «no» è rotta quanto una che dice sempre «sì», e
// non si vede. Per questo ogni prova negativa asserisce anche che la lettura da
// guastare è stata DAVVERO tentata: senza, un riconoscitore di SQL sbagliato
// darebbe verde non guastando niente.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const DRIZZLE = path.join(RADICE, "src/db/drizzle.ts");
const STORE = pathToFileURL(
  path.join(RADICE, "src/lib/server/contatti-store.ts"),
).href;

const M = mock as unknown as {
  module: (s: string, o: Record<string, unknown>) => void;
  reset: () => void;
};

/**
 * Il testo di una query drizzle, ricostruito dai suoi pezzi.
 *
 * Serve per guastare UNA lettura invece di tutte: far cadere l'intero database
 * proverebbe solo che con il database spento non si fa niente, che è la cosa
 * che già sapevamo. Il difetto vive nel caso misto — una lettura risponde,
 * l'altra no — ed è l'unico modo per raggiungerlo.
 */
const testoSql = (q: unknown): string => {
  const parti: string[] = [];
  const visita = (v: unknown, prof = 0): void => {
    if (v == null || prof > 6) return;
    if (typeof v === "string") return void parti.push(v);
    if (Array.isArray(v)) return void v.forEach((x) => visita(x, prof + 1));
    if (typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (Array.isArray(o.queryChunks)) {
        o.queryChunks.forEach((x) => visita(x, prof + 1));
      } else if (o.value !== undefined) visita(o.value, prof + 1);
    }
  };
  visita(q);
  return parti.join(" ").replace(/\s+/g, " ").trim();
};

/** Le tre letture che contano, riconosciute dal loro SQL. */
const E_PREFERENZA = (t: string) => t.includes('FROM "preferenza_utente"');
const E_STATO_FRA_DUE = (t: string) =>
  t.includes('SELECT "stato"') && t.includes('FROM "richiesta_contatto"');
const E_SEGUE = (t: string) => t.includes('FROM "follow"');

type Righe = { rows: unknown[] };

/**
 * Monta un db finto e restituisce `politicaContatto` da un'istanza FRESCA del
 * modulo di prodotto — che resta non modificato.
 */
const conDb = async (esegui: (testo: string) => Promise<Righe>, caso: string) => {
  M.reset();
  const viste: string[] = [];
  M.module(DRIZZLE, {
    namedExports: {
      db: {
        execute: async (q: unknown) => {
          const t = testoSql(q);
          viste.push(t);
          return esegui(t);
        },
      },
      risolviConnessione: () => "finto",
    },
  });
  const store = (await import(`${STORE}?caso=${caso}`)) as {
    politicaContatto: (
      destinatarioId: string,
      meId: string | null,
    ) => Promise<{
      aperti: boolean;
      puoi: boolean;
      inAttesa: boolean;
      accettata: boolean;
    }>;
  };
  return { politicaContatto: store.politicaContatto, viste };
};

const VUOTO = async (): Promise<Righe> => ({ rows: [] });
const CHIUSA = { aperti: false, puoi: false, inAttesa: false, accettata: false };

// ── 1 · L'ELENCO VUOTO È UN PERMESSO, E RESTA TALE ──────────────────────────
test("nessuna richiesta fra i due: «Contatta» si accende", async () => {
  const { politicaContatto, viste } = await conDb(VUOTO, "vuoto");
  const p = await politicaContatto("creator", "cliente");
  // ⚠️ Il controllo positivo della sonda: se il riconoscitore di SQL non
  // trovasse mai questa query, tutte le prove negative sarebbero verdi senza
  // aver guastato niente.
  assert.equal(
    viste.some(E_STATO_FRA_DUE),
    true,
    "la lettura da guastare non viene nemmeno tentata: il riconoscitore è sbagliato",
  );
  assert.deepEqual(p, {
    aperti: true,
    puoi: true,
    inAttesa: false,
    accettata: false,
  });
});

// ── 2 · IL CONTROESEMPIO: LA STESSA LETTURA, MA CHE SI GUASTA ───────────────
test("se la lettura dello stato non risponde, «Contatta» NON compare", async () => {
  const { politicaContatto, viste } = await conDb(async (t) => {
    if (E_STATO_FRA_DUE(t)) throw new Error("il database non ha risposto");
    return { rows: [] };
  }, "guasto-stato");
  const p = await politicaContatto("creator", "cliente");
  assert.equal(
    viste.some(E_PREFERENZA),
    true,
    "la preferenza non è stata letta: il guasto non è mirato, è un blackout",
  );
  assert.equal(
    viste.some(E_STATO_FRA_DUE),
    true,
    "la lettura da guastare non è stata tentata",
  );
  assert.equal(
    p.puoi,
    false,
    "un guasto del database ha acceso il bottone «Contatta»",
  );
  assert.deepEqual(p, CHIUSA, "dalla politica è uscito qualcosa oltre al no");
});

// ── 3 · L'ALTRA META': IL `catch` ESTERNO FUNZIONAVA GIÀ ────────────────────
test("se la preferenza non risponde, era già chiuso (e deve restarlo)", async () => {
  // Questa passava anche PRIMA della correzione, ed è la riga che dimostra
  // dove stava il difetto: non in `politicaContatto`, ma nella lettura interna
  // che si mangiava l'errore prima che lui potesse vederlo.
  const { politicaContatto } = await conDb(async (t) => {
    if (E_PREFERENZA(t)) throw new Error("il database non ha risposto");
    return { rows: [] };
  }, "guasto-preferenza");
  assert.deepEqual(await politicaContatto("creator", "cliente"), CHIUSA);
});

// ── 4 · «SOLO CHI SEGUO»: LA TERZA LETTURA, CON IL SUO CONTROLLO ────────────
test("con «solo chi seguo», se la lettura di follow non risponde, niente bottone", async () => {
  const { politicaContatto, viste } = await conDb(async (t) => {
    if (E_PREFERENZA(t)) return { rows: [{ valore: "seguo" }] };
    if (E_SEGUE(t)) throw new Error("il database non ha risposto");
    return { rows: [] };
  }, "guasto-follow");
  const p = await politicaContatto("creator", "cliente");
  assert.equal(viste.some(E_SEGUE), true, "la lettura di follow non è stata tentata");
  assert.equal(p.puoi, false, "un guasto su «follow» ha acceso il bottone");
});

test("controllo positivo di «solo chi seguo»: se mi segue, il bottone c'è", async () => {
  // Senza questa riga la prova qui sopra sarebbe soddisfatta anche da una
  // politica che risponde «no» sempre, cioè da una guardia rotta al contrario.
  const { politicaContatto } = await conDb(async (t) => {
    if (E_PREFERENZA(t)) return { rows: [{ valore: "seguo" }] };
    if (E_SEGUE(t)) return { rows: [{ uno: 1 }] };
    return { rows: [] };
  }, "seguo-ok");
  const p = await politicaContatto("creator", "cliente");
  assert.equal(p.puoi, true, "il percorso «seguo» sano non accende il bottone");
});

// ── 5 · GLI STATI VERI CONTINUANO A LEGGERSI ────────────────────────────────
test("con una richiesta già in attesa, il bottone lascia il posto allo stato", async () => {
  const { politicaContatto } = await conDb(async (t) => {
    if (E_STATO_FRA_DUE(t)) return { rows: [{ stato: "in_attesa" }] };
    return { rows: [] };
  }, "in-attesa");
  assert.deepEqual(await politicaContatto("creator", "cliente"), {
    aperti: true,
    puoi: false,
    inAttesa: true,
    accettata: false,
  });
});

test("con un contatto già accettato, «Contatta» non torna a comparire", async () => {
  const { politicaContatto } = await conDb(async (t) => {
    if (E_STATO_FRA_DUE(t)) return { rows: [{ stato: "accettata" }] };
    return { rows: [] };
  }, "accettata");
  assert.deepEqual(await politicaContatto("creator", "cliente"), {
    aperti: true,
    puoi: false,
    inAttesa: false,
    accettata: true,
  });
});
