"use client";

// ─────────────────────────────────────────────────────────────────────────────
// RECUPERO DELLE IMMAGINI DI UN PROGETTO (28/7).
//
// Nasce da un guasto vero: un salvataggio poteva perdere il riferimento a
// un'immagine e nel progetto restava un livello vuoto. Il difetto è chiuso, ma
// i progetti già colpiti hanno bisogno di riavere le loro foto — e **i file non
// sono mai stati persi**: stanno nel bucket sotto `assets/<idProgetto>/`.
//
// Senza questo pannello l'unica strada era aprire la console di Cloudflare e
// cercare a mano fra le cartelle. Non si può chiedere a qualcuno a cui è appena
// sparita una foto di imparare a navigare in un archivio a oggetti.
//
// ── PERCHÉ NON RIMETTE LE IMMAGINI DA SOLO ──
// Ho scelto di **mostrare e non riparare**: rimettere automaticamente
// un'immagine in un livello vuoto vuol dire indovinare QUALE immagine andava
// in QUALE livello, e su un progetto con quattro foto la probabilità di
// sbagliare è alta. Un ripristino sbagliato è più difficile da smontare di un
// buco: chi guarda vede un lavoro plausibile e non si accorge che è il lavoro
// sbagliato. Qui si scaricano e si rimettono a mano, guardandole.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Download, Link2, Loader2, Play, Search } from "lucide-react";

import { AdminBlocco } from "./admin-blocco";

import { ThumbImg } from "@/app/(dashboard)/thumb-img";

interface FileRecuperato {
  key: string;
  url: string;
}

export const AdminRecoveryPanel = ({ adminKey }: { adminKey: string }) => {
  const [progetto, setProgetto] = useState("");
  const [file, setFile] = useState<FileRecuperato[] | null>(null);
  const [caricando, setCaricando] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  // ── Riparazione dei link vecchi ────────────────────────────────────────────
  // Separata dalla ricerca: la prima GUARDA, questa SCRIVE nei progetti. Due
  // gesti diversi non devono stare dietro lo stesso pulsante.
  const [riparo, setRiparo] = useState<string | null>(null);
  const [riparando, setRiparando] = useState(false);
  // ── Le immagini gia' azzerate ──────────────────────────────────────────────
  // Sola lettura: dice QUANTE e DOVE, e si fermano li'. Rimettere l'immagine
  // giusta nel livello giusto e' una scelta di chi guarda, non di un pulsante.
  const [vuote, setVuote] = useState<{
    progetti: number;
    immagini: number;
    elenco: { id: string; nome: string; quante: number }[];
  } | null>(null);
  const [contando, setContando] = useState(false);
  // Diagnosi di UN progetto: dice che forma hanno gli indirizzi delle sue
  // immagini. Serve quando i conteggi dicono zero e l'occhio dice il contrario.
  const [forme, setForme] = useState<Record<string, number> | null>(null);
  // Il rimessaggio automatico: trova i livelli vuoti, prende i file liberi dal
  // bucket e li ricollega — ma solo se l'abbinamento e' obbligato.
  const [rimesse, setRimesse] = useState<string | null>(null);
  const [rimettendo, setRimettendo] = useState(false);

  const rimettiTutto = async (scrivi: boolean) => {
    const id = progetto.trim();
    if (!id) return;
    setRimettendo(true);
    setRimesse(null);
    try {
      const risposta = await fetch(
        `/api/maintenance/relink-images?projectId=${encodeURIComponent(id)}`,
        {
          method: scrivi ? "POST" : "GET",
          headers: adminKey ? { "x-admin-key": adminKey } : undefined,
        },
      );
      const r = await risposta.json().catch(() => null);
      if (r?.motivo === "ambiguo") {
        setRimesse(
          `${r.buchi} livelli vuoti ma ${r.liberi} file disponibili: non e' chiaro quale foto vada dove, e non voglio indovinare. Scaricale qui sotto e rimettile guardandole.`,
        );
      } else if (r?.motivo === "niente-da-fare") {
        setRimesse(
          `Niente da rimettere: ${r.buchi} livelli vuoti, ${r.liberi} file liberi nel bucket.`,
        );
      } else if (r?.ok) {
        setRimesse(
          scrivi
            ? `Rimesse ${r.ricollegate} immagini. Riapri il progetto.`
            : `${r.ricollegate} immagini verrebbero rimesse. Nessuna modifica fatta.`,
        );
      } else {
        setRimesse("Non ci sono riuscito: progetto non trovato o storage assente.");
      }
    } catch {
      setRimesse("Non sono riuscito a interrogare il servizio.");
    } finally {
      setRimettendo(false);
    }
  };

  const diagnostica = async () => {
    const id = progetto.trim();
    if (!id) return;
    setForme(null);
    try {
      const risposta = await fetch(
        `/api/maintenance/project-objects?projectId=${encodeURIComponent(id)}`,
        { headers: adminKey ? { "x-admin-key": adminKey } : undefined },
      );
      const corpo = await risposta.json().catch(() => null);
      setForme(corpo?.forme ?? {});
    } catch {
      setForme({});
    }
  };

  const contaVuote = async () => {
    setContando(true);
    try {
      const risposta = await fetch("/api/maintenance/empty-images", {
        headers: adminKey ? { "x-admin-key": adminKey } : undefined,
      });
      const corpo = await risposta.json().catch(() => null);
      if (corpo?.ok) setVuote(corpo);
    } catch {
      setVuote(null);
    } finally {
      setContando(false);
    }
  };

  const ripara = async (scrivi: boolean) => {
    setRiparando(true);
    setRiparo(null);
    try {
      const risposta = await fetch("/api/maintenance/fix-asset-urls", {
        method: scrivi ? "POST" : "GET",
        headers: adminKey ? { "x-admin-key": adminKey } : undefined,
      });
      const corpo = await risposta.json().catch(() => null);
      if (corpo?.ok === false) {
        setRiparo(
          "Manca ancora STORAGE_PUBLIC_URL: senza, non si sa con quale indirizzo sostituire quello vecchio.",
        );
        return;
      }
      setRiparo(
        scrivi
          ? `Riparati ${corpo?.riscritti ?? 0} progetti, ${corpo?.link ?? 0} link corretti.`
          : `${corpo?.trovati ?? 0} progetti da riparare, ${corpo?.link ?? 0} link da correggere. Nessuna modifica fatta.`,
      );
    } catch {
      setRiparo("Non sono riuscito a interrogare il servizio.");
    } finally {
      setRiparando(false);
    }
  };

  const cerca = async () => {
    const id = progetto.trim();
    if (!id) return;
    setCaricando(true);
    setErrore(null);
    setFile(null);
    try {
      const risposta = await fetch(
        `/api/maintenance/project-assets?projectId=${encodeURIComponent(id)}`,
        { headers: adminKey ? { "x-admin-key": adminKey } : undefined },
      );
      const corpo = await risposta.json().catch(() => null);
      if (!risposta.ok) {
        setErrore(corpo?.error ?? `Risposta ${risposta.status}`);
        return;
      }
      if (corpo?.ok === false) {
        setErrore(
          corpo?.motivo === "manca-public-url"
            ? "Manca STORAGE_PUBLIC_URL. I file SONO nel bucket, ma senza un indirizzo pubblico nessuno può leggerli — né questo pannello né il browser di chi apre un progetto. È anche la ragione per cui le immagini spostate su R2 sono sparite. Imposta quella variabile su Vercel (il dominio pubblico del bucket) e riprova."
            : "Storage non configurato: mancano endpoint, bucket o chiavi. Le immagini non sono mai state spostate nel bucket e vanno cercate nell'originale.",
        );
        return;
      }
      setFile(Array.isArray(corpo?.file) ? corpo.file : []);
    } catch {
      setErrore("Non sono riuscito a interrogare il bucket.");
    } finally {
      setCaricando(false);
    }
  };

  return (
    <AdminBlocco
      testId="admin-recovery"
      titolo="Immagini di un progetto"
      sottotitolo="Ritrova nel bucket le foto di un livello rimasto vuoto."
    >
      <p className="mt-1.5 max-w-3xl text-[14px] leading-6 text-adm-muted">
        Se in un progetto è rimasto un livello vuoto dove c&apos;era una foto, il
        file <b>non è perso</b>: è nel bucket. Incolla l&apos;indirizzo del
        progetto — è la parte finale del link dell&apos;editor, dopo{" "}
        <code className="rounded bg-adm-surface-2 px-1">/editor/</code> — e qui sotto
        compaiono tutte le sue immagini, da scaricare e rimettere nel disegno.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          type="text"
          data-testid="admin-recovery-input"
          value={progetto}
          onChange={(e) => setProgetto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void cerca();
            }
          }}
          placeholder="65e87b0d-a0f3-41fa-a984-1f752af3cde6"
          // 16px e non 13,5 (2/8): sotto i 16 Safari su iPhone INGRANDISCE la
          // pagina appena tocchi il campo, e con la pagina ingrandita torna lo
          // scorrimento laterale che questa release ha appena tolto. Un campo
          // di testo piccolo si paga sull'intera schermata, non solo sul campo.
          className="h-11 w-full max-w-[420px] rounded-lg border border-adm-bordo px-3 font-mono text-[16px] outline-none focus:border-adm-accento-testo"
        />
        <button
          type="button"
          data-testid="admin-recovery-search"
          onClick={() => void cerca()}
          disabled={caricando || !progetto.trim()}
          className="flex h-11 items-center gap-1.5 rounded-lg bg-adm-accento px-4 text-[14px] font-semibold text-adm-su-accento transition hover:bg-adm-accento disabled:opacity-50"
        >
          {caricando ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Search className="size-4" />
          )}
          Cerca le immagini
        </button>
        <button
          type="button"
          data-testid="admin-relink-run"
          onClick={() => void rimettiTutto(true)}
          disabled={rimettendo || !progetto.trim()}
          className="flex h-11 items-center gap-1.5 rounded-lg bg-adm-ok-pieno px-4 text-[14px] font-semibold text-adm-su-accento transition hover:bg-adm-ok-pieno disabled:opacity-50"
        >
          {rimettendo ? <Loader2 className="size-4 animate-spin" /> : null}
          Rimetti le immagini da solo
        </button>
        <button
          type="button"
          data-testid="admin-diagnose"
          onClick={() => void diagnostica()}
          disabled={!progetto.trim()}
          className="flex h-11 items-center gap-1.5 rounded-lg border border-adm-bordo bg-adm-surface px-3 text-[13.5px] font-semibold text-adm-muted transition hover:bg-adm-surface-2 disabled:opacity-50"
        >
          Che forma hanno i suoi indirizzi
        </button>
      </div>

      {/* ── I LINK VECCHI ──────────────────────────────────────────────────
          Le immagini spostate quando mancava l'indirizzo pubblico puntano
          all'endpoint API, che al browser risponde 401. Qui si correggono.
          «Conta soltanto» prima, sempre: una riscrittura che parte senza che
          nessuno l'abbia guardata e' esattamente il guasto del 28/7. */}
      <div className="mt-5 rounded-xl border border-adm-bordo bg-adm-surface-2 p-4">
        <p className="flex items-center gap-2 text-[14.5px] font-semibold text-adm-fg">
          <Link2 className="size-4 text-adm-accento-testo" />
          Link vecchi delle immagini
        </p>
        <p className="mt-1 max-w-3xl text-[13.5px] leading-6 text-adm-muted">
          Le immagini spostate nel bucket <b>prima</b> che l&apos;indirizzo
          pubblico fosse impostato puntano a un indirizzo che il browser non può
          aprire. Qui si sostituisce con quello giusto. Guarda sempre prima con
          «Conta soltanto».
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="admin-fix-urls-count"
            onClick={() => void ripara(false)}
            disabled={riparando}
            className="flex h-11 items-center gap-1.5 rounded-lg border border-adm-bordo bg-adm-surface px-3 text-[13.5px] font-semibold text-adm-muted transition hover:bg-adm-surface-2 disabled:opacity-50"
          >
            {riparando ? <Loader2 className="size-4 animate-spin" /> : null}
            Conta soltanto
          </button>
          <button
            type="button"
            data-testid="admin-fix-urls-run"
            onClick={() => void ripara(true)}
            disabled={riparando}
            className="flex h-11 items-center gap-1.5 rounded-lg bg-adm-accento px-3.5 text-[13.5px] font-semibold text-adm-su-accento transition hover:bg-adm-accento disabled:opacity-50"
          >
            <Play className="size-4" />
            Ripara i link
          </button>
        </div>
        {riparo && (
          <p
            data-testid="admin-fix-urls-result"
            className="mt-3 rounded-lg bg-adm-surface px-3 py-2 text-[13.5px] text-adm-fg ring-1 ring-adm-bordo"
          >
            {riparo}
          </p>
        )}
      </div>

      {/* ── LE IMMAGINI GIA' PERSE ──────────────────────────────────────── */}
      <div className="mt-4 rounded-xl border border-adm-bordo bg-adm-surface-2 p-4">
        <p className="text-[14.5px] font-semibold text-adm-fg">
          Immagini azzerate
        </p>
        <p className="mt-1 max-w-3xl text-[13.5px] leading-6 text-adm-muted">
          Quelle che la riparazione dei link <b>non</b> può recuperare: nel
          progetto non è rimasto nessun indirizzo da correggere. Il file è nel
          bucket, ma va rimesso a mano nel disegno.
        </p>
        <button
          type="button"
          data-testid="admin-empty-images"
          onClick={() => void contaVuote()}
          disabled={contando}
          className="mt-3 flex h-11 items-center gap-1.5 rounded-lg border border-adm-bordo bg-adm-surface px-3 text-[13.5px] font-semibold text-adm-muted transition hover:bg-adm-surface-2 disabled:opacity-50"
        >
          {contando ? <Loader2 className="size-4 animate-spin" /> : null}
          Conta le immagini azzerate
        </button>
        {vuote && (
          <div data-testid="admin-empty-result" className="mt-3">
            <p className="text-[13.5px] font-semibold text-adm-fg">
              {vuote.immagini} immagini da rimettere, in {vuote.progetti} progetti
            </p>
            <ul className="mt-2 space-y-1">
              {vuote.elenco.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg bg-adm-surface px-3 py-1.5 text-[13px] ring-1 ring-adm-bordo"
                >
                  <span className="font-medium text-adm-fg">{p.nome}</span>
                  <span className="text-adm-muted">
                    {p.quante} {p.quante === 1 ? "immagine" : "immagini"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setProgetto(p.id)}
                    className="ml-auto rounded-md px-2 py-0.5 text-[12.5px] font-semibold text-adm-accento-testo transition hover:bg-adm-accento-soft"
                  >
                    Cerca le sue immagini
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {rimesse && (
        <p
          data-testid="admin-relink-result"
          className="mt-3 rounded-lg bg-adm-ok-soft px-3 py-2 text-[13.5px] text-adm-ok"
        >
          {rimesse}
        </p>
      )}

      {forme && (
        <div
          data-testid="admin-diagnose-result"
          className="mt-3 rounded-lg bg-adm-surface px-3 py-2 text-[13px] ring-1 ring-adm-bordo"
        >
          {Object.keys(forme).length === 0 ? (
            <span className="text-adm-muted">Nessuna forma riconosciuta.</span>
          ) : (
            <ul className="space-y-0.5">
              {Object.entries(forme).map(([nome, quante]) => (
                <li key={nome} className="flex justify-between gap-4">
                  <span className="text-adm-muted">{nome}</span>
                  <span className="font-semibold tabular-nums text-adm-fg">
                    {quante}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {errore && (
        <p
          data-testid="admin-recovery-error"
          className="mt-3 rounded-lg bg-adm-allerta-soft px-3 py-2 text-[13.5px] text-adm-allerta"
        >
          {errore}
        </p>
      )}

      {file && file.length === 0 && (
        <p
          data-testid="admin-recovery-empty"
          className="mt-3 rounded-lg bg-adm-surface-2 px-3 py-2 text-[13.5px] text-adm-muted"
        >
          Nessuna immagine nel bucket per questo progetto. Vuol dire che le sue
          foto non erano mai state spostate fuori dal database: in quel caso il
          file va ripreso dall&apos;originale sul tuo computer.
        </p>
      )}

      {file && file.length > 0 && (
        <>
          <p className="mt-4 text-[13.5px] font-semibold text-adm-muted">
            {file.length} immagini trovate
          </p>
          <div
            data-testid="admin-recovery-list"
            className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6"
          >
            {file.map((f) => (
              <a
                key={f.key}
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                download
                data-testid="admin-recovery-file"
                className="group flex flex-col gap-1.5 rounded-xl border border-adm-bordo p-1.5 transition hover:border-adm-accento-testo hover:shadow-sm"
              >
                <span className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-[#f5f6fa]">
                  {/* `ThumbImg` e non un `<img>` nuovo: la soppressione della
                      regola ESLint vive in UN posto solo, e il budget bloccante
                      conta quante ce ne sono. Aggiungerne una seconda per la
                      stessa ragione sarebbe il modo di farle diventare venti. */}
                  <ThumbImg
                    src={f.url}
                    alt=""
                    className="max-h-full max-w-full object-contain"
                  />
                </span>
                <span className="flex items-center gap-1 truncate text-[12.5px] text-adm-muted">
                  <Download className="size-3.5 shrink-0" />
                  Scarica
                </span>
              </a>
            ))}
          </div>
        </>
      )}
    </AdminBlocco>
  );
};
