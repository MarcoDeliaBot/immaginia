// ─────────────────────────────────────────────────────────────────────────────
// IL CLIENT DEL SERVIZIO TRASCRIZIONE (voce 256, tranche 1 — 31/8).
//
// faster-whisper (MIT) gira come SERVIZIO NOSTRO self-hosted: qui non c'è
// nessun fornitore terzo, solo l'indirizzo che l'infrastruttura dichiara in
// `WHISPER_ENDPOINT` (stessa strada del banco SAM della voce 250). Il
// contratto è nostro e sta tutto qui:
//
//   POST {endpoint}  · multipart: `audio` (WAV mono 16 kHz), `lingua` (it)
//   ← 200 { "segmenti": [{ "inizio": 0.5, "fine": 2.0, "testo": "…" }, …] }
//
// ── LE TRE PROMESSE DELLA VOCE ──
// · **La rete entra come parametro**: chi prova il client decide il fetch, e
//   le unitarie rispondono a «buona, lenta, rotta» senza toccare la rete
//   (la stessa strada di flux-space, 17/8).
// · **Una risposta che non capiamo è un errore, non un mezzo sottotitolo**:
//   un campo mancante, un numero rotto, un JSON straniero → `risposta-rotta`.
//   Mai far arrivare in tela segmenti inventati.
// · **L'attesa ha un limite**: un servizio che tace non blocca l'editor —
//   `timeoutMs` smette la chiamata e il motivo è `timeout`, che l'utente
//   legge come «riprova» e non come «rotto per sempre».
//
// ── PRIVACY (decisione 4, deve essere VERA) ──
// Il client NON conserva niente: l'audio passa nella richiesta e basta, la
// risposta torna al chiamante, nessuna scrittura su disco né su database.
// La persistenza (o sua assenza) è contratto del SERVIZIO, dichiarato nella
// UI con la stessa frase: «trascritto sul nostro server, non conservato».
// ─────────────────────────────────────────────────────────────────────────────

/** Un pezzo di parlato con i suoi tempi, in secondi. La fine può mancare
 * sull'ultimo pezzo: lo sistema `chunksToCues`, che esiste già. */
export interface SegmentoVoce {
  inizio: number;
  fine: number | null;
  testo: string;
}

export type EsitoTrascrizione =
  | { ok: true; segmenti: SegmentoVoce[] }
  | {
      ok: false;
      motivo: "timeout" | "rete" | "http" | "risposta-rotta";
      /** Il codice HTTP quando il motivo è `http` — serve al log, non all'utente. */
      stato?: number;
    };

const isSegmento = (v: unknown): v is SegmentoVoce => {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.inizio === "number" && Number.isFinite(s.inizio) &&
    (typeof s.fine === "number" || s.fine === null) &&
    typeof s.testo === "string"
  );
};

export const trascriviConServizio = async ({
  endpoint,
  audio,
  lingua = "it",
  fetchImpl = fetch,
  timeoutMs = 120_000,
}: {
  endpoint: string;
  /** L'audio della timeline: WAV mono 16 kHz, come lo prepara ffmpeg. */
  audio: Uint8Array;
  lingua?: string;
  /** La rete iniettata: le prove decidono che cosa risponde e quando. */
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<EsitoTrascrizione> => {
  const forma = new FormData();
  forma.append("audio", new Blob([new Uint8Array(audio)], { type: "audio/wav" }), "montaggio.wav");
  forma.append("lingua", lingua);

  const segnale = AbortSignal.timeout(timeoutMs);
  let risposta: Response;
  try {
    risposta = await fetchImpl(endpoint, { method: "POST", body: forma, signal: segnale });
  } catch (e) {
    // AbortSignal.timeout si riconosce dal nome: distinguerlo dice all'utente
    // «riprova» (timeout) invece di «rotto» (rete).
    const motivo =
      e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")
        ? "timeout"
        : "rete";
    return { ok: false, motivo };
  }

  if (!risposta.ok) return { ok: false, motivo: "http", stato: risposta.status };

  let corpo: unknown;
  try {
    corpo = await risposta.json();
  } catch {
    return { ok: false, motivo: "risposta-rotta" };
  }
  const grezzi = (corpo as { segmenti?: unknown })?.segmenti;
  if (!Array.isArray(grezzi) || grezzi.some((s) => !isSegmento(s))) {
    return { ok: false, motivo: "risposta-rotta" };
  }
  return { ok: true, segmenti: grezzi as SegmentoVoce[] };
};
