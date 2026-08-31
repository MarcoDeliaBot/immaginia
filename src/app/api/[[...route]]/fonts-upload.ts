// ─────────────────────────────────────────────────────────────────────────────
// UPLOAD FONT (resto voce 138/140, PROMPT 5) — la rotta.
//
// multipart/form-data con `file` (il font) e `licenza=1` (la dichiarazione
// obbligatoria dell'utente). La validazione (magic number + 5 MB + estensione)
// sta in `lib/server/font-upload.ts`; il salvataggio usa la stessa
// infrastruttura storage delle immagini (scriviConTetto) e il file torna
// servito da /api/files/<chiave> — stessa origine, come le immagini.
//
// ── PRIVACY DEI FONT ── la chiave porta l'utente nel percorso: i TUOI font
// sono tuoi. Nessun elenco condiviso, nessun font admin.
//
// ── ⚠️ DEBITO 31/8 — LA PORTA È UNA SOLA ── alla prima fusione questa rotta
// chiamava `storage.put` direttamente: i font erano l'unica cosa che entrava
// su R2 senza contatore di quota, e la prova «in TUTTO src/ nessuno chiama
// put() fuori dalla guardia» l'ha preso. Ora la scrittura passa da
// `scriviConTetto` come tutte le altre: il font entra nella quota dell'utente,
// la chiave è derivata dal CONTENUTO (due volte lo stesso font = un oggetto,
// e un PUT tardivo non tocca un oggetto già confermato), e lo spazio esaurito
// torna 507 coi numeri — la stessa risposta di /api/upload.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";

import {
  contentTypeFont,
  riconosciFormato,
  TETTO_FONT_BYTES,
  validaUploadFont,
} from "@/lib/server/font-upload";
import { isStorageConfigured } from "@/lib/storage";
import { spazioDelPiano } from "@/features/storage/quota";
import {
  scriviConTetto,
  sha256Di,
  StorageBloccato,
} from "@/lib/server/storage-guard";
import { chiaveCaricamento } from "@/features/storage/prenotazione-logica";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";

const app = new Hono().post("/", verifyAuth(), async (c) => {
  const auth = c.get("authUser");
  const token = auth?.token;
  const me = token?.id;
  if (!me || !token) return c.json({ error: "Unauthorized" }, 401);

  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ error: "multipart-mancante" }, 400);
  }

  // La dichiarazione di licenza è OBBLIGATORIA: senza, nessun salvataggio.
  if (form.get("licenza") !== "1") {
    return c.json({ error: "licenza-mancante" }, 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return c.json({ error: "file-mancante" }, 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const esito = validaUploadFont(file.name, bytes);
  if (!esito.ok) {
    // Il motivo è nominato: «magic» dice che il file non è un font anche se
    // l'estensione lo dice — è la parte che serve a chi ha sbagliato file.
    return c.json({ error: `font-${esito.motivo}` }, 415);
  }

  if (!isStorageConfigured()) return c.json({ error: "storage-non-configurato" }, 503);

  const dati = Buffer.from(bytes);
  const chiave = chiaveCaricamento(me, sha256Di(dati), esito.formato);
  try {
    const quota = spazioDelPiano(
      await pianoPerLeQuote(me, token.email as string | undefined),
    );
    await scriviConTetto({
      chiave,
      userId: me,
      dati,
      contentType: contentTypeFont(esito.formato),
      quotaUtente: quota,
    });
  } catch (errore) {
    if (errore instanceof StorageBloccato) {
      // Stessa risposta di /api/upload: causa E numeri, così «spazio esaurito»
      // si legge come un limite e non come un guasto.
      return c.json(
        {
          error: errore.motivo === "utente" ? "spazio-esaurito" : "storage-bloccato",
          motivo: errore.motivo,
          messaggio: errore.message,
          usato: errore.usato,
          totale: errore.quota,
        },
        507,
      );
    }
    return c.json({ error: "storage-non-disponibile" }, 503);
  }

  return c.json({
    ok: true,
    url: `/api/files/${chiave}`,
    nome: esito.nomePulito,
    formato: esito.formato,
    byte: bytes.length,
  });
});

export default app;
