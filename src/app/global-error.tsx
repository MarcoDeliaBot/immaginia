"use client";

import { useEffect } from "react";

// Ultima rete di sicurezza: viene usata quando a fallire è persino il layout
// radice, quindi non può dipendere da provider, componenti UI o dizionari i18n.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const italian =
    typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("it");

  useEffect(() => {
    console.error("[Immaginia] errore radice:", error);
    const value = `${error.name ?? ""} ${error.message ?? ""}`;
    if (/ChunkLoadError|Loading chunk|dynamically imported module/i.test(value)) {
      const last = Number(sessionStorage.getItem("imm-chunk-reload") || 0);
      if (Date.now() - last > 30_000) {
        sessionStorage.setItem("imm-chunk-reload", String(Date.now()));
        window.location.reload();
      }
    }
  }, [error]);

  return (
    <html lang={italian ? "it" : "en"}>
      <body style={{ margin: 0, fontFamily: "Arial, sans-serif", background: "#f8fafc" }}>
        <main
          data-testid="global-error-boundary"
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: 24,
            boxSizing: "border-box",
          }}
        >
          <section
            style={{
              width: "100%",
              maxWidth: 520,
              borderRadius: 24,
              background: "white",
              boxShadow: "0 24px 70px rgba(15,23,42,.16)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "30px 32px",
                color: "white",
                background: "linear-gradient(120deg,#7c3aed,#c026d3,#f97316)",
              }}
            >
              <div style={{ fontSize: 30, marginBottom: 12 }} aria-hidden="true">✦</div>
              <h1 style={{ margin: 0, fontSize: 26 }}>
                {italian ? "Immaginia si è fermata" : "Immaginia has stopped"}
              </h1>
              <p style={{ margin: "10px 0 0", lineHeight: 1.55, opacity: 0.9 }}>
                {italian
                  ? "Il tuo browser e i tuoi file non sono stati modificati. Puoi riprovare o tornare alla pagina iniziale."
                  : "Your browser and files were not changed. You can try again or return to the home page."}
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: 32 }}>
              <button
                type="button"
                onClick={reset}
                style={{
                  minHeight: 44,
                  border: 0,
                  borderRadius: 12,
                  padding: "0 20px",
                  background: "#7c3aed",
                  color: "white",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {italian ? "Riprova" : "Try again"}
              </button>
              {/* Un normale link è intenzionale: questa UI deve funzionare
                  anche se router/provider Next sono la parte guasta. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a
                href="/"
                style={{
                  minHeight: 42,
                  display: "inline-flex",
                  alignItems: "center",
                  border: "1px solid #cbd5e1",
                  borderRadius: 12,
                  padding: "0 20px",
                  color: "#334155",
                  fontWeight: 700,
                  textDecoration: "none",
                }}
              >
                {italian ? "Pagina iniziale" : "Home page"}
              </a>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
