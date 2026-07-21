import { useEvent } from "react-use";

interface UseWindowEventsOptions {
  /** true se ci sono modifiche non ancora CONFERMATE dal server */
  isDirty?: () => boolean;
  /** fa partire SUBITO il salvataggio in coda (flush del debounce) */
  flush?: () => void;
}

// ── Avviso di uscita SOLO quando serve (21/7, segnalazione di Marco) ────────
// Prima l'handler era incondizionato: il browser mostrava "le modifiche
// potrebbero non essere salvate" a OGNI ricarica, anche a lavoro
// completamente salvato — un falso allarme che spaventa. Ora:
//   · se c'è un salvataggio in coda lo facciamo PARTIRE subito (flush), così
//     anche restando sulla pagina il lavoro si salva;
//   · l'avviso compare SOLO se esistono modifiche non ancora confermate dal
//     server (in coda o in volo). Lavoro salvato → nessuna finestra.
export const useWindowEvents = ({
  isDirty,
  flush,
}: UseWindowEventsOptions = {}) => {
  useEvent("beforeunload", (event: BeforeUnloadEvent) => {
    flush?.();
    // senza informazioni sul salvataggio: prudenza (vecchio comportamento)
    const dirty = isDirty ? isDirty() : true;
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = "Are you sure you want to leave?";
  });
};
