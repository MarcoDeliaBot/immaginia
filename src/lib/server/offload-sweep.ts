// ─────────────────────────────────────────────────────────────────────────────
// BONIFICA DELLE IMMAGINI GIÀ DENTRO POSTGRES (27/7)
//
// ── PERCHÉ SERVE ANCHE DOPO LA CORREZIONE DEL 26/7 ──
// Le immagini incollate in un disegno finiscono su R2 e nel JSON resta il link.
// Ma quella conversione avviene **al salvataggio**: i progetti già dentro
// Postgres hanno ancora il base64, e ogni volta che se ne apre uno vecchio il
// database lo rispedisce per intero. Un progetto con tre foto da 300 kB è quasi
// un megabyte a ogni apertura, e resta così finché qualcuno non lo risalva. Su
// progetti che nessuno tocca più, per sempre.
//
// ── PERCHÉ GIRA SUL SERVER E NON DA UN PORTATILE ──
// La prima versione era uno script locale, e chiedeva la stringa di connessione
// del database. Ma `DATABASE_URL` su Vercel è marcata «Sensitive»: `vercel env
// pull` scrive `[SENSITIVE]` al posto del valore, quindi non è recuperabile —
// né da Marco né da nessun altro. E la via d'uscita («incollala a mano in un
// file») significava che la password del database passasse per le mani di
// qualcuno.
//
// Qui non serve: l'applicazione quella credenziale **ce l'ha già**, in
// produzione, nel suo ambiente. La bonifica va dove sta il database, non
// viceversa.
//
// ── SI PARTE SEMPRE A VUOTO ──
// `scrivi: false` legge, calcola e non tocca niente. Riscrivere il JSON dei
// progetti di qualcuno si guarda prima di farlo.
// ─────────────────────────────────────────────────────────────────────────────
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { getStorage } from "@/lib/storage";
import { findInlineImages, inlineMime, replaceInlineImages } from "@/lib/inline-assets";
import { rowsOf } from "@/lib/server/sql-rows";

export interface SweepReport {
  /** Quanti progetti contengono ancora immagini in linea. */
  trovati: number;
  /** Quanti sono stati riscritti davvero (0 nella prova a vuoto). */
  riscritti: number;
  /** Quanti avevano un JSON illeggibile e sono stati saltati. */
  illeggibili: number;
  /** Byte tolti dal database. */
  byteTolti: number;
  /** Immagini spostate su storage. */
  immagini: number;
  /** Vero se ha davvero scritto. */
  scritto: boolean;
  /** Se lo storage non è configurato non c'è dove metterle, e si dice. */
  storagePronto: boolean;
}

interface Riga {
  id: string;
  name: string;
  peso: number;
  json: string;
}

/**
 * Passa i progetti e sposta le immagini in linea su storage.
 *
 * `limite` esiste per poter fare una prima passata corta su un database grosso:
 * leggere tutto costa traffico, ed è proprio la risorsa che si sta cercando di
 * risparmiare.
 */
export const runOffloadSweep = async ({
  scrivi = false,
  limite = 200,
}: { scrivi?: boolean; limite?: number } = {}): Promise<SweepReport> => {
  const storage = getStorage();
  const report: SweepReport = {
    trovati: 0,
    riscritti: 0,
    illeggibili: 0,
    byteTolti: 0,
    immagini: 0,
    scritto: scrivi,
    storagePronto: storage.isConfigured(),
  };
  if (!report.storagePronto) return report;

  // Solo i progetti che HANNO del base64: chiedere gli altri sarebbe traffico
  // speso per ridurre il traffico. E i più pesanti per primi, così una passata
  // corta prende comunque il grosso.
  const righe = rowsOf<Riga>(
    await db.execute(sql`
      select id, name, length(json) as peso, json
        from project
       where json like '%data:image/%'
       order by length(json) desc
       limit ${Math.max(1, Math.min(1000, limite))}
    `),
  );
  report.trovati = righe.length;

  for (const riga of righe) {
    let albero: unknown;
    try {
      albero = JSON.parse(riga.json);
    } catch {
      report.illeggibili += 1;
      continue;
    }

    const trovate = findInlineImages(albero);
    if (!trovate.length) continue;

    const mappa: Record<string, string> = {};
    for (const dataUrl of trovate) {
      const mime = inlineMime(dataUrl);
      const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
      if (!mime || !base64) continue;
      const ext = mime === "image/jpeg" ? "jpg" : mime.replace("image/", "");
      const bytes = Buffer.from(base64, "base64");
      // Il nome deriva dal CONTENUTO, come al salvataggio: la stessa foto in
      // venti pagine diventa un file solo, e rilanciare la bonifica non duplica
      // niente — è ripetibile senza danni.
      const impronta = createHash("sha256").update(bytes).digest("hex").slice(0, 32);
      const key = `assets/${riga.id}/${impronta}.${ext}`;
      if (!scrivi) {
        // A vuoto si simula il link, per misurare il peso finale senza caricare.
        mappa[dataUrl] = `${storage.publicUrl(key)}`;
        continue;
      }
      try {
        const stored = await storage.put(key, bytes, {
          contentType: mime,
          cacheControl: "public, max-age=31536000, immutable",
        });
        mappa[dataUrl] = stored.url;
      } catch (e) {
        // Una che fallisce non ferma le altre e resta in linea: meglio pesante
        // che mancante.
        console.error(
          "[offloadSweep] caricamento fallito, resta in linea:",
          e instanceof Error ? `${e.name}: ${e.message}` : String(e),
        );
      }
    }

    const quante = Object.keys(mappa).length;
    if (!quante) continue;
    replaceInlineImages(albero, mappa);
    const nuovo = JSON.stringify(albero);
    report.immagini += quante;
    report.byteTolti += Math.max(0, riga.peso - nuovo.length);

    if (scrivi) {
      // `updated_at` NON si tocca: è una bonifica tecnica, non una modifica
      // dell'utente. Alzarlo farebbe risalire in cima alla Dashboard progetti
      // che nessuno ha aperto, e sembrerebbe che qualcuno ci abbia messo mano.
      await db.execute(sql`update project set json = ${nuovo} where id = ${riga.id}`);
      report.riscritti += 1;
    }
  }

  return report;
};
