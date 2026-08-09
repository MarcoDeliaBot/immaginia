"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// LO STRUMENTO VERO (9/8) — prima questa pagina era una FINTA.
//
// Il pulsante «Carica un'immagine» chiamava `toResult()`: aspettava 1,7 secondi
// con una barra animata e scopriva un risultato **disegnato in CSS** — un busto
// stilizzato fatto di tre `div`. Il pulsante «Scarica PNG trasparente» cambiava
// la propria etichetta in «✓ Scaricato» e non scaricava niente. La pagina e'
// pubblica, sta nella sitemap, promette «100% gratis» e la trova chi cerca
// «rimuovere sfondo online»: era una bugia viva, non una cosa da fare.
//
// Il motore invece esisteva gia' e funziona: `lib/remove-bg.ts` (BiRefNet Lite
// 512, licenza MIT) gira **dentro il browser**. Non mancava la funzione,
// mancava il filo fra la pagina e la funzione.
//
// ⚠️ PERCHE' L'IMPORT E' DINAMICO. `remove-bg` si porta dietro transformers.js
// e il runtime ONNX: staticamente finirebbero nel pacchetto di una pagina di
// marketing, che deve aprirsi in fretta su un telefono. Con `import()` arrivano
// al primo file scelto — cioe' quando la persona ha gia' deciso di usarlo.
//
// ⚠️ E LA PRIMA VOLTA SCARICA ~98 MB di modello. Si dice PRIMA, non dopo: chi
// e' sotto rete mobile deve poterlo sapere quando puo' ancora scegliere. Il
// numero non e' scritto a mano — arriva da `VERIFIED_MODELS`, la stessa tabella
// che verifica l'impronta SHA-256 del file scaricato.
// ─────────────────────────────────────────────────────────────────────────────

type Stato = "attesa" | "lavoro" | "fatto" | "errore";

const TIPI_AMMESSI = ["image/jpeg", "image/png", "image/webp"];

export function StrumentoSfondo({
  maxMb,
  modelloMb,
}: {
  maxMb: number;
  modelloMb: number;
}) {
  const [stato, setStato] = useState<Stato>("attesa");
  const [prima, setPrima] = useState<string | null>(null);
  const [dopo, setDopo] = useState<string | null>(null);
  const [errore, setErrore] = useState<string>("");
  const [pct, setPct] = useState(50);
  const [trascina, setTrascina] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const urlRef = useRef<string | null>(null);
  const tiraRef = useRef(false);

  // L'object URL e' memoria: senza revoca resta appesa finche' la scheda vive.
  const liberaUrl = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }, []);
  useEffect(() => liberaUrl, [liberaUrl]);

  const azzera = useCallback(() => {
    liberaUrl();
    setPrima(null);
    setDopo(null);
    setErrore("");
    setStato("attesa");
    if (inputRef.current) inputRef.current.value = "";
  }, [liberaUrl]);

  const elabora = useCallback(
    async (file: File) => {
      if (!TIPI_AMMESSI.includes(file.type)) {
        setErrore(
          `Questo formato non lo so aprire nel browser (${file.type || "sconosciuto"}). Servono JPG, PNG o WebP.`,
        );
        setStato("errore");
        return;
      }
      if (file.size > maxMb * 1024 * 1024) {
        // Il peso vero nel messaggio: «troppo grande» da solo non dice quanto
        // togliere, e chi legge non sa se ha sforato di poco o di dieci volte.
        setErrore(
          `L'immagine pesa ${(file.size / 1024 / 1024).toFixed(1)} MB, oltre il limite di ${maxMb} MB.`,
        );
        setStato("errore");
        return;
      }

      liberaUrl();
      const url = URL.createObjectURL(file);
      urlRef.current = url;
      setPrima(url);
      setDopo(null);
      setErrore("");
      setStato("lavoro");

      try {
        const [{ removeBackground }, { aiErrorDetail }] = await Promise.all([
          import("@/lib/remove-bg"),
          import("@/lib/transformers-runtime"),
        ]);
        try {
          // «Se la vedi, ce l'hai»: l'elemento gia' decodificato evita una
          // seconda decodifica, che sul live falliva ("The source image could
          // not be decoded", 21/7).
          // ⚠️ `document.createElement` e non `new Image()`: in questo file
          // `Image` e' il componente di Next, e il costruttore del DOM resta
          // coperto. `tsc` l'ha preso, ma a runtime sarebbe stato un guasto
          // dentro il ramo che fa il lavoro.
          const img = document.createElement("img");
          img.src = url;
          await img.decode();
          const png = await removeBackground(url, img);
          setDopo(png);
          setPct(50);
          setStato("fatto");
        } catch (err) {
          console.error("[rimuovi-sfondo]", err);
          setErrore(
            `Non sono riuscito a togliere lo sfondo.${aiErrorDetail(err)}`,
          );
          setStato("errore");
        }
      } catch (err) {
        // Fallito l'`import()` stesso: rete giu' o file non serviti.
        console.error("[rimuovi-sfondo/import]", err);
        setErrore(
          "Non sono riuscito a caricare il motore di scontorno. Controlla la connessione e riprova.",
        );
        setStato("errore");
      }
    },
    [liberaUrl, maxMb],
  );

  const daLista = useCallback(
    (files: FileList | null | undefined) => {
      const file = files?.[0];
      if (file) void elabora(file);
    },
    [elabora],
  );

  // Incolla: vale solo mentre la zona di rilascio e' quella che si vede,
  // altrimenti un Ctrl+V sul risultato ricomincerebbe senza che nessuno
  // l'abbia chiesto.
  useEffect(() => {
    if (stato !== "attesa") return;
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? [])[0];
      if (file) void elabora(file);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [stato, elabora]);

  // ── il confronto prima/dopo ────────────────────────────────────────────────
  const muovi = useCallback((clientX: number) => {
    const box = boxRef.current;
    if (!box) return;
    const r = box.getBoundingClientRect();
    const valore = ((clientX - r.left) / r.width) * 100;
    setPct(Math.max(2, Math.min(98, valore)));
  }, []);

  useEffect(() => {
    if (stato !== "fatto") return;
    const onMove = (e: PointerEvent) => {
      if (tiraRef.current) muovi(e.clientX);
    };
    const onUp = () => {
      tiraRef.current = false;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [stato, muovi]);

  return (
    <section className="qa-stage" data-od-id="qa-stage">
      <input
        ref={inputRef}
        type="file"
        accept={TIPI_AMMESSI.join(",")}
        className="sr-only"
        data-testid="rs-input"
        onChange={(e) => daLista(e.target.files)}
      />

      {stato === "attesa" && (
        <div
          className={`dropzone${trascina ? " drag" : ""}`}
          data-od-id="dropzone"
          data-testid="rs-dropzone"
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            setTrascina(true);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => setTrascina(false)}
          onDrop={(e) => {
            e.preventDefault();
            setTrascina(false);
            daLista(e.dataTransfer?.files);
          }}
        >
          <div className="dz-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 16V4m0 0L7 9m5-5 5 5M5 20h14" />
            </svg>
          </div>
          <h2>Trascina qui la tua immagine</h2>
          <p>
            oppure incolla con Ctrl+V · JPG, PNG o WebP fino a {maxMb} MB
          </p>
          <div className="dz-cta">
            <span className="btn btn-magia btn-lg">Carica un&apos;immagine</span>
          </div>
          <div className="dz-foot">
            L&apos;immagine non lascia il tuo browser: qui non c&apos;è nessun
            caricamento. La prima volta il browser scarica il modello (~
            {modelloMb} MB) e lo tiene in memoria.
          </div>
        </div>
      )}

      {stato === "lavoro" && (
        <div className="processing on" data-testid="rs-lavoro">
          <div className="proc-spark">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z" />
            </svg>
          </div>
          <h2 style={{ fontSize: 22 }}>La magia è al lavoro…</h2>
          <p className="meta" style={{ marginTop: 6 }}>
            Sto scontornando il soggetto. La prima volta scarica anche il
            modello (~{modelloMb} MB): può volerci qualche minuto su rete lenta.
          </p>
          <div className="proc-bar">
            <i />
          </div>
        </div>
      )}

      {stato === "errore" && (
        <div className="dropzone" data-testid="rs-errore">
          <h2>Non ha funzionato</h2>
          <p>{errore}</p>
          <div className="dz-cta">
            <button
              type="button"
              className="btn btn-magia btn-lg"
              data-testid="rs-riprova"
              onClick={azzera}
            >
              Prova con un&apos;altra immagine
            </button>
          </div>
        </div>
      )}

      {stato === "fatto" && prima && dopo && (
        <div className="result on" data-od-id="qa-result" data-testid="rs-risultato">
          <div
            className="compare"
            ref={boxRef}
            onPointerDown={(e) => {
              tiraRef.current = true;
              muovi(e.clientX);
            }}
          >
            <span className="cmp-tag l">Prima</span>
            <span className="cmp-tag r">Dopo</span>
            {/* `unoptimized`: le due sorgenti sono un object URL e un data URL
                nati nel browser — non c'e' niente da ottimizzare sul server, e
                l'ottimizzatore su un `data:` non saprebbe nemmeno che farsene. */}
            <div
              className="cmp-layer cmp-before"
              style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
            >
              <Image
                src={prima}
                alt="L'immagine di partenza, con lo sfondo"
                fill
                unoptimized
                sizes="900px"
                style={{ objectFit: "contain" }}
              />
            </div>
            <div
              className="cmp-layer cmp-after"
              style={{ clipPath: `inset(0 0 0 ${pct}%)` }}
            >
              <Image
                src={dopo}
                alt="La stessa immagine senza sfondo"
                fill
                unoptimized
                sizes="900px"
                style={{ objectFit: "contain" }}
              />
            </div>
            <div className="cmp-handle" style={{ left: `${pct}%` }}>
              <span className="cmp-knob">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 7 4 12l5 5M15 7l5 5-5 5" />
                </svg>
              </span>
            </div>
          </div>
          <div className="result-actions">
            {/* Un `<a download>` vero: il file lo scrive il browser, e non c'e'
                nessun modo di far finta che sia successo. */}
            <a
              className="btn btn-magia btn-lg"
              href={dopo}
              download="senza-sfondo.png"
              data-testid="rs-scarica"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                style={{ width: 18, height: 18 }}
              >
                <path d="M12 4v12m0 0 4-4m-4 4-4-4M5 20h14" />
              </svg>{" "}
              Scarica PNG trasparente
            </a>
            <Link href="/dashboard" className="btn btn-ghost btn-lg btn-arrow" data-od-id="qa-continue">
              Apri l&apos;editor
            </Link>
          </div>
          <p className="result-meta meta">
            Trascina la maniglia per confrontare ·{" "}
            <button
              type="button"
              data-testid="rs-altra"
              onClick={azzera}
              style={{
                color: "var(--magia)",
                fontFamily: "var(--font-mono)",
                fontSize: 12,
              }}
            >
              Prova un&apos;altra immagine
            </button>
          </p>
        </div>
      )}
    </section>
  );
}
