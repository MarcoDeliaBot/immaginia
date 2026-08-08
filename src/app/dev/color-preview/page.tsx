"use client";

// SOLO SVILUPPO: anteprima isolata del ColorPicker con la PIPETTA (EyeDropper),
// per testarne il cablaggio in sandbox. In produzione risponde 404.
import { notFound } from "next/navigation";
import { useState } from "react";

import { ColorPicker } from "@/features/editor/components/color-picker";
import { enEditor } from "@/lib/i18n/en-editor";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe dei pannelli dell'editor vivono fuori dal dizionario base
// (voce 82): chi le mostra le registra all'import, in modo sincrono — un
// caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enEditor);

export default function ColorPreview() {
  // Anche nelle build E2E (28/7): è la sola superficie in cui il selettore
  // colore si apre da solo, e serve a verificare che i colori del Brand Kit ci
  // arrivino davvero. Senza, quella verifica sarebbe una spunta compiacente.
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }
  const [value, setValue] = useState("rgba(0,0,0,1)");
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-xs mx-auto space-y-4">
        <div
          data-testid="current-value"
          className="h-10 rounded-lg border grid place-items-center text-[13px] font-mono"
          style={{ background: value, color: "#fff", mixBlendMode: "difference" }}
        >
          {value}
        </div>
        {/* onPickFromCanvas mock (#3b82f6) = fallback "pesca dal canvas" */}
        <ColorPicker
          value={value}
          onChange={setValue}
          onPickFromCanvas={async () => "#3b82f6"}
        />
      </div>
    </div>
  );
}
