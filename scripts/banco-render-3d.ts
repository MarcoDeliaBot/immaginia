// ─────────────────────────────────────────────────────────────────────────────
// IL BANCO DI PROVA DEL PRESET «RENDER 3D» (voce 110) — lo strumento.
//
//   npx tsx scripts/banco-render-3d.ts                    pilota: italiano, 1 seme, base + proposta
//   npx tsx scripts/banco-render-3d.ts --semi 3           la corsa italiana vera (60 immagini)
//   npx tsx scripts/banco-render-3d.ts --lingue it,en     aggiunge la diagnosi inglese (voce 107)
//   npx tsx scripts/banco-render-3d.ts --secco            nessuna rete: prova lo strumento
//
// ⚠️ Non esiste nessun `--strada`: la strada è **una sola**, lo Space, e non si
// sceglie. Vedi qui sotto.
//   npx tsx scripts/banco-render-3d.ts --consenti-parziale
//   npx tsx scripts/banco-render-3d.ts --consolida banco/corse/<corsa>
//   npx tsx scripts/banco-render-3d.ts --confronta banco/corse/<prima> banco/corse/<dopo>
//   npx tsx scripts/banco-render-3d.ts --varianti banco/corse/<corsa>
//
// (Nessuna voce in `package.json`: il banco non è un cancello e non entra nei
// comandi del progetto. Si lancia a mano, quando si tocca il preset.)
//
// ── UNA CORSA, UNA STRADA — E OGGI È SOLTANTO LO SPACE ──────────────────────
// ⚠️ **Niente ripiego per singola immagine.** Una prima stesura provava il
// fornitore ufficiale e, se cadeva, passava allo Space per QUELLA immagine: una
// corsa poteva finire con dieci immagini fatte da un motore e dieci dall'altro,
// e il confronto avrebbe attribuito al preset una differenza che era del motore.
//
// ⚠️ **E la strada del fornitore a consumo adesso non c'è affatto.** Dal 17/8
// (voce 106) la produzione genera sullo **Space ufficiale** — `generaConSpace`
// in `src/lib/server/flux-space.ts`, host `black-forest-labs-flux-1-schnell.hf.space`
// — e la misura la scrive nella lingua di QUEL contratto: `SPACE.misuraIn(size)`
// dà `{ width, height }`, che partono come parametri **posizionali** di
// `/gradio_api/call/infer` (prompt, seed, randomize_seed, width, height, steps).
// La rotta pretende poi che l'immagine tornata abbia esattamente quella
// proporzione e quella taglia: una risposta diversa viene **rifiutata**, non
// ritagliata né stirata, e non ne parte una seconda. Di qui partirebbero invece
// `width`/`height` generici, senza quella verifica: misurarli vorrebbe dire
// misurare un prodotto che non è quello in produzione. Tornerà quando il banco
// importerà i contratti veri da `@/lib/fornitori-immagine`, e sarà
// un'integrazione semantica, non una copia.
//
// ── CHE COSA CONDIVIDE CON LA PRODUZIONE, E CHE COSA NO ─────────────────────
// Condivide il **contratto canonico** dei fornitori (`lib/fornitori-immagine.ts`,
// da cui derivano identità, indirizzo e misura) e, per la variante `base`,
// la vera `buildImagePrompt`. **Non è la rotta**: manda un seme, non applica
// quota né limiti, non conserva niente. È una **variante seeded**, e le
// differenze sono dichiarate in `lib/banco-render-3d.ts`.
//
// ⚠️ **Non giudica le immagini.** Sei criteri su sette li decide una persona.
// ─────────────────────────────────────────────────────────────────────────────

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { config } from "dotenv";
import sharp from "sharp";

import {
  BANCO_VERSIONE,
  CRITERI_RENDER_3D,
  DIFFERENZE_CON_LA_PRODUZIONE,
  NATURA_BANCO,
  SCENE_RENDER_3D,
  SEMI_BANCO,
  assiCorsa,
  improntaAssi,
  nomeCartella,
  validaAssi,
  type AssiCorsa,
  type LinguaBanco,
  type ProvenienzaCorsa,
} from "../src/lib/banco-render-3d";
import {
  celleAttese,
  celleDaCompilare,
  chiaveCella,
  chiaveInRiga,
  confrontaCorse,
  confrontoVarianti,
  destinazioneCorsa,
  esitoDaManifesto,
  immaginiAttese,
  serializzaVerdetto,
  verdettoCanonico,
  type CellaVerdetto,
  type RigaCorsa,
} from "../src/lib/banco-render-3d-esito";
import {
  indirizzoDaRegistrare,
  indirizzoFileSpazio,
  opzioniScarico,
  shaDaPayload,
  urlInfoModello,
  urlInfoSpazio,
} from "../src/lib/banco-render-3d-rete";
import { costruisciPromptBanco, type VarianteId } from "../src/lib/banco-render-3d-proposta";
import {
  confrontaMisure,
  confrontaProporzioni,
  rapportoArrotondato,
  spiegaProporzioneSbagliata,
  spiegaTagliaSbagliata,
} from "../src/lib/proporzioni-immagine";
import { consolidaVerdetto, percorsiCorsa, scriviAtomico } from "../src/lib/banco-render-3d-archivio";
import {
  PASSI_BANCO,
  REPO_HF,
  STRADA_BANCO,
  misuraPerLoSpazio,
  ricettaInRiga,
} from "../src/lib/banco-render-3d-strada";
import { ratioSize } from "../src/lib/image-prompt";
import { misuraImmagine } from "../src/lib/server/misura-immagine";

// ⚠️ Le chiavi si leggono come le legge il resto del progetto
// (`e2e/test-images-providers.ts`): senza queste due righe un `HF_TOKEN`
// scritto in `.env.local` non arriverebbe qui — `tsx` non è Next e non lo
// carica da sé — e il banco girerebbe in anonimo dicendo di non avere il token.
config({ path: ".env" });
config({ path: ".env.local", override: true });

const token = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;

// ── argomenti ────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const flag = (nome: string) => argv.includes(nome);
const valore = (nome: string): string | undefined => {
  const i = argv.indexOf(nome);
  return i >= 0 ? argv[i + 1] : undefined;
};

const SECCO = flag("--secco");
const CONSENTI_PARZIALE = flag("--consenti-parziale");
const SOLO_SCENA = valore("--scena");
// ⚠️ Una sola strada, e non si sceglie da riga di comando: vedi il commento in
// testa al file: una strada del fornitore verrebbe comunque rifiutata da
// `validaAssi`, quindi non c'è nessuna opzione da offrire.
const STRADA: ProvenienzaCorsa["strada"] = "spazio";

const lingueScelte = (): LinguaBanco[] => {
  const grezzo = valore("--lingue");
  if (!grezzo) return ["it"];
  return grezzo
    .split(",")
    .map((l) => l.trim())
    .filter((l): l is LinguaBanco => l === "it" || l === "en");
};

const semiScelti = (): number[] => {
  const quanti = Number(valore("--semi") ?? "1");
  const n = Number.isInteger(quanti) && quanti > 0 ? Math.min(quanti, SEMI_BANCO.length) : 1;
  return [...SEMI_BANCO].slice(0, n);
};

interface RigaManifesto extends RigaCorsa {
  readonly categoria: string;
  readonly testoUtente: string;
  readonly promptFinale: string;
  readonly ratio: string;
  readonly chieste: { width: number; height: number };
  readonly rapportoChiesto: number;
  readonly rapportoRicevuto: number | null;
  readonly scarto: number | null;
  /** La frase canonica del rifiuto, quella della rotta: non se ne inventa una. */
  readonly motivoMisura: string | null;
  readonly semeRestituito: number | null;
  readonly sha256: string | null;
  readonly durataMs: number;
  /** Perché l'indirizzo del file è stato accettato o rifiutato: vedi `-rete.ts`. */
  readonly indirizzo: string | null;
}

interface Manifesto {
  readonly versioneBanco: string;
  readonly improntaAssi: string;
  /** Gli assi **per intero**: il confronto li rilegge da qui, non dai valori di oggi. */
  readonly assi: AssiCorsa;
  readonly natura: typeof NATURA_BANCO;
  readonly differenzeConLaProduzione: typeof DIFFERENZE_CON_LA_PRODUZIONE;
  readonly ricetta: string;
  readonly identita: "token" | "anonimo";
  readonly generatoIl: string;
  readonly secco: boolean;
  readonly completa: boolean;
  readonly baseline: boolean;
  readonly motivi: readonly string[];
  readonly righe: readonly RigaManifesto[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 0. I CONTROLLI PRIMA DI SPENDERE QUALCOSA.
// ─────────────────────────────────────────────────────────────────────────────
const controlloPositivo = async (): Promise<string[]> => {
  const guasti: string[] = [];
  const png = await sharp({
    create: { width: 64, height: 32, channels: 3, background: { r: 10, g: 10, b: 10 } },
  })
    .png()
    .toBuffer();
  const misura = await misuraImmagine(png);
  if (!misura || misura.width !== 64 || misura.height !== 32) {
    guasti.push(`misuraImmagine non legge un PNG vero (${JSON.stringify(misura)})`);
  }
  if ((await misuraImmagine(Buffer.from("questa non e' un'immagine"))) !== null) {
    guasti.push("misuraImmagine accetta come immagine una cosa che non lo è");
  }
  if (!confrontaProporzioni({ width: 1216, height: 688 }, { width: 1216, height: 688 }).ok) {
    guasti.push("confrontaProporzioni boccia un rapporto giusto");
  }
  if (confrontaProporzioni({ width: 1216, height: 688 }, { width: 1024, height: 1024 }).ok) {
    guasti.push("confrontaProporzioni approva un quadrato al posto di un 16:9");
    // ⚠️ Il rapporto resta un controllo utile, ma il criterio del banco sono i
    // pixel: le due righe qui sotto sono quelle che contano.
  }
  // ⚠️ E il controllo che la sola forma non basta: metà esatta, rapporto
  // identico, scarto zero. Se questo passasse, il banco accetterebbe metà dei
  // pixel senza dire niente — la regressione che la voce 106 ha
  // chiuso e che il banco non deve riaprire.
  if (confrontaMisure({ width: 1184, height: 896 }, { width: 592, height: 448 }).stato !== "taglia-diversa") {
    guasti.push("confrontaMisure non riconosce una taglia dimezzata a forma identica");
  }
  if (confrontaMisure({ width: 1184, height: 896 }, { width: 1184, height: 896 }).stato !== "esatta") {
    guasti.push("confrontaMisure boccia una misura esatta");
  }
  // Il controllo positivo della guardia sugli indirizzi: se non sa rifiutare
  // un'origine estranea, il token non è al sicuro e non si parte.
  const estranea = indirizzoFileSpazio({ url: "https://evil.example/rubami" }, STRADA_BANCO.base);
  if (estranea.url !== null || estranea.conToken) {
    guasti.push("la guardia sugli indirizzi accetta un'origine estranea");
  }
  return guasti;
};

const revisioniDelFornitore = async (): Promise<{ modelloSha: string | null; spazioSha: string | null }> => {
  // ⚠️ Le revisioni si chiedono agli indirizzi **info** dei due repository, non
  // a `/runtime` — che esiste per dire stato e macchina. La lettura del campo
  // passa da `shaDaPayload`, che accetta soltanto qualcosa che ha la forma di
  // una revisione: senza quel filtro, un `sha` valorizzato a `"unknown"`
  // renderebbe confrontabili due corse che non lo sono.
  const leggi = async (url: string): Promise<string | null> => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000), redirect: "error" });
      if (!r.ok) return null;
      return shaDaPayload(await r.json());
    } catch {
      return null;
    }
  };
  const [modelloSha, spazioSha] = await Promise.all([
    leggi(urlInfoModello(REPO_HF)),
    leggi(urlInfoSpazio(REPO_HF)),
  ]);
  return { modelloSha, spazioSha };
};

// ─────────────────────────────────────────────────────────────────────────────
// 1. LE DUE STRADE — una per corsa, mai due dentro la stessa.
// ─────────────────────────────────────────────────────────────────────────────
interface Ottenuta {
  dati: Buffer;
  type: string;
  semeRestituito: number | null;
  indirizzo: string | null;
}

const viaSpazio = async (
  prompt: string,
  size: { width: number; height: number },
  seme: number,
): Promise<Ottenuta> => {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  // ⚠️ La misura si scrive nella lingua del fornitore, chiedendola al
  // contratto: se lo Space non sapesse esprimerla, `misuraIn` torna `null` e ci
  // si ferma **prima** di spendere, invece di scoprirlo misurando il file.
  const misura = misuraPerLoSpazio(size);
  if (!misura) throw new Error(`lo Space non sa esprimere la misura ${size.width}×${size.height}`);
  const avvio = await fetch(`${STRADA_BANCO.base}/gradio_api/call/infer`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      data: [prompt, seme, false, misura.width, misura.height, PASSI_BANCO],
    }),
    signal: AbortSignal.timeout(60_000),
    redirect: "error",
  });
  if (!avvio.ok) throw new Error(`lo Space rifiuta la chiamata (${avvio.status})`);
  const { event_id: evento } = (await avvio.json()) as { event_id?: string };
  if (!evento) throw new Error("lo Space non ha dato un identificativo di evento");

  const flusso = await fetch(`${STRADA_BANCO.base}/gradio_api/call/infer/${encodeURIComponent(evento)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    signal: AbortSignal.timeout(180_000),
    redirect: "error",
  });
  if (!flusso.ok) throw new Error(`attesa del risultato → ${flusso.status}`);
  const testo = await flusso.text();
  if (/event:\s*error/.test(testo)) {
    // ⚠️ Si riporta quello che ha DETTO, non quello che si suppone. Misurato il
    // 13/8: dopo la prima immagine lo Space risponde `event: error` con
    // `data: null`, senza motivo, mentre l'API di Hugging Face lo dà `RUNNING`.
    const detto = (testo.match(/event:\s*error[\s\S]{0,200}/)?.[0] ?? "").replace(/\s+/g, " ").trim();
    throw new Error(
      `lo Space ha risposto «${detto}» — se non dice altro è di norma la quota gratuita di GPU finita (senza HF_TOKEN è quella dell'indirizzo di rete), non un difetto del preset`,
    );
  }

  const righe = testo
    .split("\n")
    .filter((r) => r.startsWith("data:"))
    .map((r) => r.slice(5).trim());
  for (let i = righe.length - 1; i >= 0; i -= 1) {
    let letto: unknown;
    try {
      letto = JSON.parse(righe[i]);
    } catch {
      continue; // riga non-JSON
    }
    if (!Array.isArray(letto)) continue;
    const semeTornato = typeof letto[1] === "number" ? (letto[1] as number) : null;

    // ⚠️ QUI STAVA IL DIFETTO P0: l'indirizzo arriva dalla risposta, cioè da
    // fuori. Passa dalla guardia, che accetta soltanto l'origine esatta della
    // ricetta — e il token si manda solo se la guardia lo permette.
    const scelta = indirizzoFileSpazio(letto[0] as { url?: unknown; path?: unknown } | null, STRADA_BANCO.base);
    if (!scelta.url) throw new Error(`indirizzo rifiutato: ${scelta.motivo}`);

    const img = await fetch(scelta.url, {
      ...opzioniScarico(scelta.conToken, token),
      signal: AbortSignal.timeout(120_000),
    });
    if (!img.ok) throw new Error(`scaricamento del file → ${img.status}`);
    return {
      dati: Buffer.from(await img.arrayBuffer()),
      type: img.headers.get("content-type") || "image/webp",
      semeRestituito: semeTornato,
      // ⚠️ Non `scelta.url`: quello serve al `fetch` e muore lì. Nel manifesto
      // — che si committa e si manda in giro — va soltanto origine + percorso,
      // perché un indirizzo può portarsi dietro una firma nella query.
      indirizzo: indirizzoDaRegistrare(scelta.url),
    };
  }
  throw new Error("nel flusso non c'era nessun file");
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. LA CORSA.
// ─────────────────────────────────────────────────────────────────────────────
const estensione = (type: string) =>
  type.includes("webp") ? "webp" : type.includes("jpeg") ? "jpg" : "png";

const scampa = (testo: string) =>
  testo.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const genera = async () => {
  const provenienzaBase: ProvenienzaCorsa = {
    strada: STRADA,
    provider: STRADA_BANCO.provider,
    modelloSha: null,
    spazioSha: null,
  };

  console.log(`\n── banco Render 3D · banco ${BANCO_VERSIONE} ──`);
  console.log(`natura: ${NATURA_BANCO} (NON è la rotta di produzione: vedi il manifesto)`);
  console.log(`strada: ${provenienzaBase.strada} (${provenienzaBase.provider}) — una sola, senza ripieghi`);

  const problemi = validaAssi(
    assiCorsa({ lingue: lingueScelte(), semi: semiScelti(), provenienza: provenienzaBase }),
  );
  if (problemi.length) {
    console.log("\n⛔ Il banco non è in condizione di misurare:");
    for (const riga of problemi) console.log(`   · ${riga}`);
    process.exit(1);
  }
  const guasti = await controlloPositivo();
  if (guasti.length) {
    console.log("\n⛔ Gli strumenti di misura non passano il controllo positivo:");
    for (const riga of guasti) console.log(`   · ${riga}`);
    process.exit(1);
  }
  console.log("strumenti verificati: sanno misurare, e sanno dire di no.");

  // Le revisioni entrano negli ASSI: si leggono prima di costruirli.
  const revisioni = SECCO ? { modelloSha: null, spazioSha: null } : await revisioniDelFornitore();
  const assi: AssiCorsa = assiCorsa({
    lingue: lingueScelte(),
    semi: semiScelti(),
    scene: SOLO_SCENA ? SCENE_RENDER_3D.filter((s) => s.id === SOLO_SCENA) : undefined,
    provenienza: { ...provenienzaBase, ...revisioni },
  });
  const attese = immaginiAttese(assi);

  // ⚠️ Cartella al millisecondo e creazione **esclusiva**: `mkdirSync` senza
  // `recursive` solleva se esiste già. Due corse nello stesso minuto — cioè la
  // cosa più normale mentre si prova — prima finivano nella stessa cartella, e
  // la seconda cancellava il verdetto della prima.
  const radice = destinazioneCorsa({ secco: SECCO, completa: false });
  mkdirSync(radice, { recursive: true });
  const provvisoria = join(radice, nomeCartella(new Date().toISOString()));
  try {
    mkdirSync(provvisoria);
  } catch (errore) {
    console.log(`⛔ la cartella ${provvisoria} esiste già: mi fermo invece di sovrascriverla (${(errore as Error).message})`);
    process.exit(1);
  }

  console.log(`assi:    ${improntaAssi(assi)}`);
  console.log(
    `misura:  ${assi.scene.length} scene × ${assi.lingue.join("+")} × ${assi.varianti.length} varianti × ${assi.semi.length} semi = ${attese.length} immagini`,
  );
  console.log(`cartella: ${provvisoria}${SECCO ? "  ⚠️ CORSA A SECCO" : ""}\n`);

  const righe: RigaManifesto[] = [];
  let fatte = 0;
  for (const [indice, chiave] of attese.entries()) {
    const scena = assi.scene.find((s) => s.id === chiave.scena)!;
    const testoUtente = scena.testo[chiave.lingua];
    const prompt = costruisciPromptBanco(testoUtente, chiave.variante as VarianteId);
    const size = ratioSize(scena.ratio);
    const chieste = { width: size.width, height: size.height };
    const numero = String(indice + 1).padStart(3, "0");
    console.log(`  ${numero}/${attese.length}  ${chiaveInRiga(chiave)}  [${scena.ratio} ${size.width}×${size.height}]`);

    let riga: RigaManifesto = {
      ...chiave,
      categoria: scena.categoria,
      testoUtente,
      promptFinale: prompt,
      ratio: scena.ratio,
      chieste,
      rapportoChiesto: rapportoArrotondato(chieste),
      rapportoRicevuto: null,
      ricevute: null,
      misura: null,
      scarto: null,
      motivoMisura: null,
      semeRestituito: null,
      semeConfermato: null,
      sha256: null,
      file: null,
      durataMs: 0,
      indirizzo: null,
      errore: null,
    };

    if (!SECCO) {
      const t0 = Date.now();
      try {
        // ⚠️ Una strada sola: se cade, quell'immagine manca. Nessun ripiego.
        const avuta = await viaSpazio(prompt, chieste, chiave.seme);
        const nome = `${numero}-${chiave.scena}-${chiave.lingua}-${chiave.variante}-${chiave.seme}.${estensione(avuta.type)}`;
        writeFileSync(join(provvisoria, nome), avuta.dati);
        const vera = await misuraImmagine(avuta.dati);
        // ⚠️ `confrontaMisure` e non `confrontaProporzioni`: sono i pixel
        // chiesti, sì o no. La forma da sola accetterebbe 592×448 al posto di
        // 1184×896. La frase del rifiuto è quella della rotta, non una nostra.
        const esitoMisura = vera ? confrontaMisure(chieste, vera) : null;
        const esitoProporzione = vera ? confrontaProporzioni(chieste, vera) : null;
        riga = {
          ...riga,
          durataMs: Date.now() - t0,
          semeRestituito: avuta.semeRestituito,
          semeConfermato: avuta.semeRestituito === null ? null : avuta.semeRestituito === chiave.seme,
          sha256: createHash("sha256").update(avuta.dati).digest("hex"),
          file: nome,
          indirizzo: avuta.indirizzo,
          ricevute: vera ? { width: vera.width, height: vera.height } : null,
          rapportoRicevuto: vera ? rapportoArrotondato(vera) : null,
          misura: esitoMisura ? esitoMisura.stato : null,
          scarto: esitoProporzione ? Math.round(esitoProporzione.scarto * 10_000) / 10_000 : null,
          motivoMisura:
            esitoMisura && vera && esitoMisura.stato !== "esatta"
              ? esitoMisura.stato === "forma-diversa"
                ? spiegaProporzioneSbagliata({ ...chieste, label: scena.ratio }, vera)
                : spiegaTagliaSbagliata({ ...chieste, label: scena.ratio }, vera)
              : null,
          errore: vera ? null : "il file ricevuto non è misurabile",
        };
        fatte += 1;
        console.log(
          `        → ${riga.ricevute ? `${riga.ricevute.width}×${riga.ricevute.height}` : "non misurabile"} ${riga.misura && riga.misura !== "esatta" ? `⚠️ ${riga.misura.toUpperCase()}` : ""} (${(riga.durataMs / 1000).toFixed(1)}s${riga.semeConfermato === true ? ", seme confermato" : riga.semeConfermato === null ? ", seme non confermato" : ", ⚠️ SEME DIVERSO"})`,
        );
      } catch (errore) {
        riga = { ...riga, durataMs: Date.now() - t0, errore: (errore as Error).message.slice(0, 300) };
        console.log(`        ⛔ ${riga.errore}`);
      }
    }
    righe.push(riga);
  }

  // ⚠️ Lo stesso conto che farà chi rilegge, fatto **adesso**: completezza e
  // baseline escono dai dati che stanno per essere scritti nel manifesto —
  // revisioni comprese — e decidono che cosa si stampa e dove finisce la
  // cartella. Prima si calcolava dalle sole righe, e una corsa senza revisioni
  // veniva scritta `baseline: true` e spostata fra le corse buone.
  const esito = esitoDaManifesto({
    righe,
    assi,
    secco: SECCO,
    consentiParziale: CONSENTI_PARZIALE,
  });

  const celle: CellaVerdetto[] = celleAttese(assi).map((cella) => {
    if (cella.giudice !== "macchina") return cella;
    const riga = righe.find((r) => chiaveInRiga(r) === chiaveInRiga(cella));
    return {
      ...cella,
      verdetto: riga?.misura === "esatta" ? "si" : riga?.misura ? "no" : "",
      // La nota dice **quale** dei due modi di sbagliare, e le misure vere: è
      // la differenza fra «il fornitore ha ignorato la richiesta» e «l'ha capita
      // e ha consegnato un'altra misura».
      note: riga?.ricevute
        ? `${riga.misura ?? "?"} ${riga.ricevute.width}x${riga.ricevute.height}`
        : "",
    };
  });

  const manifesto: Manifesto = {
    versioneBanco: BANCO_VERSIONE,
    improntaAssi: improntaAssi(assi),
    assi,
    natura: NATURA_BANCO,
    differenzeConLaProduzione: DIFFERENZE_CON_LA_PRODUZIONE,
    ricetta: ricettaInRiga(),
    identita: token ? "token" : "anonimo",
    generatoIl: new Date().toISOString(),
    secco: SECCO,
    completa: esito.completa,
    baseline: esito.baseline,
    motivi: esito.motivi,
    righe,
  };

  writeFileSync(join(provvisoria, "manifesto.json"), `${JSON.stringify(manifesto, null, 2)}\n`);
  writeFileSync(join(provvisoria, "verdetto.csv"), serializzaVerdetto(celle));
  // ⚠️ Il JSON canonico esce **vuoto di giudizi umani**, ed è giusto: a questo
  // punto nessuno ha ancora guardato niente. Diventa la forma canonica solo
  // dopo `--consolida`, che lo riscrive dal CSV compilato — e il confronto non
  // legge mai questo, legge quello.
  scriviAtomico(
    percorsiCorsa(provvisoria).json,
    `${JSON.stringify(
      verdettoCanonico(
        { versioneBanco: BANCO_VERSIONE, improntaAssi: manifesto.improntaAssi, completa: esito.completa },
        celle,
      ),
      null,
      2,
    )}\n`,
  );
  writeFileSync(join(provvisoria, "revisione.html"), paginaRevisione(manifesto, celle));

  let cartella = provvisoria;
  const destinazione = destinazioneCorsa({ secco: SECCO, completa: esito.completa });
  if (destinazione !== radice) {
    mkdirSync(destinazione, { recursive: true });
    cartella = join(destinazione, nomeCartella(manifesto.generatoIl));
    renameSync(provvisoria, cartella);
  }

  console.log(`\n── riepilogo ──`);
  console.log(`  immagini:   ${fatte}/${attese.length}`);
  console.log(`  completa:   ${esito.completa ? "sì" : "NO"}`);
  console.log(`  baseline:   ${esito.baseline ? "sì" : "NO"}`);
  console.log(`  cartella:   ${cartella}`);
  console.log(
    `  da guardare: ${celleDaCompilare(celle).length} decisioni umane (${CRITERI_RENDER_3D.filter((c) => c.giudice === "persona").length} criteri × ${attese.length} immagini)`,
  );
  if (esito.motivi.length) {
    console.log(`\n  motivi (${esito.motivi.length}):`);
    for (const motivo of esito.motivi.slice(0, 12)) console.log(`   · ${motivo}`);
    if (esito.motivi.length > 12) console.log(`   … e altri ${esito.motivi.length - 12}`);
  }
  if (!esito.completa && !SECCO && !token) {
    console.log("\n  ⚠️ Non c'è nessun HF_TOKEN: senza, la quota gratuita di GPU è dell'INDIRIZZO");
    console.log("     DI RETE e si esaurisce dopo pochissime immagini. Il token è gratuito:");
    console.log("     https://huggingface.co/settings/tokens → «Create new token», tipo «Read».");
  }
  console.log(`\n⚠️ La qualità del preset NON è dichiarata da questa corsa: la dichiara la revisione`);
  console.log(`   umana sul verdetto. Finché non è compilato, la voce 110 resta aperta.\n`);

  process.exit(esito.codice);
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. LA SCHEDA PER LA REVISIONE UMANA.
// ─────────────────────────────────────────────────────────────────────────────
const paginaRevisione = (m: Manifesto, celle: readonly CellaVerdetto[]): string => {
  const umani = CRITERI_RENDER_3D.filter((c) => c.giudice === "persona");
  const blocchi = m.righe
    .map((r) => {
      const scena = SCENE_RENDER_3D.find((s) => s.id === r.scena);
      const immagine = r.file
        ? `<img src="${scampa(r.file)}" alt="${scampa(r.testoUtente)}">`
        : `<div class="manca">nessuna immagine — ${scampa(r.errore ?? "corsa a secco")}</div>`;
      const ancore = (scena?.ancore ?? [])
        .map((a) => `<li><label><input type="checkbox"> ${scampa(a)}</label></li>`)
        .join("");
      const criteri = umani
        .map((c) => {
          const nome = scampa(chiaveCella({ ...r, criterio: c.id }));
          return `<tr><td class="crit"><b>${scampa(c.titolo)}</b><br><span class="dom">${scampa(c.domanda)}</span><br><span class="come">${scampa(c.comeSiGuarda)}</span></td>
            <td class="voto"><label><input type="radio" name="${nome}"> sì</label>
              <label><input type="radio" name="${nome}"> no</label></td></tr>`;
        })
        .join("");
      const macchina = celle.find((c) => c.giudice === "macchina" && chiaveInRiga(c) === chiaveInRiga(r));
      return `<section>
        <h2>${scampa(r.scena)} <span class="cat">${scampa(r.categoria)}</span>
          <span class="cat">${scampa(r.lingua)}</span>
          <span class="cat">${scampa(r.variante)}</span>
          <span class="cat">seme ${r.seme}</span></h2>
        <div class="griglia">
          <div class="foto">${immagine}</div>
          <div class="dati">
            <p class="testo">«${scampa(r.testoUtente)}»</p>
            <p class="insidia"><b>Che cosa mette alla prova:</b> ${scampa(scena?.insidia ?? "")}</p>
            <p class="tecnico">
              prompt: <code>${scampa(r.promptFinale)}</code><br>
              chieste ${r.chieste.width}×${r.chieste.height} · ricevute ${r.ricevute ? `${r.ricevute.width}×${r.ricevute.height}` : "non misurate"} ·
              misure: <b>${r.misura === "esatta" ? "esatte" : r.misura ? scampa(r.misura.toUpperCase()) : "non misurate"}</b>${r.motivoMisura ? `<br><span class="insidia">${scampa(r.motivoMisura)}</span>` : ""}<br>
              seme ${r.seme} · ${r.semeConfermato === true ? "confermato" : r.semeConfermato === false ? "⚠️ DIVERSO" : "non confermato dal fornitore"} ·
              ${(r.durataMs / 1000).toFixed(1)}s
            </p>
            <p class="ancoretit"><b>Fedeltà — devono esserci tutte:</b></p>
            <ul class="ancore">${ancore}</ul>
            <table>${criteri}</table>
          </div>
        </div>
      </section>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Banco Render 3D — revisione umana (banco ${scampa(m.versioneBanco)})</title>
<style>
  :root { color-scheme: light dark; }
  body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; font-size: 16px; line-height: 1.55; margin: 0 auto; max-width: 1100px; padding: 24px; }
  h1 { font-size: 28px; margin-bottom: 4px; }
  h2 { font-size: 20px; margin: 0 0 10px; }
  .cat { font-size: 13px; font-weight: 500; opacity: .75; border: 1px solid currentColor; border-radius: 999px; padding: 2px 9px; vertical-align: middle; }
  .intro { border: 1px solid rgba(128,128,128,.4); border-radius: 12px; padding: 16px 18px; background: rgba(128,128,128,.08); }
  .intro p { margin: 6px 0; }
  section { border-top: 2px solid rgba(128,128,128,.35); padding-top: 20px; margin-top: 28px; }
  .griglia { display: grid; grid-template-columns: minmax(280px, 42%) 1fr; gap: 20px; align-items: start; }
  @media (max-width: 820px) { .griglia { grid-template-columns: 1fr; } }
  img { width: 100%; height: auto; border-radius: 10px; border: 1px solid rgba(128,128,128,.4); }
  .manca { border: 2px dashed rgba(128,128,128,.5); border-radius: 10px; padding: 40px 12px; text-align: center; font-size: 15px; }
  .testo { font-size: 18px; font-weight: 600; margin: 0 0 8px; }
  .insidia { font-size: 15px; margin: 0 0 10px; }
  .tecnico { font-size: 13.5px; opacity: .85; margin: 0 0 12px; }
  code { font-size: 13px; word-break: break-word; }
  .ancoretit { font-size: 15px; margin: 0 0 4px; }
  ul.ancore { margin: 0 0 14px; padding-left: 18px; font-size: 15px; }
  table { width: 100%; border-collapse: collapse; font-size: 15px; }
  td { border-top: 1px solid rgba(128,128,128,.3); padding: 8px 6px; vertical-align: top; }
  .crit { width: 76%; }
  .dom { font-size: 14.5px; }
  .come { font-size: 13.5px; opacity: .75; }
  .voto label { display: inline-block; margin-right: 12px; font-size: 15px; }
</style></head><body>
<h1>Banco Render 3D — revisione umana</h1>
<div class="intro">
  <p><b>Banco ${scampa(m.versioneBanco)}</b> · assi <code>${scampa(m.improntaAssi.slice(0, 16))}…</code> ·
     ${m.righe.length} immagini · ${m.assi.lingue.join("+")} · ${m.assi.semi.length} semi · generata il ${scampa(m.generatoIl)}</p>
  <p>Ricetta <code>${scampa(m.ricetta)}</code> · strada <b>${scampa(m.assi.provenienza.strada)}</b> (${scampa(m.assi.provenienza.provider)})${m.assi.provenienza.modelloSha ? ` · modello <code>${scampa(m.assi.provenienza.modelloSha.slice(0, 12))}…</code>` : ""}</p>
  <p><b>Natura:</b> ${scampa(m.natura)} — <b>non</b> è la rotta di produzione. Le differenze sono elencate nel manifesto.</p>
  <p><b>Completa:</b> ${m.completa ? "sì" : "NO"} · <b>Baseline confrontabile:</b> ${m.baseline ? "sì" : "NO"}</p>
  <p>⚠️ <b>La macchina qui ha giudicato una cosa sola:</b> se il file ha <b>esattamente i pixel</b> chiesti — e quando non li ha, dice se è la forma a essere diversa o la taglia. Gli altri sei criteri li decidi tu guardando: non esiste, in questo progetto, un giudizio visivo automatico, e un bollino verde prodotto da nessuno sarebbe peggio di nessun bollino.</p>
  <p>Le risposte si riportano in <code>verdetto.csv</code> (una cella per immagine e criterio).</p>
</div>
${blocchi}
</body></html>
`;
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. IL CONFRONTO E LA TABELLA DELLE VARIANTI.
//
// ⚠️ Si rilegge il manifesto **registrato**: assi, impronta, completezza e
// baseline vengono da lì. Prima gli assi si ricostruivano dai valori correnti —
// cioè, se qualcuno cambiava una scena, il confronto si aspettava le celle di
// oggi e giudicava un file di ieri, senza accorgersene.
// ─────────────────────────────────────────────────────────────────────────────
const caricaCorsa = (cartella: string) => {
  const percorso = join(cartella, "manifesto.json");
  if (!existsSync(percorso)) {
    console.log(`⛔ Non trovo ${percorso}`);
    process.exit(1);
  }
  const manifesto = JSON.parse(readFileSync(percorso, "utf8")) as Manifesto;
  if (!manifesto.assi) {
    console.log(`⛔ «${cartella}»: il manifesto non porta gli assi (corsa di una versione vecchia dello strumento)`);
    process.exit(1);
  }
  // ⚠️ Non ci si fida dei due campi scritti nel file: si rifà il conto sugli
  // stessi dati e si pretende che coincida. Un manifesto ritoccato a mano —
  // `baseline: true` scritto a penna — muore qui.
  const ricalcolato = esitoDaManifesto({
    righe: manifesto.righe,
    assi: manifesto.assi,
    secco: manifesto.secco,
  });
  if (ricalcolato.completa !== manifesto.completa || ricalcolato.baseline !== manifesto.baseline) {
    console.log(
      `⛔ «${cartella}»: il manifesto dichiara completa=${manifesto.completa}/baseline=${manifesto.baseline}, ma i suoi stessi dati dicono completa=${ricalcolato.completa}/baseline=${ricalcolato.baseline}`,
    );
    process.exit(1);
  }
  // ⚠️ Non si legge `verdetto.json` così com'è: si **consolida** dal CSV — che
  // è il file che una persona compila — e si legge quello che è appena stato
  // scritto. Un JSON vecchio dimenticato sul disco non può più entrare in un
  // confronto: o è aggiornato adesso, o non si confronta niente.
  const consolidamento = consolidaVerdetto(cartella);
  return { manifesto, consolidamento };
};

// ⚠️ Il passo che trasforma il lavoro di una persona in un dato: legge il CSV
// compilato, lo valida contro gli assi registrati e scrive il JSON canonico in
// modo atomico. Se manca anche una sola cella — umana o della macchina — non
// scrive niente: un
// verdetto a metà in forma canonica è peggio di un verdetto assente.
const consolida = () => {
  const cartella = valore("--consolida");
  if (!cartella) {
    console.log("Uso: --consolida <cartella della corsa>");
    process.exit(1);
  }
  const esito = consolidaVerdetto(cartella);
  console.log(`\n── consolidamento · ${cartella} ──`);
  if (!esito.ok) {
    console.log("⛔ il verdetto NON è stato scritto:");
    for (const errore of esito.errori.slice(0, 12)) console.log(`   · ${errore}`);
    if (esito.errori.length > 12) console.log(`   … e altri ${esito.errori.length - 12}`);
    console.log(`\n   ${percorsiCorsa(cartella).json} resta com'era: vecchio e riconoscibile.\n`);
    process.exit(1);
  }
  console.log(`  celle: ${esito.verdetto!.celle.length}`);
  console.log(`  ${percorsiCorsa(cartella).json} ${esito.aggiornato ? "riscritto" : "era già aggiornato"}`);
  console.log("");
};

/** Il verdetto di una corsa, consolidato adesso: o quello, o ci si ferma. */
const verdettoOFermati = (cartella: string, corsa: ReturnType<typeof caricaCorsa>) => {
  if (!corsa.consolidamento.ok) {
    console.log(`⛔ «${cartella}»: il verdetto non è utilizzabile`);
    for (const errore of corsa.consolidamento.errori.slice(0, 10)) console.log(`   · ${errore}`);
    console.log(`   (compila verdetto.csv e rilancia; --consolida lo mette in forma canonica)`);
    process.exit(1);
  }
  return corsa.consolidamento.verdetto!;
};

const confronta = () => {
  const i = argv.indexOf("--confronta");
  const cartellaA = argv[i + 1];
  const cartellaB = argv[i + 2];
  if (!cartellaA || !cartellaB) {
    console.log("Uso: --confronta <cartella-prima> <cartella-dopo>");
    process.exit(1);
  }
  const a = caricaCorsa(cartellaA);
  const b = caricaCorsa(cartellaB);
  const verdettoA = verdettoOFermati(cartellaA, a);
  const verdettoB = verdettoOFermati(cartellaB, b);

  const esito = confrontaCorse(
    {
      nome: cartellaA,
      versioneBanco: a.manifesto.versioneBanco,
      improntaAssi: a.manifesto.improntaAssi,
      assi: a.manifesto.assi,
      completa: a.manifesto.completa,
      baseline: a.manifesto.baseline,
      verdetto: verdettoA,
    },
    {
      nome: cartellaB,
      versioneBanco: b.manifesto.versioneBanco,
      improntaAssi: b.manifesto.improntaAssi,
      assi: b.manifesto.assi,
      completa: b.manifesto.completa,
      baseline: b.manifesto.baseline,
      verdetto: verdettoB,
    },
  );

  console.log(`\n── confronto ──`);
  console.log(`  prima: ${cartellaA}`);
  console.log(`  dopo:  ${cartellaB}\n`);
  for (const errore of esito.errori) console.log(`  ⛔ ${errore}`);
  if (!esito.errori.length) {
    console.log(`  celle confrontate: ${esito.confrontate}`);
    console.log(`  migliorie:         ${esito.migliorie.length}`);
    console.log(`  REGRESSIONI:       ${esito.regressioni.length}`);
    for (const regressione of esito.regressioni.slice(0, 20)) console.log(`   ⛔ ${regressione}`);
  }
  process.exit(esito.ok ? 0 : 1);
};

const varianti = () => {
  const cartella = valore("--varianti");
  if (!cartella) {
    console.log("Uso: --varianti <cartella>");
    process.exit(1);
  }
  const corsa = caricaCorsa(cartella);
  // ⚠️ Qui prima bastava che il CSV fosse ben formato: con 120 celle vuote la
  // tabella stampava base=0 / proposta=0 come se fosse un risultato. Adesso la
  // regola è la stessa del confronto — o il giudizio è completo, o non si
  // stampa niente.
  const verdetto = verdettoOFermati(cartella, corsa);
  if (!corsa.manifesto.baseline) {
    console.log(
      `⛔ «${cartella}» non è una baseline (completa=${corsa.manifesto.completa}): i numeri base/proposta non direbbero niente`,
    );
    process.exit(1);
  }
  console.log(`\n── base contro proposta · ${cartella} ──`);
  console.log(`  criterio                base   proposta   su`);
  for (const riga of confrontoVarianti(verdetto.celle, corsa.manifesto.assi.criteri)) {
    console.log(
      `  ${riga.criterio.padEnd(22)} ${String(riga.base).padStart(4)}   ${String(riga.proposta).padStart(6)}   ${String(riga.totale).padStart(3)}`,
    );
  }
  console.log(`\n⚠️ Questa tabella non decide niente: la decisione se adottare la proposta la prende`);
  console.log(`   una persona guardando questi numeri e le immagini.\n`);
};


const main = async () => {
  if (flag("--consolida")) return consolida();
  if (flag("--confronta")) return confronta();
  if (flag("--varianti")) return varianti();
  await genera();
};

void main();
