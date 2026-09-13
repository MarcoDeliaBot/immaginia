// ─────────────────────────────────────────────────────────────────────────────
// IL RIOSPITAMENTO DELLE IMMAGINI IMPORTATE (voce 296 t3, lettera 298).
//
// Residuo dichiarato dalla 255 (D2): il traduttore Elementor lascia gli `src`
// https puntati al dominio di chi ha esportato — al primo cambio lì, il
// template in galleria rompe le immagini. Qui il foglio tradotto passa per il
// rehost: ogni `src` https viene scaricato e riscritto sul nostro storage con
// chiave deterministica (stesso URL → stessa chiave: reimportare non duplica).
//
// ── IL PATTO (best-effort dichiarato) ──
// • https: si scarica e si riospita; se scaricare o mettere fallisce, lo `src`
//   originale RESTA e il conteggio `saltate` lo dice — il template funziona
//   comunque, e il limite è visibile invece che taciuto.
// • http: resta il segnaposto del traduttore (255): un src in chiaro
//   spezzerebbe il lucchetto, non lo riospitiamo mica per legittimarlo.
// • data:/blob:/percorsi relativi: non sono esterni, non si toccano.
//
// Le dipendenze sono iniettabili (idioma 255): le prove passano finte scariche
// e finte scritture, zero rete.
// ─────────────────────────────────────────────────────────────────────────────
import { createHash } from "node:crypto";

import { Buffer } from "node:buffer";
import { scriviConTetto } from "@/lib/server/storage-guard";

export interface ImmaginiRiospitazione {
  /** Quante immagini sono cambiate casa (src riscritto sul nostro storage). */
  riospite: number;
  /** Quanti src http sono rimasti segnaposto (comportamento 255). */
  segnaposto: number;
  /** Quanti https non si è riuscito a riospitare: src originale tenuto. */
  saltate: number;
  /** Il json, con gli src riscritti dove il rehost è riuscito. */
  json: string;
}

export interface DipendenzeRiospitazione {
  scarica: (url: string) => Promise<{ ok: boolean; dati?: Uint8Array; tipo?: string }>;
  metti: (chiave: string, dati: Uint8Array, tipo: string) => Promise<{ url: string }>;
}

/** CHI entra nel nostro storage per conto del template: il proprietario
 * (ownerEmail o superuser), con la SUA quota di spazio — le immagini
 * riospite sono file suoi, come gli upload. */
export interface ContestoRiospitazione {
  userId: string;
  quotaUtente: number;
  piano?: string;
}

/** Le dipendenze vere: la scrittura passa dalla GUARDIA dello storage
 * (prenotazione + tetto + user_file), come pretendono i tre difetti 28/8 —
 * nessuna put() libera. */
const dipendenzeReali = (contesto: ContestoRiospitazione): DipendenzeRiospitazione => ({
  scarica: async (url) => {
    const risposta = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
    });
    if (!risposta.ok) return { ok: false };
    return {
      ok: true,
      dati: new Uint8Array(await risposta.arrayBuffer()),
      tipo: risposta.headers.get("content-type") ?? "",
    };
  },
  metti: async (chiave, dati, tipo) => {
    const esito = await scriviConTetto({
      chiave,
      userId: contesto.userId,
      dati: Buffer.from(dati),
      contentType: tipo || "application/octet-stream",
      quotaUtente: contesto.quotaUtente,
      piano: contesto.piano,
    });
    return { url: esito.url };
  },
});

/** L'estensione dal percorso dell'URL, con ripiego su png. */
const estensioneDi = (url: string): string => {
  const ultimo = url.split("?")[0].split("/").pop() ?? "";
  const est = ultimo.includes(".") ? ultimo.split(".").pop() : "";
  return est && /^[a-z0-9]{2,5}$/i.test(est) ? est.toLowerCase() : "png";
};

export const riospitaImmagini = async (
  json: string,
  contesto: ContestoRiospitazione,
  dip: DipendenzeRiospitazione = dipendenzeReali(contesto),
): Promise<ImmaginiRiospitazione> => {
  const esito: ImmaginiRiospitazione = { riospite: 0, segnaposto: 0, saltate: 0, json };
  let foglio: { objects?: unknown[] };
  try {
    foglio = JSON.parse(json);
  } catch {
    return esito; // non tocca nulla che non sappia leggere
  }

  // Cache degli URL già in lavorazione: lo stesso src non si scarica due volte
  // (e due oggetti con lo stesso url condividono la stessa casa nuova).
  const inCorso = new Map<string, Promise<string | null>>();

  const riospita = (url: string): Promise<string | null> => {
    const già = inCorso.get(url);
    if (già) return già;
    const lavoro = (async () => {
      try {
        const scaricata = await dip.scarica(url);
        if (!scaricata.ok || !scaricata.dati) return null;
        const chiave = `template-import/${createHash("sha256").update(url).digest("hex").slice(0, 32)}.${estensioneDi(url)}`;
        const messa = await dip.metti(chiave, scaricata.dati, scaricata.tipo ?? "");
        return messa.url;
      } catch {
        return null;
      }
    })();
    inCorso.set(url, lavoro);
    return lavoro;
  };

  const visita = async (oggetto: Record<string, unknown>): Promise<void> => {
    const figli = oggetto.objects;
    if (Array.isArray(figli)) for (const f of figli) await visita(f as Record<string, unknown>);
    if (typeof oggetto.src !== "string") return;
    const src = oggetto.src;
    if (src.startsWith("http://")) {
      esito.segnaposto += 1; // il segnaposto del traduttore resta
      return;
    }
    if (!src.startsWith("https://")) return; // data:, blob:, relativi
    const nuova = await riospita(src);
    if (nuova) {
      oggetto.src = nuova;
      esito.riospite += 1;
    } else {
      esito.saltate += 1;
    }
  };

  for (const oggetto of (foglio.objects ?? []) as Record<string, unknown>[]) {
    await visita(oggetto);
  }
  if (esito.riospite > 0) esito.json = JSON.stringify(foglio);
  return esito;
};
