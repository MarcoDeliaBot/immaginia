// ─────────────────────────────────────────────────────────────────────────────
// LA PROVA DEL FUOCO DELLA MUSICA GRATUITA (voce 65, 9/8)
//
//     npx tsx scripts/sonda-musica-gratis.ts
//
// ── PERCHÉ NON BASTANO LE UNITARIE ──
// `tests/musica-motore.test.ts` prova le regole pure: l'ordine dei ventidue
// argomenti, la lettura del flusso a eventi, chi viene prima fra i fornitori.
// Nessuna di quelle prove **parla con Hugging Face**: passerebbero tutte con lo
// Space spento, con l'indirizzo cambiato, o con un modello che ha smesso di
// accettare quella firma. È esattamente la famiglia di verde-che-mente già
// pagata su questo progetto — «un bollino rosso si misura, non si deduce».
//
// Questa sonda chiama davvero, scarica davvero, e guarda i byte. E importa le
// funzioni **dal file vero**: se qualcuno cambia l'ordine degli argomenti in
// `motore.ts`, qui parte l'ordine nuovo, non una copia che continua a funzionare.
//
// ── ⚠️ IL CONTROLLO POSITIVO ──
// Una sonda che dice «riuscito» per tutto non è una buona notizia se non ha un
// modo di dire di no. Qui il controllo è l'intestazione **`ID3`** nei primi tre
// byte: una pagina d'errore HTML comincia con `<`, e verrebbe scartata. Senza
// quel confronto, «ho scaricato 4 KB» sarebbe passato per una canzone.
//
// ── PERCHÉ NON GIRA NEI CONTROLLI AUTOMATICI ──
// Consuma la quota gratuita di GPU e dipende da un servizio di terzi: un suo
// rosso significherebbe «Hugging Face ha una brutta giornata», non «la consegna
// è difettosa», e fermare una consegna per quello sarebbe un cancello che
// mente. Si lancia a mano quando si tocca la strada gratuita.
// ─────────────────────────────────────────────────────────────────────────────
import {
  DURATA_MIN,
  SPAZIO_GRATUITO,
  corpoSpazio,
  flussoSenzaCapacita,
  ordineFornitori,
  urlDaSse,
  vaRiprovatoSenzaToken,
} from "../src/features/musica/motore";

const fallite: string[] = [];
const check = (c: boolean, m: string) => {
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const token = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;
const intestazioni: Record<string, string> = token
  ? { Authorization: `Bearer ${token}` }
  : {};

const DESCRIZIONE = "acoustic guitar, calm, warm, folk, 90 BPM";

const main = async () => {
  const SECONDI = 20;

  console.log(`\nSpace:  ${SPAZIO_GRATUITO}`);
  console.log(
    `Token:  ${token ? "presente → la quota è dell'account" : "ASSENTE → la quota è dell'indirizzo di rete"}`,
  );

  console.log("\n── 1. chi prova per primo, prima di spendere un secondo di GPU ──");
  const ordine = ordineFornitori({
    REPLICATE_API_TOKEN: process.env.REPLICATE_API_TOKEN,
    MUSICA_PAGA: process.env.MUSICA_PAGA,
  });
  check(ordine[0] === "gratuito", `il primo fornitore è il gratuito (${ordine.join(" → ")})`);
  check(
    !ordine.includes("replicate") || process.env.MUSICA_PAGA !== undefined,
    "il fornitore a pagamento c'è solo se qualcuno l'ha acceso a mano",
  );

  const corpo = corpoSpazio(DESCRIZIONE, SECONDI);
  check(corpo.data.length === 22, `il corpo ha 22 argomenti (${corpo.data.length})`);
  check(
    corpo.data[0] === SECONDI && corpo.data[1] === DESCRIZIONE,
    "durata e descrizione sono al posto giusto",
  );

  console.log("\n── 2. lo Space accetta la chiamata ──");
  const t0 = Date.now();
  const avvio = await fetch(`${SPAZIO_GRATUITO}/gradio_api/call/__call__`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...intestazioni },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(30_000),
  });
  check(avvio.ok, `POST /gradio_api/call/__call__ → ${avvio.status}`);
  if (!avvio.ok) {
    if ((avvio.status === 401 || avvio.status === 403) && !token) {
      console.log("\n  ⚠️ Lo Space chiede di identificarsi e non c'è nessun token.");
      console.log("     Si risolve con una chiave GRATUITA, in trenta secondi:");
      console.log("     https://huggingface.co/settings/tokens → «Create new token», tipo «Read»");
      console.log("     Poi `HF_TOKEN` fra le variabili. Il codice risponde già «non configurato».");
    }
    process.exit(1);
  }
  const { event_id: evento } = (await avvio.json()) as { event_id?: string };
  check(!!evento, `è arrivato un identificativo di evento (${evento ?? "NIENTE"})`);

  console.log("\n── 3. la canzone arriva, e il flusso a eventi si sa leggere ──");
  const flusso = await fetch(`${SPAZIO_GRATUITO}/gradio_api/call/__call__/${evento}`, {
    headers: intestazioni,
    signal: AbortSignal.timeout(120_000),
  });
  check(flusso.ok, `attesa del risultato → ${flusso.status}`);
  const testo = await flusso.text();
  // ⚠️ PRIMA DI DICHIARARE UN GUASTO, SI GUARDA SE È FINITA LA QUOTA.
  // Il 9/8 questa sonda è diventata rossa dopo cinque canzoni, e la prima
  // lettura è stata «lo Space è guasto». Non lo era: era la GPU gratuita
  // esaurita per il mio indirizzo di rete. Una sonda che non sa distinguere le
  // due cose manda a cercare un difetto che non esiste.
  if (flussoSenzaCapacita(testo)) {
    console.log("\n  ⏳ LA QUOTA GRATUITA DI GPU È FINITA per questo indirizzo di rete.");
    console.log("     Non è un difetto del codice: lo Space accetta la richiesta (HTTP 200)");
    console.log("     e poi il flusso risponde `event: error`. Riprende da sé, di norma il");
    console.log("     giorno dopo. Con un `HF_TOKEN` la quota è dell'account, non della rete.");
    console.log("\n  ⚠️ Ma questa corsa NON ha verificato niente, quindi resta ROSSA: una");
    console.log("     sonda che diventa verde quando non ha potuto misurare è peggio di una");
    console.log("     che manca.");
    process.exit(1);
  }
  const url = urlDaSse(testo);
  check(!!url, `urlDaSse ha trovato l'audio (${url ? `${url.slice(0, 60)}…` : "NIENTE"})`);
  if (!url) {
    console.log("\n  Flusso ricevuto (primi 400 caratteri):\n", testo.slice(0, 400));
    process.exit(1);
  }

  console.log("\n── 4. ⚠️ è un MP3 vero, non una pagina d'errore ──");
  const file = await fetch(url, { headers: intestazioni, signal: AbortSignal.timeout(60_000) });
  check(file.ok, `scaricamento → ${file.status}`);
  const byte = Buffer.from(await file.arrayBuffer());
  check(byte.length > 10_000, `pesa qualcosa (${(byte.length / 1024).toFixed(0)} KB)`);
  // IL CONTROLLO POSITIVO: una pagina d'errore comincia con `<`, non con `ID3`.
  const firma = byte.subarray(0, 3).toString("latin1");
  check(firma === "ID3", `i primi tre byte sono l'intestazione di un MP3 (${firma})`);

  console.log("\n── 5. sta dentro il limite della rotta (maxDuration = 60) ──");
  const secondiTotali = (Date.now() - t0) / 1000;
  check(secondiTotali < 48, `${secondiTotali.toFixed(1)}s dall'inizio alla fine, tetto 48s`);

  try {
    const ultima = testo
      .split("\n")
      .filter((r) => r.startsWith("data:"))
      .pop();
    const meta = JSON.parse(ultima!.slice(5)) as [unknown, { timecosts?: Record<string, number> }];
    const c = meta[1]?.timecosts;
    if (c) {
      const gpu = Object.values(c).reduce((a, b) => a + b, 0);
      console.log(
        `\n  GPU dichiarata dallo Space: ${gpu.toFixed(2)}s per ${SECONDI}s di musica. Costo: 0.`,
      );
    }
  } catch {
    /* il riepilogo è un di più: se manca, la sonda ha già detto tutto */
  }

  // ── 6. ⚠️ IL CONTROLLO CHE NASCE DA UNA CONFIGURAZIONE GIUSTA ─────────────
  // Il 9/8 Marco ha messo `HF_TOKEN` su Vercel. Cosa giusta: lega la quota di
  // GPU all'account invece che all'indirizzo di rete. Ma da qui il suo token
  // non lo posso provare — non sta su questo computer, ed è una credenziale.
  // Quello che posso provare è che **un token sbagliato non spenga la musica**,
  // ed è la cosa che conta: chiave errata, permesso errato, o scadenza fra sei
  // mesi sono tre strade diverse per lo stesso guasto.
  console.log("\n── 6. ⚠️ un token AVVELENATO non deve spegnere la canzone ──");
  const marcio = { Authorization: "Bearer hf_token_inventato_per_la_sonda_9agosto" };
  const conMarcio = await fetch(`${SPAZIO_GRATUITO}/gradio_api/call/__call__`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...marcio },
    body: JSON.stringify(corpoSpazio(DESCRIZIONE, DURATA_MIN)),
    signal: AbortSignal.timeout(30_000),
  });
  console.log(`  (lo Space, davanti a un token finto, risponde ${conMarcio.status})`);

  if (vaRiprovatoSenzaToken(conMarcio.status, true)) {
    // Il ripiego serve davvero: si verifica che scatti e che produca una canzone.
    const senza = await fetch(`${SPAZIO_GRATUITO}/gradio_api/call/__call__`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpoSpazio(DESCRIZIONE, DURATA_MIN)),
      signal: AbortSignal.timeout(30_000),
    });
    const { event_id: e2 } = (await senza.json().catch(() => ({}))) as { event_id?: string };
    check(!!e2, `il ripiego in anonimo riparte e ottiene un evento (${e2 ?? "NIENTE"})`);
  } else {
    // ⚠️ Si dice quello che si è MISURATO, non quello che si sperava di provare.
    // Se lo Space accetta un token finto, vuol dire che non lo valida: il
    // ripiego non può scattare, e la conseguenza è buona — nessuna chiave su
    // Vercel, giusta o sbagliata, può spegnere la musica.
    check(
      conMarcio.ok,
      `lo Space non valida il token, quindi nessuna chiave può spegnere la musica (${conMarcio.status})`,
    );
    console.log("  ⚠️ il ripiego NON è stato esercitato dal vivo: qui lo copre l'unitaria.");
  }

  console.log(
    `\n${fallite.length ? `${fallite.length} controlli falliti` : "tutti i controlli passati — canzone vera, zero centesimi"}`,
  );
  process.exit(fallite.length ? 1 : 0);
};

void main();
