"use client";

// Ultima rete di sicurezza: errori nel layout radice (dove error.tsx non
// arriva). Deve rendere <html>/<body> da sola — niente provider, niente i18n.
// Stessa auto-guarigione per i chunk vecchi dopo un deploy.

import { useEffect } from "react";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error("[Immaginia] errore radice:", error);
    const s = `${(error as any)?.name ?? ""} ${(error as any)?.message ?? ""}`;
    if (/ChunkLoadError|Loading chunk|dynamically imported module/i.test(s)) {
      const last = Number(sessionStorage.getItem("imm-chunk-reload") || 0);
      if (Date.now() - last > 30_000) {
        sessionStorage.setItem("imm-chunk-reload", String(Date.now()));
        window.location.reload();
      }
    }
  }, [error]);

  return (
    <html lang="it">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif" }}>
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(135deg,#f5f3ff,#ffffff,#f0f9ff)",
            padding: 24,
            textAlign: "center",
          }}
        >
          <div style={{ maxWidth: 420 }}>
            <div style={{ fontSize: 56 }}>🎨</div>
            <h1 style={{ fontSize: 22, color: "#1e293b", margin: "16px 0 8px" }}>
              Ops, qualcosa è andato storto
            </h1>
            <p style={{ color: "#64748b", fontSize: 14, lineHeight: 1.6 }}>
              Ricarica la pagina: di solito basta quello.
              <br />
              <span style={{ opacity: 0.7 }}>A reload usually fixes it.</span>
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                marginTop: 16,
                padding: "12px 22px",
                borderRadius: 12,
                border: "none",
                background: "#7c3aed",
                color: "#fff",
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Ricarica la pagina
            </button>
            {error?.digest ? (
              <p style={{ fontSize: 11, color: "#cbd5e1", fontFamily: "monospace" }}>
                codice: {error.digest}
              </p>
            ) : null}
          </div>
        </div>
      </body>
    </html>
  );
}
