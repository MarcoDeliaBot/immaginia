"use client";

import { useRef, useState } from "react";

import { useI18n } from "@/lib/i18n";
import { Download, Loader2, Pause, Play, Search } from "lucide-react";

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
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    if (inAscolto === riga.id) { audio.pause(); setInAscolto(null); return; }
    audio.src = riga.url;
    audio.play().then(() => setInAscolto(riga.id)).catch(() => {
      setErrore(`L'anteprima di «${riga.titolo}» non parte.`);
      setInAscolto(null);
    });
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
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
