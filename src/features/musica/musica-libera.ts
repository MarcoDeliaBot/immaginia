// ─────────────────────────────────────────────────────────────────────────────
// MUSICHE LIBERE (voce 238) — la logica, senza rete.
//
// ── DA DOVE ARRIVANO LE CANZONI ──
// Openverse Audio (api.openverse.org): ricerca pubblica di musica con licenza
// Creative Commons, senza chiave. La roadmap è esplicita su due cose: **solo
// CC0 e CC-BY, filtrate a monte** — niente una libreria che mescola licenze —
// e **la licenza si vede** accanto a ogni traccia e viaggia con l'export.
//
// ── PERCHÉ QUESTO FILE NON SA CHE ESISTE LA RETE ──
// Qui entra la risposta grezza di Openverse ed esce la lista pulita pronta
// per l'interfaccia. Il cancello delle licenze sta QUI, non nella rotta: la
// rotta può essere interrogata, questa funzione si prova per intero senza
// browser — e una licenza che non doveva entrare, qui viene buttata.
// ─────────────────────────────────────────────────────────────────────────────

/** Le licenze che la voce 238 ammette, e basta. CC0 = dono puro; CC-BY =
 *  uso libero citando l'autore — l'attribuzione è il prezzo, e lo paghiamo. */
export const LICENZE_AMMESSE = new Set(["cc0", "by"]);

/** L'anonimo di Openverse non dà più di 20 risultati per pagina (v2.5.5). */
export const RISULTATI_PER_PAGINA = 20;
export const PAGINA_MAX = 10;
export const QUERY_MAX = 120;

/** L'URL upstream della ricerca: la lista delle licenze è QUI dentro, di
 *  proposito, perché è il punto in cui la promessa della voce diventa URL. */
export const costruisciUrlRicerca = (q: string, pagina: number): string => {
  const query = q.trim().slice(0, QUERY_MAX);
  const paginaSicura = Math.max(1, Math.min(PAGINA_MAX, Math.floor(pagina) || 1));
  const parametri = new URLSearchParams({
    q: query,
    license: [...LICENZE_AMMESSE].join(","),
    page_size: String(RISULTATI_PER_PAGINA),
    page: String(paginaSicura),
  });
  return `https://api.openverse.org/v1/audio/?${parametri.toString()}`;
};

/** La riga che l'interfaccia mostra e che il documento porta via con sé. */
export interface BranoLibero {
  id: string;
  titolo: string;
  autore: string;
  /** L'URL del file audio alla fonte (CDN della sorgente). */
  url: string;
  /** La pagina della sorgente dove si trova il brano (credito e contesto). */
  paginaFonte: string;
  /** Il token Openverse della licenza: «cc0» oppure «by». */
  licenza: string;
  /** Licenza pronta da mostrare: «CC0 1.0», «CC BY 4.0». */
  licenzaMostrata: string;
  /** La frase di attribuzione, pronta — Openverse la scrive già, se manca la costruiamo. */
  attribuzione: string;
  /** Millisecondi (0 se la sorgente non la dice). */
  durataMs: number;
  fonte: string;
  /** Il filetype di Openverse («mp3», «wav», «mp32»…): serve al nome del File. */
  tipo: string;
  /** La firma del proxy: il download parte solo per gli URL che LA RICERCA ha restituito. */
  sig: string;
}

/** Una riga grezza di Openverse, letta senza pretendere nulla. */
type RigaGrezza = {
  id?: unknown;
  title?: unknown;
  creator?: unknown;
  url?: unknown;
  foreign_landing_url?: unknown;
  license?: unknown;
  license_version?: unknown;
  license_url?: unknown;
  attribution?: unknown;
  duration?: unknown;
  source?: unknown;
  filetype?: unknown;
};

const str = (v: unknown): string => (typeof v === "string" ? v : "");

/**
 * La lista pulita. Ogni riga deve passare tre porte: licenza ammessa, URL del
 * file https, e almeno un titolo. Chi non passa non arriva all'utente — non
 * «arriva segnato»: non arriva.
 */
export const pulisciRisposta = (
  grezza: unknown,
  firma: (url: string) => string,
): BranoLibero[] => {
  const risultati =
    typeof grezza === "object" && grezza !== null && Array.isArray((grezza as { results?: unknown }).results)
      ? (grezza as { results: unknown[] }).results
      : [];
  const viste = new Set<string>();
  const pulite: BranoLibero[] = [];
  for (const r of risultati) {
    if (typeof r !== "object" || r === null) continue;
    const riga = r as RigaGrezza;
    const licenza = str(riga.license).toLowerCase();
    if (!LICENZE_AMMESSE.has(licenza)) continue;
    const url = str(riga.url);
    if (!url.startsWith("https://")) continue;
    if (viste.has(url)) continue;
    const titolo = str(riga.title).trim();
    if (!titolo) continue;
    viste.add(url);
    const versione = str(riga.license_version);
    pulite.push({
      id: str(riga.id) || url,
      titolo,
      autore: str(riga.creator).trim(),
      url,
      paginaFonte: str(riga.foreign_landing_url),
      licenza,
      licenzaMostrata:
        licenza === "cc0" ? `CC0 ${versione || "1.0"}` : `CC BY ${versione}`.trimEnd(),
      attribuzione: rigaAttribuzione(titolo, str(riga.creator), licenza, versione, str(riga.license_url), str(riga.attribution)),
      durataMs: typeof riga.duration === "number" && riga.duration > 0 ? riga.duration : 0,
      fonte: str(riga.source),
      tipo: str(riga.filetype),
      sig: firma(url),
    });
  }
  return pulite;
};

/** La frase di attribuzione: quella di Openverse se c'è, altrimenti la scriviamo
 *  con i pezzi che abbiamo — mai assente, perché è il prezzo della CC-BY. */
export const rigaAttribuzione = (
  titolo: string,
  autore: string,
  licenza: string,
  versione: string,
  urlLicenza: string,
  attribuzioneOpenverse: string,
): string => {
  if (attribuzioneOpenverse.trim()) return attribuzioneOpenverse.trim();
  const licenzaLeggibile =
    licenza === "cc0" ? `CC0 ${versione || "1.0"}` : `CC BY ${versione}`.trimEnd();
  const pezzoAutore = autore ? ` di ${autore}` : "";
  const pezzoUrl = urlLicenza ? ` (${urlLicenza})` : "";
  return `«${titolo}»${pezzoAutore} — ${licenzaLeggibile}${pezzoUrl}`;
};

/** La durata in «m:ss» per la lista; vuota se la sorgente non la dice. */
export const durataLeggibile = (ms: number): string => {
  if (!ms || ms <= 0) return "";
  const tot = Math.round(ms / 1000);
  return `${Math.floor(tot / 60)}:${String(tot % 60).padStart(2, "0")}`;
};

// ── IL NOME DEL FILE ──
// La traccia entra nello Studio Video come File, e il suo nome resta nel
// documento (voce 160). Un titolo di Openverse può portare barre, punti,
// caratteri che un filesystem o un ffmpeg si soggettano: si pulisce qui,
// una volta, con una funzione provata.
export const nomeFileSicuro = (titolo: string, tipo: string): string => {
  const base =
    titolo
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "musica-libera";
  return base + estensioneDaTipo(tipo);
};

/** `mp32` è il «flusso mp3» di Jamendo: per il browser e per ffmpeg è un mp3. */
export const estensioneDaTipo = (tipo: string): string => {
  const t = tipo.toLowerCase().replace(/^\./, "");
  if (t === "mp32" || t === "mp3") return ".mp3";
  if (t === "wav") return ".wav";
  if (t === "ogg" || t === "opus") return `.${t}`;
  if (t === "flac") return ".flac";
  if (t === "m4a") return ".m4a";
  return ".mp3";
};

/** Il content-type che il proxy accetta: audio, o i generici delle sorgenti. */
export const contentTypeAudio = (ct: string): boolean => {
  const c = ct.toLowerCase();
  return (
    c.startsWith("audio/") ||
    c === "application/ogg" ||
    c === "application/octet-stream" ||
    c === "binary/octet-stream"
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// IL CANCELLO DEGLI HOST E I SALTI DEL REDIRECT (voce 272 — i tre MEDI della
// revisione sicurezza del 30/8, qui il M2).
//
// La revisione ha eseguito la vecchia lista su 13 sonde e ha misurato tre
// buchi: passava TUTTO `172.16.0.0/12` (la rete interna di Docker), passava il
// loopback in forma IPv6-mappata `[::ffff:...]`, e il ricontrollo dopo un
// redirect girava DOPO che la richiesta allhost

// ─────────────────────────────────────────────────────────────────────────────
// IL CANCELLO DEGLI HOST E I SALTI DEL REDIRECT (voce 272 — i tre MEDI della
// revisione sicurezza del 30/8, qui il M2).
//
// La revisione ha eseguito la vecchia lista su 13 sonde e ha misurato tre
// buchi: passava TUTTO `172.16.0.0/12` (la rete interna di Docker), passava il
// loopback in forma IPv6-mappata `[::ffff:...]`, e il ricontrollo dopo un
// redirect girava DOPO che la richiesta all'host interno era già partita.
// Le sonde sono diventate test (`tests/musica-libera.test.ts`) e la funzione
// vive QUI, senza rete, dove si prova per intero.
// ─────────────────────────────────────────────────────────────────────────────

/** Solo https e niente host di rete privata: la firma chiude SSRF a monte,
 *  questo chiude il redirect che smaschera. La lista è testuale apposta —
 *  le sorgenti di Openverse sono decine e crescono.
 *  ⚠️ `172.16/12` NON è «172.16.*»: va da 172.16.0.0 a 172.31.255.255, e un
 *  prefisso testuale `172.16.` avrebbe lasciato fuori quindici /16 —
 *  l'alternanza `1[6-9]|2[0-9]|3[01]` copre il blocco intero e i confini
 *  (172.15.* e 172.32.* sono pubblici e passano, provato nei test).
 *  ⚠️ `[::ffff:` prende il loopback IPv6-mappato in TUTTE le grafie: `new URL`
 *  normalizza `[::ffff:127.0.0.1]` in `[::ffff:7f00:1]`, e tutte e due
 *  cominciano così (misurato, sta nei test). Decimali e ottali
 *  (`2130706433`, `0177.0.0.1`) li normalizza sempre `new URL` in `127.0.0.1`:
 *  per questo il cancello vuole un oggetto URL, non una stringa. */
export const hostRispettabile = (u: URL): boolean =>
  u.protocol === "https:" &&
  !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|169\.254\.|0\.|\[::1\]|\[::ffff:|\[fc|\[fd|\[fe80)/i.test(
    u.hostname,
  ) &&
  !/\.local$/i.test(u.hostname);

/** Openverse rimbalza sui CDN delle sorgenti: un salto è normale, cinque sono
 *  già un sospetto. Il tetto chiude anche i giri di redirect infiniti. */
export const SALTI_MAX = 5;

export type EsitoScarico =
  | { ok: true; risposta: Response }
  | {
      ok: false;
      errore:
        | "host-not-allowed"
        | "redirect-host"
        | "bad-final-url"
        | "troppi-salti"
        | "sorgente-irraggiungibile";
    };

/** Scarica seguendo i redirect A MANO, e valida OGNI salto PRIMA di seguirlo.
 *
 *  Con `redirect: "follow"` il ricontrollo sull'URL finale arriva a danno
 *  fatto: la richiesta verso l'host interno è già partita, e scartare la
 *  risposta non la ritira (il buco misurato dalla revisione del 30/8). Qui
 *  ogni `Location` passa da `hostRispettabile` prima che si emetta il fetch
 *  successivo: verso un host privato non parte proprio niente.
 *
 *  `fetchImpl` si inietta nei test: la prova della sonda 13 conta le richieste
 *  emesse e pretende che verso l'host interno siano ZERO. */
export const scaricaConSalti = async (
  urlIniziale: string,
  opzioni: RequestInit,
  fetchImpl: typeof fetch = fetch,
): Promise<EsitoScarico> => {
  let corrente: URL;
  try {
    corrente = new URL(urlIniziale);
  } catch {
    return { ok: false, errore: "bad-final-url" };
  }
  if (!hostRispettabile(corrente)) return { ok: false, errore: "host-not-allowed" };

  for (let salto = 0; salto <= SALTI_MAX; salto += 1) {
    let risposta: Response;
    try {
      risposta = await fetchImpl(corrente.toString(), { ...opzioni, redirect: "manual" });
    } catch {
      return { ok: false, errore: "sorgente-irraggiungibile" };
    }
    const posizione = risposta.headers.get("location");
    if (risposta.status >= 300 && risposta.status < 400 && posizione) {
      let prossima: URL;
      try {
        // relativa alla URL corrente, come farebbe il browser
        prossima = new URL(posizione, corrente);
      } catch {
        return { ok: false, errore: "bad-final-url" };
      }
      if (!hostRispettabile(prossima)) return { ok: false, errore: "redirect-host" };
      corrente = prossima;
      continue;
    }
    return { ok: true, risposta };
  }
  return { ok: false, errore: "troppi-salti" };
};
