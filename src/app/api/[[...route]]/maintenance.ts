// ─────────────────────────────────────────────────────────────────────────────
// MANUTENZIONE — operazioni una-tantum sul database (27/7).
//
// ── PERCHE' UN MODULO SUO E NON DENTRO admin.ts ──
// `admin.ts` ha un budget bloccante ed era gia' al tetto: aggiungerci una rotta
// lo superava. La regola del progetto e' estrarre, non alzare il tetto — e qui
// l'estrazione ha anche un senso indipendente dal numero. Le rotte di admin
// sono lettura e amministrazione di tutti i giorni; questa e' una bonifica che
// si esegue una volta e non si tocca piu'. Sono due mestieri diversi, e il
// prossimo lavoro di manutenzione avra' dove andare.
//
// L'accesso e' lo stesso della migrate: chiave di bootstrap OPPURE sessione
// superuser. `allowAdminSuper` legge la sessione da se' e non dipende dal
// middleware di `admin.ts`, quindi qui funziona identico.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono, type Context } from "hono";
import { z } from "zod";

import { allowAdminSuper, type AdminVariables } from "@/lib/server/admin-auth";
import { prenotaElenco } from "@/lib/server/storage-guard";
import { runOffloadSweep } from "@/lib/server/offload-sweep";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { getStorage, readStorageEnv } from "@/lib/storage";
import { riparaIndirizzi } from "@/lib/server/asset-url-rewrite";
import { contaImmaginiAzzerate } from "@/lib/server/empty-images-report";
import { rimettiImmagini } from "@/lib/server/relink-images";

type Ctx = Context<{ Variables: AdminVariables }>;

const rimetti = async (c: Ctx, scrivi: boolean) => {
  if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
  c.header("Cache-Control", "no-store");
  const projectId = (c.req.query("projectId") ?? "").trim();
  if (!/^[A-Za-z0-9-]{6,64}$/.test(projectId)) {
    return c.json({ error: "projectId non valido" }, 400);
  }
  const storage = getStorage();
  if (!storage.isConfigured() || !storage.list) {
    return c.json({ ok: false, motivo: "storage-assente" });
  }
  // ⚠️ Un elenco su R2 e' una operazione Class A, la classe scarsa (9/8).
  // Fino a stasera non la contava nessuno, e questa rotta ha `no-store`: ogni
  // ricarica del pannello ne spendeva un'altra, invisibile al tetto.
  await prenotaElenco("sistema");
  const chiavi = await storage.list(`assets/${projectId}/`, 200);
  return c.json(
    await rimettiImmagini(projectId, chiavi, (k) => storage.publicUrl(k), scrivi),
  );
};

const riparaUrl = async (c: Ctx, scrivi: boolean) => {
  if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
  c.header("Cache-Control", "no-store");
  const env = readStorageEnv();
  if (!env.endpoint || !env.bucket || !env.publicUrl?.trim()) {
    // Senza l'indirizzo pubblico non si sa CON COSA sostituire: meglio dirlo
    // che riscrivere i progetti con un valore inventato.
    return c.json({ ok: false, motivo: "manca-public-url" });
  }
  return c.json({
    ok: true,
    ...(await riparaIndirizzi(env.endpoint, env.bucket, env.publicUrl, scrivi)),
  });
};

const esegui = async (c: Ctx, scrivi: boolean) => {
  if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
  // Mai in cache: il conteggio deve dire com'e' ADESSO, non com'era.
  c.header("Cache-Control", "no-store");
  try {
    const limiteGrezzo = c.req.query("limite");
    // 157: il limite è un intero positivo — una stringa strasta diventa NaN e
    // il sweep partirebbe a metà (niente effetti a metà, lettera §2.5).
    if (limiteGrezzo !== undefined && !/^\d{1,6}$/.test(limiteGrezzo)) {
      return c.json({ ok: false, error: "limite-non-valido" }, 400);
    }
    const limite = limiteGrezzo === undefined ? undefined : Number(limiteGrezzo);
    return c.json({
      ok: true,
      ...(await runOffloadSweep({ scrivi, limite })),
    });
  } catch (e) {
    return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// IL TETTO DELLO STORAGE: GUARDARE E COMANDARE (8/8 sera)
//
// ⚠️ Esistono perche' il tetto era stato spinto in produzione SENZA un modo di
// aprirlo: l'unica via era una riga di SQL a mano sul database.
//
// ⚠️ Stanno qui e non in `admin.ts` perche' li' avrebbero sfondato il budget
// che tiene quel file sotto le 1.040 righe. Il tetto non si alza: si paga il
// posto — e la manutenzione e' comunque la loro casa naturale, accanto alla
// bonifica delle immagini e al recupero.
// ─────────────────────────────────────────────────────────────────────────────

const statoStorage = async (c: Ctx) => {
  if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
  const { statoTetto } = await import("@/lib/server/storage-tetto-comando");
  c.header("Cache-Control", "no-store");
  return c.json(await statoTetto());
};

/**
 * ⚠️ IN POST, e non e' una formalita': cambia se il prodotto puo' scrivere su
 * un servizio che si paga. Una rotta cosi' in GET la esegue da sola
 * l'anteprima di un link in una chat.
 */
/**
 * Conta quello che c'e' DAVVERO nel bucket. **Non scrive niente** su R2 ne' sul
 * registro: guarda e riferisce. In POST perche' spende operazioni Class A, e
 * una GET la esegue da sola l'anteprima di un link.
 */
/**
 * I due comandi che fanno scendere i contatori (9/8).
 *
 * ⚠️ Uno solo per chiamata, e ognuno PRETENDE un'affermazione: da quante ore,
 * oppure i numeri letti sul pannello Cloudflare. Un pulsante che «sistema»
 * senza chiedere niente e' un pulsante che si preme senza guardare.
 */
const contatoriStorage = async (c: Ctx) => {
  if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
  // 157: stesso schema-zod-safeParse delle sorelle — stesse risposte.
  const corpoSchema = z.object({
    azione: z.string().optional(),
    ore: z.number().optional(),
    classA: z.number().optional(),
    classB: z.number().optional(),
  });
  const letto = corpoSchema.safeParse(await c.req.json().catch(() => null));
  if (!letto.success) {
    return c.json({ ok: false, errore: "Azione non riconosciuta." }, 400);
  }
  const corpo = letto.data;
  const modulo = await import("@/lib/server/storage-tetto-comando");

  if (corpo.azione === "libera") {
    if (typeof corpo.ore !== "number") {
      return c.json({ ok: false, errore: "Serve dire da quante ore." }, 400);
    }
    return c.json(await modulo.liberaMaiPartite(corpo.ore));
  }
  if (corpo?.azione === "ridichiara") {
    if (typeof corpo.classA !== "number" || typeof corpo.classB !== "number") {
      return c.json(
        { ok: false, errore: "Servono i due numeri letti sul pannello Cloudflare." },
        400,
      );
    }
    return c.json(await modulo.ridichiaraOperazioni({ classA: corpo.classA, classB: corpo.classB }));
  }
  return c.json({ ok: false, errore: "Azione non riconosciuta." }, 400);
};

const scansionaStorage = async (c: Ctx) => {
  if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
  const { scansionaR2 } = await import("@/lib/server/storage-riconciliazione");
  c.header("Cache-Control", "no-store");
  return c.json(await scansionaR2());
};

const comandaStorage = async (c: Ctx) => {
  if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);

  // 157: lo schema arriva qui (zod, non zValidator) per NON cambiare le
  // risposte che il pannello già legge: stessi 400, stesse frasi.
  const corpoSchema = z.object({
    apri: z.boolean(),
    byteGiaOccupati: z.number().optional(),
  });
  const letto = corpoSchema.safeParse(await c.req.json().catch(() => null));
  if (!letto.success) {
    return c.json({ ok: false, errore: "Serve dire se aprire o chiudere." }, 400);
  }
  const corpo = letto.data;

  const modulo = await import("@/lib/server/storage-tetto-comando");
  if (!corpo.apri) return c.json(await modulo.chiudiLeScritture());

  // ⚠️ Aprire PRETENDE il numero: aprire a zero su un bucket pieno costruisce
  // il tetto su un totale falso, e quel tetto direbbe «hai ancora otto giga»
  // quando magari ne restano due.
  if (typeof corpo.byteGiaOccupati !== "number") {
    return c.json(
      {
        ok: false,
        errore:
          "Per aprire serve dichiarare quanti byte ci sono gia' su R2: " +
          "aprire a zero su un bucket pieno costruisce il tetto su un totale falso.",
      },
      400,
    );
  }
  return c.json(await modulo.apriLeScritture(corpo.byteGiaOccupati));
};

const app = new Hono<{ Variables: AdminVariables }>()
  // ── LA PROVA A VUOTO E' UNA GET, LA SCRITTURA E' UNA POST (27/7) ──
  // La prima versione faceva scrivere anche la GET, con `?scrivi=1`. Sbagliato,
  // e me ne sono accorto usandola: il browser ha SERVITO DALLA CACHE il corpo
  // della richiesta precedente, e la risposta diceva `scritto:false` mentre la
  // scrittura era appena avvenuta davvero. Ho creduto che non fosse partita.
  //
  // Una GET deve poter essere ripetuta, messa in cache e precaricata senza che
  // succeda niente. Questa cambiava i dati. Che sia idempotente non basta:
  // significa solo che il danno era limitato, non che fosse giusta.
  // ── RECUPERO DELLE IMMAGINI DI UN PROGETTO (28/7) ─────────────────────────
  // Quando un salvataggio perdeva il riferimento a un'immagine (il difetto
  // corretto oggi), il FILE restava nel bucket: e' il progetto che non sapeva
  // piu' dove fosse. Le immagini di un progetto stanno tutte sotto
  // `assets/<idProgetto>/`, perche' e' cosi' che le ha scritte la bonifica.
  //
  // Senza questa rotta l'unico modo di ritrovarle era aprire la console di
  // Cloudflare e cercare a mano fra le cartelle — che non si puo' chiedere a
  // chi ha appena perso una foto. Qui si elencano, e si riprendono con un clic.
  // ── RIPARA I LINK DELLE IMMAGINI GIA' SPOSTATE (28/7) ─────────────────────
  // Impostare STORAGE_PUBLIC_URL non basta: i progetti gia' scritti puntano
  // all'endpoint API, che al browser risponde 401. Qui si sostituisce il
  // prefisso. GET conta e non tocca niente; POST riscrive.
  // ── LE IMMAGINI AZZERATE (28/7) ───────────────────────────────────────────
  // Quelle che la riparazione dei link NON puo' toccare: nel progetto non e'
  // rimasto niente da riscrivere. Solo LETTURA e nessun pulsante che scrive:
  // rimettere l'immagine giusta nel livello giusto e' una scelta di chi guarda.
  // ── COSA C'E' DAVVERO IN UN PROGETTO (28/7) ───────────────────────────────
  // Il conteggio delle immagini azzerate ha detto ZERO su un progetto in cui
  // manca una foto: vuol dire che cerca una scritta che Fabric non usa. Invece
  // di tirare a indovinare una terza volta, questa rotta apre UN progetto e
  // dice, per ogni oggetto, che tipo e' e che forma ha il suo indirizzo.
  // Esce pochissimo: nessun disegno, nessuna immagine — solo etichette.
  // ── RIMETTE LE IMMAGINI DA SOLO (28/7) ────────────────────────────────────
  // Solo quando l'abbinamento e' OBBLIGATO: tanti livelli vuoti quanti file
  // liberi nel bucket. Se ci fosse da scegliere si rifiuta e lo dice: un
  // ripristino sbagliato sembra un lavoro finito, ed e' peggio di un buco.
  .get("/relink-images", (c) => rimetti(c, false))
  .post("/relink-images", (c) => rimetti(c, true))
  .get("/project-objects", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    c.header("Cache-Control", "no-store");
    const projectId = (c.req.query("projectId") ?? "").trim();
    if (!/^[A-Za-z0-9-]{6,64}$/.test(projectId)) {
      return c.json({ error: "projectId non valido" }, 400);
    }
    try {
      const righe = rowsOf(
        await db.execute(
          sql`SELECT "json" FROM "project" WHERE "id" = ${projectId} LIMIT 1`,
        ),
      ) as { json?: string }[];
      const testo = righe[0]?.json ?? "";
      if (!testo) return c.json({ ok: true, oggetti: [] });

      // Si guarda il TESTO: le pagine annidate sono JSON dentro JSON, e
      // aprirle a mano servirebbe solo a sbagliare. Qui interessa la FORMA
      // degli indirizzi, non la struttura.
      const forme: Record<string, number> = {};
      const conta = (etichetta: string, espressione: RegExp) => {
        const trovate = testo.match(espressione);
        if (trovate?.length) forme[etichetta] = trovate.length;
      };
      conta("oggetti immagine", /\?"type\?"\s*:\s*\?"image\?"/g);
      conta("src vuoto", /\?"src\?"\s*:\s*\?"\?"/g);
      conta("src assente (immagine senza src)", /\?"type\?"\s*:\s*\?"image\?"(?![^}]*src)/g);
      conta("src data:", /\?"src\?"\s*:\s*\?"data:/g);
      conta("src r2.dev", /r2\.dev/g);
      conta("src cloudflarestorage", /r2\.cloudflarestorage\.com/g);
      conta("src http", /\?"src\?"\s*:\s*\?"https?:/g);
      return c.json({ ok: true, pesoJson: testo.length, forme });
    } catch {
      return c.json({ ok: false, motivo: "lettura-fallita" });
    }
  })
  .get("/empty-images", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    c.header("Cache-Control", "no-store");
    return c.json({ ok: true, ...(await contaImmaginiAzzerate()) });
  })
  .get("/fix-asset-urls", (c) => riparaUrl(c, false))
  .post("/fix-asset-urls", (c) => riparaUrl(c, true))
  .get("/project-assets", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    c.header("Cache-Control", "no-store");
    const projectId = (c.req.query("projectId") ?? "").trim();
    // Solo la forma di un identificativo: questo valore finisce in un prefisso
    // di ricerca, e un percorso arbitrario permetterebbe di curiosare nel
    // bucket di chiunque.
    if (!/^[A-Za-z0-9-]{6,64}$/.test(projectId)) {
      return c.json({ error: "projectId non valido" }, 400);
    }
    const storage = getStorage();
    if (!storage.isConfigured() || !storage.list) {
      // DUE SITUAZIONI DIVERSE, e confonderle manda a cercare nel posto
      // sbagliato: se mancano endpoint/bucket/chiavi le immagini non sono MAI
      // state spostate; se manca soltanto l'indirizzo pubblico i file sono nel
      // bucket eccome — è solo che nessuno può leggerli, browser compreso.
      const env = readStorageEnv();
      const soloIndirizzo = Boolean(
        env.endpoint && env.bucket && env.accessKeyId && env.secretAccessKey,
      );
      return c.json({
        ok: false,
        motivo: soloIndirizzo ? "manca-public-url" : "storage-non-configurato",
        file: [],
      });
    }
    // ⚠️ Anche questo e' Class A, e fino a stasera non lo contava nessuno.
    await prenotaElenco("sistema");
    const chiavi = await storage.list(`assets/${projectId}/`, 200);
    return c.json({
      ok: true,
      file: chiavi.map((key) => ({ key, url: storage.publicUrl(key) })),
    });
  })
  .get("/offload-sweep", (c) => esegui(c, false))
  .post("/offload-sweep", (c) => esegui(c, true))
  .get("/storage-tetto", statoStorage)
  .post("/storage-tetto", comandaStorage)
  .post("/storage-scansione", scansionaStorage)
  .post("/storage-contatori", contatoriStorage);

export default app;
