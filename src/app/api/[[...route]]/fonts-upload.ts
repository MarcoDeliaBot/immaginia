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
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";

import {
  contentTypeFont,
  riconosciFormato,
  TETTO_FONT_BYTES,
  validaUploadFont,
} from "@/lib/server/font-upload";
import { getStorage, isStorageConfigured } from "@/lib/storage";

const app = new Hono().post("/", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);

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

  const storage = getStorage();
  if (!isStorageConfigured()) return c.json({ error: "storage-non-configurato" }, 503);

  const chiave = `font/${me}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${esito.formato}`;
  try {
    await storage.put(chiave, Buffer.from(bytes), {
      contentType: contentTypeFont(esito.formato),
    });
  } catch {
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
