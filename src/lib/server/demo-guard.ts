import type { Context, Next } from "hono";

import {
  ID_PROGETTO_DEMO,
  campoDaGuardareNelCorpo,
  corpoNominaLaDemo,
  scritturaSulProgettoDemo,
} from "@/lib/demo";

// ─────────────────────────────────────────────────────────────────────────────
// IL SERVER RIFIUTA L'ID RISERVATO, E LO DICE (voce 105)
//
// ── IL DIFETTO CHE CHIUDE ──
// Prima di oggi `/api/projects/demo` rifiutava già, ma **per caso**: il PATCH
// cercava una riga con `id = 'demo'` appartenente a chi chiedeva, non la
// trovava, e restituiva 401. Cioè la protezione era un effetto collaterale del
// fatto che quella riga non esiste. Il giorno che esistesse — una migrazione,
// un seed, una riga scritta a mano per provare qualcosa — il rifiuto sparirebbe
// senza che nessuno abbia cambiato una regola.
//
// Nascondere i pulsanti nella demo chiude la porta che si vede. Questo chiude
// quella che non si vede: `curl -X PATCH /api/projects/demo` con una sessione
// vera in tasca.
//
// ── ⚠️ QUANTO È LARGA, E PERCHÉ NON DI PIÙ ──
// Guarda **solo** le mutazioni, e **solo** dove quel segmento è per forza un id
// di progetto. La prima stesura rifiutava `demo` ovunque sotto `/api`: sarebbe
// bastata una bacheca, un kit di marchio, una cartella, un planner, un ticket o
// una voce di roadmap chiamati `demo` per prendersi un 403 su dati veri. Il
// perché per esteso, con l'elenco delle sette rotte che ci sarebbero cadute,
// sta in `lib/demo.ts`.
//
// ── ⚠️ PERCHÉ 403 E NON 401 ──
// 401 vuol dire «non so chi sei». Qui invece lo sappiamo benissimo e non
// cambia niente: questo id **non è di nessuno**, e non lo diventa facendo
// l'accesso. Rispondere 401 manderebbe un client a rifare il login per un
// problema che il login non risolve — lo stesso errore di lettura che il PATCH
// dei progetti aveva già dovuto correggere fra 401 e 409.
//
// ── PERCHÉ SI SCRIVE NEL LOG ──
// Un rifiuto muto conta zero tentativi. Se qualcuno prova davvero a scrivere
// sul progetto demo — un nostro difetto che rimette in piedi la vecchia coda di
// salvataggio, o qualcuno che ci prova a mano — deve restare una riga da
// leggere, altrimenti «nessuno ci prova» e «non lo stiamo guardando» hanno lo
// stesso aspetto.
// ─────────────────────────────────────────────────────────────────────────────

const rifiuto = (c: Context, dove: string) => {
  console.warn(
    `[demo] rifiutata scrittura ${c.req.method} ${dove}: «${ID_PROGETTO_DEMO}» è un id riservato e non è un progetto`,
  );
  return c.json(
    {
      error: "demo-riservato",
      // Il corpo lo legge anche una persona con un terminale aperto: uno stato
      // numerico da solo non ha mai spiegato niente a nessuno.
      message:
        "Il progetto della demo non esiste e non si conserva. Per salvare, condividere o esportare serve un account.",
    },
    403,
  );
};

export const guardiaProgettoDemo = async (c: Context, next: Next) => {
  const percorso = new URL(c.req.url).pathname;

  if (scritturaSulProgettoDemo(c.req.method, percorso)) {
    return rifiuto(c, percorso);
  }

  // ⚠️ IL CORPO SI LEGGE SOLO DOVE PUÒ CONTENERLO. Leggerlo su ogni richiesta
  // vorrebbe dire deserializzare un JSON per ogni chiamata dell'applicazione,
  // comprese quelle che caricano un'immagine da dieci megabyte.
  const campo = campoDaGuardareNelCorpo(c.req.method, percorso);
  if (campo) {
    // ⚠️ SI LEGGE UNA COPIA DELLA REQUEST. `c.req.json()` sembrava riusabile
    // nei test diretti di Hono, ma nell'adattatore Next lasciava il corpo
    // «disturbed or locked»: la rotta autenticata successiva rispondeva 500
    // prima ancora di poter dire 401. Il clone conserva intatto il flusso
    // originale per autenticazione e `zValidator`.
    // Un corpo che non è JSON (multipart, vuoto) non è un errore: non contiene
    // un `projectId`, quindi non riguarda questa guardia.
    const corpo = await c.req.raw.clone().json().catch(() => null);
    if (corpoNominaLaDemo(corpo, campo)) {
      return rifiuto(c, `${percorso} (corpo → ${campo})`);
    }
  }

  return next();
};
