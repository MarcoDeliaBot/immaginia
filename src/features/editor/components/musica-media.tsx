"use client";

import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/lib/i18n";
import { formattaTempo, salta } from "@/lib/utils/musica-tempo";
import { Download, Loader2, Pause, Play, Rewind, Search, SkipForward } from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// MUSICA LIBERA NEL PANNELLO MEDIA (voce 252) — ricerca Openverse senza chiavi,
// anteprima in pagina, download per chi vuole conservare il file.
// La logica è la stessa di `musica-libera.tsx` nello Studio Video (voce 238):
// stessa API, stesso limite di 20 ricerche al minuto, stessa onestà sul CORS.
// Qui non c'è "aggiungi alla timeline": c'è il download, perché l'editor è un
// strumento visivo e il file scaricato si usa dove serve.
// ─────────────────────────────────────────────────────────────────────────────

interface Risultato {
  id: string;
  titolo: string;
  autore: string;
  url: string;
  licenza: string;
  durataMs: number | null;
  pagina: string;
}

const API_OPENVERSE = "https://api.openverse.org/v1/audio/";

export const MusicaMedia = () => {
  const { t } = useI18n();
  const [testo, setTesto] = useState("");
  const [risultati, setRisultati] = useState<Risultato[] | null>(null);
  const [caricamento, setCaricamento] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [inAscolto, setInAscolto] = useState<string | null>(null);
  // VOCE 278 (lettera 237): il tempo e la durata del brano in ascolto.
  const [posizione, setPosizione] = useState(0);
  const [durata, setDurata] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // L'`Audio` condiviso nasce col pannello (non più «al primo play»): i
  // listener del tempo vanno attaccati una volta sola, e alla smontatura si
  // tolgono — pausa, listener tolti, sorgente svuotata.
  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;
    const alTempo = () => setPosizione(audio.currentTime);
    const allaDurata = () => setDurata(Number.isFinite(audio.duration) ? audio.duration : 0);
    const allaFine = () => { setInAscolto(null); setPosizione(0); };
    audio.addEventListener("timeupdate", alTempo);
    audio.addEventListener("loadedmetadata", allaDurata);
    audio.addEventListener("durationchange", allaDurata);
    audio.addEventListener("ended", allaFine);
    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", alTempo);
      audio.removeEventListener("loadedmetadata", allaDurata);
      audio.removeEventListener("durationchange", allaDurata);
      audio.removeEventListener("ended", allaFine);
      audio.src = "";
    };
  }, []);

  const cerca = async () => {
    const q = testo.trim();
    if (!q || caricamento) return;
    setCaricamento(true);
    setErrore(null);
    try {
      const r = await fetch(
        `${API_OPENVERSE}?q=${encodeURIComponent(q)}&license=cc0,by&page_size=12`,
      );
      if (r.status === 429) {
        setErrore("Troppe ricerche di fila: riprova fra un minuto.");
        return;
      }
      if (!r.ok) {
        setErrore("Openverse non risponde. Riprova più tardi.");
        return;
      }
      const dati = (await r.json()) as {
        results?: Array<{
          id: string; title?: string | null; url?: string;
          license?: string; license_version?: string;
          creator?: string | null; duration?: number; foreign_landing_url?: string;
        }>;
      };
      const trovati: Risultato[] = (dati.results ?? [])
        .filter((x) => typeof x.url === "string" && x.url)
        .map((x) => ({
          id: x.id,
          titolo: x.title || "Senza titolo",
          autore: x.creator || "Autore sconosciuto",
          url: x.url as string,
          licenza: `${(x.license ?? "").toUpperCase()} ${x.license_version ?? ""}`.trim(),
          durataMs: typeof x.duration === "number" ? x.duration : null,
          pagina: x.foreign_landing_url ?? "",
        }));
      setRisultati(trovati);
      if (trovati.length === 0) setErrore("Nessuna musica libera con quel nome.");
    } catch {
      setErrore("Rete non raggiungibile.");
    } finally {
      setCaricamento(false);
    }
  };

  const ascolta = (riga: Risultato) => {
    const audio = audioRef.current;
    if (!audio) return;
    // Stessa riga: pausa e ripresa. Il lettore resta sotto la riga: l'onda si
    // ferma, la barra resta dov'è, il tasto centrale fa da play.
    if (inAscolto === riga.id) {
      audio.pause();
      setInAscolto(null);
      return;
    }
    audio.src = riga.url;
    setPosizione(0);
    setDurata(0);
    audio.play().then(() => setInAscolto(riga.id)).catch(() => {
      setErrore(`L'anteprima di «${riga.titolo}» non parte.`);
      setInAscolto(null);
    });
  };

  /** Il salto di ±10 s, restando dentro lo stesso brano (voce 278). */
  const saltaDi = (delta: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const nuovo = salta(audio.currentTime, audio.duration, delta);
    audio.currentTime = nuovo;
    setPosizione(nuovo);
  };

  return (
    <div className="px-4 py-3" data-testid="musica-media">
      <div className="flex gap-1.5">
        <input
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") void cerca(); }}
          placeholder={t("media.search.music")}
          aria-label="Cerca musica libera"
          data-testid="musica-media-query"
          className="h-9 flex-1 rounded-lg border border-border bg-background px-2.5 text-[13px] outline-none transition focus:border-primary/50"
        />
        <button
          type="button"
          onClick={() => void cerca()}
          disabled={caricamento || !testo.trim()}
          aria-label="Cerca musica libera"
          data-testid="musica-media-cerca"
          className="grid size-9 shrink-0 place-items-center rounded-lg border border-border transition hover:border-primary/50 disabled:opacity-50"
        >
          {caricamento ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
        </button>
      </div>
      {errore && (
        <p className="mt-2 text-min leading-4 text-amber-700" data-testid="musica-media-errore">{errore}</p>
      )}
      {risultati && risultati.length > 0 && (
        <ul className="mt-2 space-y-1.5" data-testid="musica-media-risultati">
          {risultati.map((riga) => (
            <li key={riga.id} className="rounded-lg border border-border/70 p-2 text-[13px]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={inAscolto === riga.id ? `Pausa ${riga.titolo}` : `Ascolta ${riga.titolo}`}
                  onClick={() => ascolta(riga)}
                  className="grid size-8 shrink-0 place-items-center rounded-full border border-border transition hover:border-primary/50"
                >
                  {inAscolto === riga.id ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium leading-tight">{riga.titolo}</p>
                  <p className="truncate text-min text-muted-foreground">
                    {riga.autore}{riga.licenza ? ` · ${riga.licenza}` : ""}
                  </p>
                </div>
                <a
                  href={riga.url}
                  download={riga.titolo}
                  aria-label={`Scarica ${riga.titolo}`}
                  className="grid size-8 shrink-0 place-items-center rounded-lg border border-border transition hover:border-primary/50"
                >
                  <Download className="size-3.5" />
                </a>
              </div>
              {inAscolto === riga.id && (
                <div
                  data-testid="musica-player"
                  className="mt-2 rounded-lg border border-border/70 bg-background p-2.5"
                >
                  {/* (a) L'ONDA: 7 barre che salgono e scendono solo mentre
                      suona; in pausa restano ferme, e con
                      prefers-reduced-motion non partono mai. */}
                  <div className="flex items-center gap-3">
                    <div
                      data-testid="musica-onda"
                      aria-hidden="true"
                      className="flex h-7 w-10 shrink-0 items-center justify-center gap-[3px]"
                    >
                      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                        <span
                          key={i}
                          className={
                            "w-[3px] rounded-full bg-primary " +
                            (inAscolto !== null ? "musica-onda-barra" : "musica-onda-ferma")
                          }
                          style={{
                            height: `${12 + ((i * 7) % 16)}px`,
                            animationDelay: `${i * 0.12}s`,
                          }}
                        />
                      ))}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium leading-tight">{riga.titolo}</p>
                      <p className="truncate text-min text-muted-foreground">
                        {riga.autore}{riga.licenza ? ` · ${riga.licenza}` : ""}
                      </p>
                    </div>
                  </div>
                  {/* (c) LA BARRA DI PROGRESSO + il tempo m:ss */}
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={durata || 0}
                      step={0.1}
                      value={Math.min(posizione, durata || 0)}
                      onInput={(e) => {
                        const audio = audioRef.current;
                        if (!audio) return;
                        const v = Number(e.currentTarget.value);
                        audio.currentTime = v;
                        setPosizione(v);
                      }}
                      aria-label={t("musica.progresso")}
                      data-testid="musica-progresso"
                      className="h-1 w-full cursor-pointer accent-primary"
                    />
                    <span
                      data-testid="musica-tempo"
                      className="shrink-0 text-min tabular-nums text-muted-foreground"
                    >
                      {formattaTempo(posizione)} / {formattaTempo(durata)}
                    </span>
                  </div>
                  {/* (d) INDIETRO VELOCe · play/pausa · AVANTI VELOCe */}
                  <div className="mt-1.5 flex items-center justify-center gap-4">
                    <button
                      type="button"
                      aria-label={t("musica.indietro10")}
                      data-testid="musica-indietro"
                      onClick={() => saltaDi(-10)}
                      className="grid size-8 place-items-center rounded-full border border-border transition hover:border-primary/50"
                    >
                      <Rewind className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={inAscolto !== null ? `Pausa ${riga.titolo}` : `Riprendi ${riga.titolo}`}
                      onClick={() => ascolta(riga)}
                      data-testid="musica-play"
                      className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground transition hover:opacity-90"
                    >
                      {inAscolto !== null ? <Pause className="size-4" /> : <Play className="size-4" />}
                    </button>
                    <button
                      type="button"
                      aria-label={t("musica.avanti10")}
                      data-testid="musica-avanti"
                      onClick={() => saltaDi(10)}
                      className="grid size-8 place-items-center rounded-full border border-border transition hover:border-primary/50"
                    >
                      <SkipForward className="size-4" />
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
