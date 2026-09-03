import { Suspense } from "react";

import { OspiteClient } from "./ospite-client";

// VOCE 248 — l'editor dell'ospite. Il gettone sta nell'indirizzo, come per la
// revisione: la pagina non sa niente finche' il server non ha detto la sua.
export default function OspitePage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center bg-muted">…</main>}>
      <OspiteClient />
    </Suspense>
  );
}
