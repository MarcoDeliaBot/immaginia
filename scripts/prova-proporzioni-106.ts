// ─────────────────────────────────────────────────────────────────────────────
// LA PROVA VIVA DELLE PROPORZIONI (voce 106) — cinque preset, UNA strada.
//
// La voce non si chiude con i mock: chiede che 1:1, 16:9, 9:16, 3:4 e 4:3
// NASCANO davvero nel rapporto richiesto, da file veri.
//
// ── CHE COSA È CAMBIATO IL 17/8, E PERCHÉ CONTA ────────────────────────────
// Questo script provava DUE strade — fal-ai e lo Space — e le chiamava con
// codice SUO: costruiva il payload a mano, con parametri che il prodotto non
// usava. Era il difetto peggiore che una prova viva possa avere: misurava
// qualcosa che nessun utente incontrerà mai. Una prova che non descrive il
// codice non prova il codice.
//
// Adesso chiama **`generaConSpace`**, cioè esattamente la funzione che gira in
// produzione dentro `/api/ai/generate-image`, con gli stessi parametri
// costruiti dallo stesso contratto (`SPACE.misuraIn`) e il `fetch` vero. Se
// questo script dice verde, quel che è verde è il prodotto.
//
// ⚠️ CONSUMA QUOTA ZeroGPU (condivisa con tutto l'account) ma non spende soldi:
// lo Space è la strada gratuita. Non sta nei cancelli automatici lo stesso —
// dipende da un servizio di terzi e dalla quota — e si lancia a mano, una volta
// per chiusura di voce, registrandone l'esito nel diario.
//
// ⚠️ NESSUNA RIPROVA. Un preset che fallisce si registra e si va avanti: una
// riprova automatica consumerebbe due volte la quota per un lavoro che magari
// è già stato disegnato.
//
// Uso: HF_TOKEN=… npx tsx scripts/prova-proporzioni-106.ts
//      HF_TOKEN=… npx tsx scripts/prova-proporzioni-106.ts ritratto cartolina
// ─────────────────────────────────────────────────────────────────────────────
import { IMAGE_RATIOS, ratioSize } from "@/lib/image-prompt";
import { SPACE } from "@/lib/fornitori-immagine";
import { confrontaProporzioni } from "@/lib/proporzioni-immagine";
import { generaConSpace, spiegaGuastoSpace } from "@/lib/server/flux-space";

const PROMPT = "una piccola barca rossa su un lago calmo, luce del mattino";

const misura = async (bytes: Buffer) => {
  const { misuraImmagine } = await import("@/lib/server/misura-immagine");
  try {
    return await misuraImmagine(bytes);
  } catch {
    return null;
  }
};

const esegui = async () => {
  const token = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;
  if (!token) {
    // ⚠️ Il token NON si va a cercare da nessuna parte: né da Vercel, né da un
    // `.env` di produzione. Chi lancia questa prova lo passa a mano, e sa che
    // sta consumando la quota di un account vero.
    console.error("PROVA-106: manca HF_TOKEN (passalo a mano, non recuperarlo)");
    process.exit(2);
  }

  const richiesti = process.argv.slice(2).filter(Boolean);
  const daProvare = richiesti.length
    ? IMAGE_RATIOS.filter((p) => richiesti.includes(p.id))
    : [...IMAGE_RATIOS];
  if (!daProvare.length) {
    console.error(`PROVA-106: nessun preset di nome «${richiesti.join(", ")}»`);
    process.exit(2);
  }

  const risultati: string[] = [];
  let falliti = 0;

  for (const preset of daProvare) {
    const size = ratioSize(preset.id);
    const etichetta = `${preset.id} (${size.width}×${size.height})`;

    // La stessa domanda che fa la rotta, prima di toccare la rete.
    const parametri = SPACE.misuraIn(size);
    if (!parametri) {
      falliti++;
      risultati.push(`${etichetta}: MISURA NON ESPRIMIBILE — rosso`);
      continue;
    }

    // ⚠️ LA FUNZIONE DEL PRODOTTO, col `fetch` vero. Nessuna riga di rete
    // scritta qui dentro: se domani il contratto dello Space cambia, questa
    // prova si rompe insieme al prodotto invece di continuare a dire verde.
    const esito = await generaConSpace(
      {
        prompt: PROMPT,
        token,
        width: parametri.width,
        height: parametri.height,
      },
      { fetch },
    ).catch((errore: unknown) => ({
      stato: "non-arrivata" as const,
      motivo: "invio-rifiutato" as const,
      dettaglio: errore instanceof Error ? errore.message.slice(0, 120) : "ignoto",
    }));

    if (esito.stato !== "arrivata") {
      falliti++;
      risultati.push(
        `${etichetta}: NON ARRIVATA — ${spiegaGuastoSpace(esito.motivo, esito.dettaglio)}`,
      );
      continue;
    }

    const misurata = await misura(esito.dati);
    if (!misurata) {
      falliti++;
      risultati.push(`${etichetta}: ${esito.dati.length} byte NON MISURABILI — rosso`);
      continue;
    }

    // ⚠️ Due verdetti, non uno: la FORMA e la TAGLIA. Un'immagine 1024×768 per
    // una richiesta 1184×896 ha il rapporto giusto e un terzo di pixel in meno,
    // ed è il buco che ha riaperto la voce 106 la seconda volta.
    const verdetto = confrontaProporzioni(size, misurata);
    const esatta = misurata.width === size.width && misurata.height === size.height;
    if (!verdetto.ok || !esatta) falliti++;
    risultati.push(
      `${etichetta}: nata ${misurata.width}×${misurata.height} — ` +
        (esatta
          ? "MISURA ESATTA"
          : verdetto.ok
            ? `forma giusta ma TAGLIA SBAGLIATA (scarto ${verdetto.scarto.toFixed(3)})`
            : `RAPPORTO SBAGLIATO (scarto ${verdetto.scarto.toFixed(3)})`),
    );
  }

  console.log("═══ PROVA VIVA 106 — Space ufficiale, la strada del prodotto ═══");
  for (const r of risultati) console.log(`  ${r}`);
  console.log(
    falliti === 0
      ? `═══ ${risultati.length}/${risultati.length} MISURE ESATTE ═══`
      : `═══ ${falliti} PRESET NON A POSTO ═══`,
  );
  process.exit(falliti === 0 ? 0 : 1);
};

void esegui().catch((errore) => {
  console.error("PROVA-106:", errore);
  process.exit(2);
});
