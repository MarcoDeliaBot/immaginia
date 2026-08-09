// ─────────────────────────────────────────────────────────────────────────────
// L'IDENTIFICATIVO GOOGLE ANALYTICS, DAL PANNELLO (3/8, voce 31).
//
// Solo superuser, come per l'SMTP e per la stessa ragione: chi può cambiare
// questo campo decide dove finiscono i dati di navigazione di tutti quelli che
// hanno acconsentito. Non è una preferenza di visualizzazione.
//
// ⚠️ SI VALIDA LA FORMA, e non è pignoleria: un identificativo sbagliato non
// dà nessun errore visibile — il tag si carica, i dati partono, e non arrivano
// da nessuna parte. Ci si accorge settimane dopo, guardando un cruscotto
// vuoto. Il formato di GA4 è `G-` seguito da lettere e cifre maiuscole.
// La stringa vuota è ammessa apposta: è il modo di SPEGNERE la misurazione.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import { adminAuthUserId, allowAdminSuper, type AdminVariables } from "@/lib/server/admin-auth";
import { idGaConfigurato, leggiIdGaSalvato, salvaIdGa } from "@/lib/server/misura-store";

export const FORMA_GA = /^G-[A-Z0-9]{6,}$/;

const corpo = z.object({
  gaId: z
    .string()
    .trim()
    .max(40)
    .refine((v) => v === "" || FORMA_GA.test(v), {
      message: "L'identificativo GA4 ha la forma G-XXXXXXXXXX. Lascia vuoto per spegnere la misurazione.",
    }),
});

const app = new Hono<{ Variables: AdminVariables }>()
  .get("/", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const salvato = await leggiIdGaSalvato();
    // ⚠️ IL CAMPO VUOTO NON VUOL DIRE «SPENTO», E FINO A OGGI IL PANNELLO LO
    // FACEVA CREDERE (9/8, chiesto da Marco). Se nessuno ha mai salvato niente
    // vale l'ordine di precedenza: variabile d'ambiente, poi l'identificativo
    // predefinito scritto nel codice. Misurato lo stesso giorno: la home di
    // produzione caricava `G-3MP3BQ7QTF` — il predefinito — mentre questo campo
    // era vuoto. Chi guardava il pannello concludeva «la misurazione e' spenta»
    // e stava guardando un sito che misurava. Qui si risponde anche a «quale
    // identificativo sta usando il sito ADESSO, e da dove viene».
    const inUso = idGaConfigurato(salvato);
    return c.json({
      ok: true,
      gaId: salvato ?? "",
      maiImpostato: salvato === null,
      inUso: inUso ?? "",
      origine: salvato !== null ? "pannello" : process.env.NEXT_PUBLIC_GA_ID?.trim() ? "ambiente" : "predefinito",
    });
  })
  .post("/", zValidator("json", corpo), async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const { gaId } = c.req.valid("json");
    const chi = adminAuthUserId(c.get("authUser")) ?? null;
    const ok = await salvaIdGa(gaId, chi);
    if (!ok) return c.json({ ok: false, error: "Il salvataggio non è riuscito." }, 500);
    // ⚠️ Il sito legge questo valore dalla cache pubblica (cinque minuti):
    // dirlo qui evita la domanda «l'ho salvato e non cambia niente».
    return c.json({
      ok: true,
      gaId,
      nota: gaId
        ? "Salvato. Sul sito diventa effettivo entro cinque minuti."
        : "Misurazione spenta. Entro cinque minuti nessuna pagina caricherà più Google Analytics.",
    });
  });

export default app;
