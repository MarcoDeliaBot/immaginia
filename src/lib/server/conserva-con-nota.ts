// ─────────────────────────────────────────────────────────────────────────────
// CONSERVARE, E PRENDERE NOTA SE NON RIESCE (voce 131).
//
// ── PERCHE' STA QUI E NON IN `ai.ts` ──
// Le due porte che conservano un'immagine generata — la consegna e la riprova —
// devono comportarsi allo stesso modo: stesso salvataggio, stessa nota, stessa
// regola per cui la nota non puo' cambiare l'esito. Finche' il corpo stava
// dentro `ai.ts`, la riprova poteva solo copiarlo, e due copie divergono al
// primo difetto corretto in una sola.
//
// ⚠️ NON SOLLEVA MAI. Chi chiama ha gia' in mano un'immagine riuscita:
// qualunque cosa vada storta nel conservarla, quella immagine si consegna
// comunque.
// ─────────────────────────────────────────────────────────────────────────────
import {
  conEsitoIntatto,
  motivoDaErrore,
  type EsitoConservazione,
} from "@/lib/conservazione-generata";

export interface RichiestaConservazione {
  readonly dati: Buffer;
  readonly contentType: string;
  readonly prompt: string;
  readonly misura: { readonly width: number; readonly height: number };
  readonly chiave: string;
}

export const conservaConNota = async (
  userId: string | null | undefined,
  richiesta: RichiestaConservazione,
  tentativo: "primo" | "riprova",
): Promise<EsitoConservazione> => {
  if (!userId) return { stato: "non-autorizzata" };
  let esito: EsitoConservazione;
  try {
    const { salvaImmagineGenerata } = await import("@/lib/server/immagini-generate");
    esito = await salvaImmagineGenerata(
      String(userId),
      richiesta.chiave,
      richiesta.dati,
      richiesta.contentType,
      richiesta.prompt,
      richiesta.misura.width,
      richiesta.misura.height,
    );
  } catch (errore) {
    // Non dovrebbe arrivarci niente — quella funzione ha gia' il suo `catch` —
    // ma un errore mangiato qui tornerebbe a essere il silenzio di prima.
    console.error("[immagini] conservazione non riuscita", errore);
    esito = { stato: "fallita", motivo: motivoDaErrore(errore) };
  }
  if (esito.stato !== "fallita") return esito;
  // ⚠️ Si ASPETTA la scrittura invece di lasciarla per strada: su Vercel la
  // funzione muore con la risposta, e una nota presa dopo non e' una nota.
  //
  // ⚠️ MA DENTRO `conEsitoIntatto`: l'`import()` carica `@/db/drizzle`, che
  // SOLLEVA DURANTE IL CARICAMENTO quando `DATABASE_URL` c'e' ma e' vuota. In
  // quello stato ogni generazione riuscita tornava 500 e l'immagine gia' pagata
  // andava persa. Vedi `tests/conservazione-nota-non-rompe.test.ts`.
  const fallita = esito;
  return conEsitoIntatto(fallita, async () => {
    const { registraConservazioneFallita } = await import(
      "@/lib/server/conservazione-telemetria"
    );
    await registraConservazioneFallita({
      userId: String(userId),
      motivo: fallita.motivo,
      tentativo,
    });
  });
};
