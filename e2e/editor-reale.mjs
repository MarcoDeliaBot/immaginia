import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// UN EDITOR SU UN PROGETTO VERO (FINTO), PER LE PROVE CHE NON PARLANO DI DEMO
//
// ── PERCHÉ ESISTE ──
// Diverse suite aprivano `/demo` per avere un editor senza fare l'accesso: era
// una scorciatoia, non il loro soggetto. `smoke-export` prova che i formati
// producono un file, `test-watermark` la filigrana, `test-fx` gli effetti —
// nessuna di loro ha mai avuto a che fare con la demo.
//
// Dalla voce 105 quella scorciatoia non c'è più: in `/demo` un export **non
// produce niente**, ed è il comportamento voluto. Le due strade sbagliate
// erano indebolire il divieto per far tacere le suite, o cancellare le loro
// verifiche positive; questa è la terza — spostarle dove il loro soggetto vive
// davvero, cioè su un progetto di qualcuno.
//
// ⚠️ COSÌ LE PROVE POSITIVE RESTANO POSITIVE, e diventano anche la rete che
// prende il difetto opposto: se il blocco della demo restasse acceso su un
// progetto vero — quello che `demo-blocco.ts` teme di più — sarebbero queste a
// diventare rosse.
//
// ── ⚠️ LA FINTA È STRETTA, E DEVE RESTARLO ──
// Una `route("**/api/projects/<id>**")` ingoiava anche `POST …/trash`,
// `POST …/duplicate` e `DELETE`: cioè rispondeva «va tutto bene» a effetti che
// nessuno aveva chiesto, e una suite non avrebbe mai potuto accorgersene.
// Qui si risponde SOLO a `GET` e `PATCH` sul percorso esatto; ogni altro
// metodo, e ogni sotto-percorso, finisce in `inattese` e riceve un 500 — così
// una chiamata di troppo si vede invece di sparire.
// ─────────────────────────────────────────────────────────────────────────────

export const PROGETTO_E2E = {
  id: "e2e-reale",
  name: "Progetto di prova",
  json: "",
  width: 1080,
  height: 1080,
  userId: "e2e",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-14T00:00:00.000Z",
  updatedAt: "2026-08-14T00:00:00.000Z",
};

/**
 * Apre l'editor su un progetto finto ma **vero** per l'applicazione.
 *
 * Sostituisce, riga per riga, un `p.goto(BASE_URL + "/demo")`.
 *
 * @param {import("playwright").Page} p
 * @param {{ id?: string, onPatch?: (corpo: any) => void, persisti?: boolean, progetto?: Record<string, unknown> }} [opzioni]
 *   `persisti` fa si' che la finta CONSERVI cio' che riceve, cosi' una
 *   ricarica ritrova il documento salvato invece di quello di partenza.
 * @returns {Promise<{ patch: any[], inattese: string[] }>} il registro delle
 *   chiamate: `inattese` deve restare vuoto, ed è lì per essere controllato.
 */
export const apriEditorReale = async (p, opzioni = {}) => {
  const id = opzioni.id ?? PROGETTO_E2E.id;
  // 374: una prova può DECLARARE il documento (es. carta A4 a 300 DPI:
  // width 2480, height 3508, unitaMisura «cm», dpi 300) senza toccare le
  // altre suite — chi non passa `progetto` riceve il progetto di sempre.
  const progetto = { ...PROGETTO_E2E, ...(opzioni.progetto ?? {}), id };
  const percorsoEsatto = `/api/projects/${id}`;
  const registro = { patch: [], inattese: [] };

  // L'onboarding stende un velo scuro dopo ~900 ms e coprirebbe i comandi che
  // le suite cliccano: si dichiara già visto, come fanno le altre.
  await p.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.onboarding.v1", "1");
    } catch {}
  });

  await p.route(
    (url) => url.pathname === percorsoEsatto || url.pathname.startsWith(`${percorsoEsatto}/`),
    async (route) => {
      const richiesta = route.request();
      const metodo = richiesta.method();
      const percorso = new URL(richiesta.url()).pathname;

      if (percorso === percorsoEsatto && metodo === "GET") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: progetto }),
        });
      }
      if (percorso === percorsoEsatto && metodo === "PATCH") {
        let corpo = {};
        try {
          corpo = JSON.parse(richiesta.postData() || "{}");
        } catch {}
        registro.patch.push(corpo);
        opzioni.onPatch?.(corpo);
        // ── ⚠️ RIAPRIRE DEVE RITROVARE (opzione, spenta di regola) ──────────
        // Di regola la finta serve sempre il progetto di partenza: basta a chi
        // apre l'editor una volta sola, e cambiarlo per tutti sposterebbe il
        // terreno sotto dodici suite. Una prova di PERSISTENZA, pero', deve
        // poter RICARICARE la pagina — e un GET che dopo una PATCH riuscita
        // restituisse ancora il documento vuoto direbbe «lavoro perso» su un
        // prodotto sano. Si copiano i soli campi del progetto, non il corpo
        // intero: la sequenza dell'autosave non e' roba da documento.
        if (opzioni.persisti) {
          for (const campo of ["json", "width", "height", "name"]) {
            if (corpo[campo] !== undefined) progetto[campo] = corpo[campo];
          }
        }
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: { id, updatedAt: "2030-01-01T00:00:00.500Z" } }),
        });
      }

      // Tutto il resto — `POST …/trash`, `POST …/duplicate`, `DELETE` — non è
      // previsto da questa finta: si registra e si rifiuta, invece di
      // rispondere «fatto» a un effetto che nessuno voleva.
      registro.inattese.push(`${metodo} ${percorso}`);
      return route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "metodo-non-atteso-dalla-finta" }),
      });
    },
  );

  // Le altre chiamate non c'entrano con il soggetto di queste suite: si
  // tacciono, così un 404 del kit colori non somiglia a un difetto nostro.
  await p.route("**/api/brand/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );
  await p.route("**/api/quality/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
  );

  await p.goto(`${BASE_URL}/editor/${id}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await p.waitForFunction(() => Boolean(window.__ed), undefined, {
    timeout: 45_000,
  });
  // ── ⚠️ E IL CONTO SI CHIUDE ALLA FINE, NON QUI ────────────────────────────
  // Una chiamata inattesa arriva **durante** la suite, non al suo avvio:
  // controllare adesso sarebbe sempre verde. Questo gancio la fa contare
  // all'uscita del processo, in ogni suite e senza che nessuno se lo ricordi —
  // che e' l'unico modo in cui una rete regge quando i file sono dodici.
  process.on("exit", () => {
    if (registro.inattese.length === 0) return;
    console.log(
      `  FAIL · la finta del progetto ha ricevuto chiamate inattese: ${registro.inattese.join(", ")}`,
    );
    process.exitCode = 1;
  });

  return registro;
};

/**
 * Pretende che la finta non abbia ricevuto niente di inatteso.
 *
 * ⚠️ ESISTE PERCHE' UN 500 NON BASTA. La finta rifiuta i metodi che non
 * conosce, ma l'applicazione puo' benissimo inghiottire quell'errore — un
 * `catch {}` su una chiamata di sfondo e' normale e giusto — e allora un
 * `POST …/duplicate` partito per sbaglio non lascerebbe nessuna traccia
 * visibile. Il registro la lascia; questa funzione la fa contare.
 *
 * Solleva invece di stampare: chi la chiama e' gia' dentro il suo `try`, e una
 * chiamata di troppo al progetto non e' un dettaglio da annotare.
 */
export const pretendiNessunaInattesa = (registro) => {
  if (registro.inattese.length === 0) return;
  throw new Error(
    `la finta del progetto ha ricevuto chiamate inattese: ${registro.inattese.join(", ")}`,
  );
};
