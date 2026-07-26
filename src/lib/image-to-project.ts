// ─────────────────────────────────────────────────────────────────────────────
// DA UN'IMMAGINE GENERATA A UN PROGETTO APRIBILE (26/7, punto 1 della coda).
//
// «Apri nell'editor» era il passo che mancava: si generava un'immagine, si
// scaricava, e poi bisognava creare un progetto e ricaricarla a mano. Tre gesti
// per una cosa che è una sola intenzione.
//
// Qui si costruisce il JSON Fabric di un progetto nuovo con l'immagine come
// contenuto. È **puro**: entra un data URL e una misura, esce l'oggetto da
// mandare a `POST /api/projects`. Nessun canvas, nessun browser, quindi si
// verifica per intero.
//
// Il rettangolo di sfondo con `name: "clip"` non è un dettaglio: l'editor lo usa
// come area della pagina, e un progetto senza quello si apre senza confini
// visibili. È il genere di cosa che si scopre solo provando, e che una volta
// scoperta va scritta.
// ─────────────────────────────────────────────────────────────────────────────

export interface ProjectDraft {
  name: string;
  json: string;
  width: number;
  height: number;
}

/**
 * Il nome del progetto, ricavato dal testo della generazione.
 *
 * Si taglia a 40 caratteri **su un confine di parola** quando si può: «un faro
 * sulla scogliera al…» si legge, «un faro sulla scoglie…» sembra un errore.
 */
export const projectNameFromPrompt = (prompt: string, max = 40): string => {
  const piatto = prompt.replace(/\s+/g, " ").trim();
  if (!piatto) return "Immagine generata";
  if (piatto.length <= max) return piatto;
  const tagliato = piatto.slice(0, max);
  const spazio = tagliato.lastIndexOf(" ");
  return `${spazio > max * 0.6 ? tagliato.slice(0, spazio) : tagliato}…`;
};

export const buildImageProject = ({
  dataUrl,
  width,
  height,
  prompt,
}: {
  dataUrl: string;
  width: number;
  height: number;
  prompt: string;
}): ProjectDraft => {
  const json = {
    version: "5.3.0",
    objects: [
      {
        // L'area della pagina: l'editor la riconosce dal nome «clip».
        type: "rect",
        name: "clip",
        left: 0,
        top: 0,
        width,
        height,
        fill: "#ffffff",
        selectable: false,
        hasControls: false,
      },
      {
        type: "image",
        src: dataUrl,
        left: 0,
        top: 0,
        width,
        height,
        // L'immagine nasce alla misura della pagina: chi apre vuole vedere il
        // suo lavoro, non cercarlo fuori dallo schermo.
        scaleX: 1,
        scaleY: 1,
        crossOrigin: "anonymous",
      },
    ],
  };

  return {
    name: projectNameFromPrompt(prompt),
    json: JSON.stringify(json),
    width,
    height,
  };
};
