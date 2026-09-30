"use client";

// ─────────────────────────────────────────────────────────────────────────────
// L'AVVISO MINIMO DELLE DUE SCHEDE (voce 120, lettera 425 — decisione di
// Marco del 18/9: «sì all'avviso, versione MINIMA»).
//
// Il server già difende il progetto col 409; il client fino a oggi lo chiudeva
// con un ritentativo automatico: chi lavorava nell'altra scheda non lo avrebbe
// saputo MAI. Da oggi il ritentativo silenzioso muore: al suo posto si apre
// QUESTO avviso — due azioni, niente fusione, niente diff.
//
// La forma è un negozio di promesse: il salvataggio fa `await
// chiediAvvisoDueSchede()` e resta in sospeso finché la persona non sceglie.
// «Ricarica» ricarica la pagina dal server (quello che c'era in questa scheda
// si perde: lo dice l'avviso). «Salva comunque» risolve e il ritentativo
// riparte UNA volta, voluto: quella scheda vince.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";

import { t } from "@/lib/i18n";

export type SceltaDueSchede = "ricarica" | "salva-comunque";

let risoluzione: ((scelta: SceltaDueSchede) => void) | null = null;
let promessaAperta: Promise<SceltaDueSchede> | null = null;
const ascoltatori = new Set<(aperto: boolean) => void>();

/** C'è una scelta ancora pendente? Lo chiede chi si rimonta nel mezzo (il
 *  remount dell'editor non deve far sparire l'avviso aperto). */
export const sceltaInSospeso = (): boolean => promessaAperta !== null;

/** Apre l'avviso e torna la scelta di chi lo legge. Finché non sceglie, il
 *  salvataggio in attesa resta fermo (niente retry, niente scrittura). Se un
 *  secondo salvataggio incontra lo stesso conflitto mentre l'avviso è aperto,
 *  si aggancia alla STESSA promessa: una scelta sola decide per tutti. */
export const chiediAvvisoDueSchede = (): Promise<SceltaDueSchede> => {
  if (promessaAperta) return promessaAperta;
  promessaAperta = new Promise<SceltaDueSchede>((risolvi) => {
    risoluzione = (scelta) => {
      promessaAperta = null;
      risoluzione = null;
      ascoltatori.forEach((avvisa) => avvisa(false));
      risolvi(scelta);
    };
    ascoltatori.forEach((avvisa) => avvisa(true));
  });
  return promessaAperta;
};

/** La scelta fatta da chi legge l'avviso (esportata per la prova). */
export const decidi = (scelta: SceltaDueSchede): void => {
  risoluzione?.(scelta);
};

export const AvvisoDueSchede = (): null | import("react").ReactElement => {
  // Lo stato iniziale arriva dal negozio: se il gancio si rimonta nel mezzo
  // di una scelta pendente, l'avviso torna sullo schermo com'era.
  const [aperto, setAperto] = useState(sceltaInSospeso());
  console.error("[425-conflitto] render avviso, aperto=" + aperto + ", iscritti=" + ascoltatori.size);
  useEffect(() => {
    const ascolta = (visibile: boolean) => setAperto(visibile);
    ascoltatori.add(ascolta);
    console.error("[425-conflitto] avviso montato, iscritti=" + ascoltatori.size + ", inSospeso=" + sceltaInSospeso());
    return () => {
      ascoltatori.delete(ascolta);
      console.error("[425-spiamount] SMONTATO");
    };
  }, []);
  if (!aperto) return null;
  return (
    <div
      data-testid="avviso-due-schede"
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="avviso-due-schede-titolo"
    >
      <div className="w-full max-w-[460px] rounded-[14px] border border-border bg-card p-5 shadow-xl">
        <p
          id="avviso-due-schede-titolo"
          data-testid="avviso-due-schede-messaggio"
          className="text-[15px] font-semibold text-foreground"
        >
          {t("editor.avvisoDueSchede.messaggio")}
        </p>
        <p className="mt-2 text-nota text-muted-foreground">
          {t("editor.avvisoDueSchede.ricaricaNota")}
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            data-testid="avviso-due-schede-ricarica"
            onClick={() => decidi("ricarica")}
            className="h-10 rounded-[10px] bg-primary text-nota font-semibold text-primary-foreground transition hover:bg-violet-500"
          >
            {t("editor.avvisoDueSchede.ricarica")}
          </button>
          <button
            type="button"
            data-testid="avviso-due-schede-salva"
            onClick={() => decidi("salva-comunque")}
            className="h-10 rounded-[10px] border border-border bg-card text-nota font-semibold text-foreground transition hover:bg-muted"
          >
            {t("editor.avvisoDueSchede.salvaComunque")}
          </button>
        </div>
      </div>
    </div>
  );
};
