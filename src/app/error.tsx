"use client";

// ─────────────────────────────────────────────────────────────────────────────
// BARRIERA D'ERRORE dell'app (18/7, dopo lo screenshot di Marco con la pagina
// bianca "Application error"). Due compiti:
// 1. CHUNK VECCHI (scheda aperta prima di un deploy → i vecchi file JS non
//    esistono più): auto-ricarica UNA volta ogni 30s → si guarisce da sola.
// 2. Qualsiasi altro errore: pagina di cortesia in italiano/inglese con
//    "Ricarica" e "Torna alla dashboard" + codice errore per il supporto.
// Testo statico bilingue di proposito: qui i provider (i18n) possono essere
// proprio la cosa che si è rotta.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect } from "react";

const isStaleChunk = (error: unknown) => {
  const s = `${(error as any)?.name ?? ""} ${(error as any)?.message ?? ""}`;
  return /ChunkLoadError|Loading chunk|dynamically imported module|import\(\) failed|text\/html.*module/i.test(s);
};

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error("[Immaginia] errore catturato:", error);
    if (isStaleChunk(error)) {
      const last = Number(sessionStorage.getItem("imm-chunk-reload") || 0);
      if (Date.now() - last > 30_000) {
        sessionStorage.setItem("imm-chunk-reload", String(Date.now()));
        window.location.reload();
      }
    }
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-white to-sky-50 p-6">
      <div className="max-w-md w-full text-center space-y-5">
        <div className="text-6xl">🎨</div>
        <h1 className="text-2xl font-semibold text-slate-800">
          Ops, qualcosa è andato storto
        </h1>
        <p className="text-slate-500 text-sm leading-relaxed">
          Un pezzo dell&apos;editor non si è caricato. Di solito basta
          ricaricare la pagina.
          <br />
          <span className="opacity-70">
            Something broke on this page — a reload usually fixes it.
          </span>
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => window.location.reload()}
            className="px-5 h-11 rounded-xl bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 transition"
          >
            Ricarica la pagina
          </button>
          <button
            onClick={() => (window.location.href = "/dashboard")}
            className="px-5 h-11 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Torna alla dashboard
          </button>
        </div>
        <button
          onClick={() => reset()}
          className="text-xs text-slate-400 underline underline-offset-2 hover:text-slate-600"
        >
          Riprova senza ricaricare
        </button>
        {error?.digest ? (
          <p className="text-[13px] text-slate-300 font-mono">
            codice: {error.digest}
          </p>
        ) : null}
      </div>
    </div>
  );
}
