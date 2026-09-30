"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «GENERALA CON L'AI» — accanto a «carica un file» (voce 65 / L10, 9/8).
//
// ── PERCHÉ QUI E NON IN UNA PAGINA NUOVA ──
// Lo Studio Video ha già tutto quello che serve a una canzone: la traccia
// audio, il cursore del volume, e l'esportazione che la mischia sotto al video.
// Una pagina nuova avrebbe voluto dire ricostruire quelle tre cose e poi
// spiegare a qualcuno come portare il file da una parte all'altra. Qui la
// canzone generata diventa **lo stesso oggetto** di una caricata, quindi tutto
// ciò che c'è a valle funziona senza sapere da dove arriva.
//
// ── ⚠️ IL LIMITE SI VEDE PRIMA DI INCONTRARLO ──
// Trenta canzoni al mese sono poche e costano due centesimi l'una: chi preme
// deve sapere quante gliene restano **prima**, non scoprirlo al rifiuto. È la
// stessa riga già scritta per lo spazio il 31/7 e per la quota AI l'8/8.
//
// ── E OGNI RIFIUTO DICE PERCHÉ ──
// Fuori piano, quota finita, AI spenta dal pannello, chiave del fornitore non
// configurata: sono quattro cose diverse e producono quattro frasi diverse.
// «Non ha funzionato» manda a riprovare e poi a scrivere all'assistenza.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { Loader2, Music4 } from "lucide-react";

import {
  DURATA_MAX,
  DURATA_MIN,
  DURATA_PREDEFINITA,
  byteDaDataUrl,
  nomeCanzone,
} from "@/features/musica/motore";
import { postaAi } from "@/features/ai/ingresso";

interface Quota {
  usate: number;
  disponibili: number;
  restanti: number;
  bonusSbloccato: boolean;
  esaurite: boolean;
  fuoriPiano: boolean;
}

/** Il corpo di una risposta di `/api/musica`, alla forma vecchia: è la forma
 *  che la mappa MOTIVI e il resto del pannello sanno leggere. */
type RispostaMusica = {
  data?: { audio?: unknown; secondi?: number; quota?: Quota } | null;
  error?: unknown;
} | null;

interface Props {
  /** Riceve la canzone come file, esattamente come se fosse stata caricata. */
  onCanzone: (file: File) => void;
}

const MOTIVI: Record<string, string> = {
  "fuori-piano": "Le canzoni con l'AI sono del piano Ultra.",
  "quota-canzoni": "Hai finito le canzoni di questo mese: riprendono il primo del mese.",
  "ai-spenta": "La generazione è spenta in questo momento. Riprova più tardi.",
  "non-configurato": "Il generatore non è ancora acceso su questo sito.",
  // ⚠️ Non è «non ha funzionato»: la GPU gratuita ha una quota giornaliera e si
  // esaurisce (misurato il 9/8). Dirlo così evita che qualcuno riprema contro
  // un muro e poi scriva all'assistenza. Le sue canzoni NON sono state
  // consumate: si contano solo quando arrivano davvero.
  "senza-capacita":
    "Il generatore è al completo per oggi. Riprende domani, e questa canzone non ti è stata contata.",
  "descrizione-corta": "Scrivi qualche parola in più su che musica vuoi.",
  "generazione-fallita": "Il modello non è riuscito a produrre la canzone. Riprova.",
};

export const GeneraMusica = ({ onCanzone }: Props) => {
  const [quota, setQuota] = useState<Quota | null>(null);
  const [descrizione, setDescrizione] = useState("");
  const [secondi, setSecondi] = useState(DURATA_PREDEFINITA);
  const [occupato, setOccupato] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);

  const leggiQuota = useCallback(async () => {
    try {
      const r = await fetch("/api/musica");
      const b = r.ok ? await r.json() : null;
      // Si accetta solo una risposta della FORMA giusta: un `{ok:true}` senza
      // dati farebbe alzare il disegno e porterebbe giù lo Studio Video
      // intero. È il difetto pagato il 9/8 col pannello dei consumi.
      setQuota(typeof b?.data?.restanti === "number" ? b.data : null);
    } catch {
      setQuota(null);
    }
  }, []);
  useEffect(() => {
    void leggiQuota();
  }, [leggiQuota]);

  const genera = useCallback(async () => {
    setOccupato(true);
    setErrore(null);
    try {
      // Voce 61, tranche 2: la POST è del condotto (testo prima, tassonomia
      // 403/429 poi). `b` torna alla forma vecchia, così la mappa MOTIVI non
      // sa nulla del cambio: il corpo, quando la tassonomia lo porta; sul 429
      // del freno il codice del rifiuto È il campo `error` che la mappa legge;
      // su un corpo assente (pagina della piattaforma) resta `null`, e la
      // frase generica di prima torna uguale.
      const esito = await postaAi<RispostaMusica>("/api/musica", {
        descrizione,
        durata: secondi,
      });
      const b: RispostaMusica =
        esito.stato === "ok" || esito.stato === "guasto"
          ? esito.corpo
          : esito.stato === "freno"
            ? { error: esito.codice }
            : null;
      if (esito.stato !== "ok" || !b?.data?.audio) {
        setErrore(
          MOTIVI[b?.error as string] ??
            "Non è stato possibile generare la canzone.",
        );
        await leggiQuota();
        return;
      }
      // Da `data:` a File, così a valle è indistinguibile da un caricamento.
      // ⚠️ SI DECODIFICA, NON SI SCARICA: la CSP del sito non elenca `data:`
      // fra le origini a cui ci si può connettere, e `fetch(dataUrl)` viene
      // rifiutato dal browser. Trovato in browser il 9/8, e sarebbe successo
      // identico a una persona vera con un «Failed to fetch» che non spiega
      // niente. La regola sta in `motore.ts`, pura e provata.
      const decodificata = byteDaDataUrl(b.data.audio);
      if (!decodificata) {
        setErrore("La canzone è arrivata in un formato che non so leggere.");
        return;
      }
      onCanzone(
        new File([decodificata.byte as BlobPart], nomeCanzone(descrizione), {
          type: decodificata.tipo,
        }),
      );
      if (b.data.quota) setQuota(b.data.quota);
    } catch (e) {
      setErrore(e instanceof Error ? e.message : "Non è stato possibile generare la canzone.");
    } finally {
      setOccupato(false);
    }
  }, [descrizione, secondi, onCanzone, leggiQuota]);

  // Chi non ha il piano non vede un modulo che non può usare: vede perché.
  if (quota?.fuoriPiano) {
    return (
      <p className="mt-2 text-[13px] leading-5 text-muted-foreground" data-testid="musica-fuori-piano">
        Le canzoni generate con l&apos;AI sono del piano <strong>Ultra</strong>.
      </p>
    );
  }

  return (
    <div className="mt-3 border-t pt-3" data-testid="musica-genera">
      <p className="text-[13px] font-semibold text-foreground">Oppure generala con l&apos;AI</p>

      {quota && (
        <p className="mt-1 text-min text-muted-foreground" data-testid="musica-quota">
          Te ne restano <strong>{quota.restanti}</strong> di {quota.disponibili} questo mese
          {!quota.bonusSbloccato && quota.restanti > 0
            ? ", e finendole ne arrivano altre 10"
            : ""}
          .
        </p>
      )}

      <input
        type="text"
        data-testid="musica-descrizione"
        value={descrizione}
        onChange={(e) => setDescrizione(e.target.value)}
        placeholder="chitarra acustica, calma, allegra"
        className="mt-2 h-11 w-full rounded-lg border px-3 text-[16px]"
      />

      <label className="mt-2 block text-min text-muted-foreground">
        Durata: <strong>{secondi}s</strong>
        <input
          type="range"
          min={DURATA_MIN}
          max={DURATA_MAX}
          step={5}
          value={secondi}
          data-testid="musica-durata"
          onChange={(e) => setSecondi(parseInt(e.target.value, 10))}
          className="mt-1 w-full accent-[#7C3AED]"
        />
      </label>

      <button
        type="button"
        data-testid="musica-genera-bottone"
        disabled={occupato || descrizione.trim().length < 3 || !!quota?.esaurite}
        onClick={() => void genera()}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#7C3AED] px-3 py-2 text-[14px] font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
      >
        {occupato ? <Loader2 className="size-4 animate-spin" /> : <Music4 className="size-4" />}
        {occupato ? "Sto componendo…" : "Genera la canzone"}
      </button>

      {errore && (
        <p className="mt-2 text-[13px] font-medium text-rose-600" data-testid="musica-errore">
          {errore}
        </p>
      )}
    </div>
  );
};
