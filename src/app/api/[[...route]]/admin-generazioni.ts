import { Hono } from "hono";
import type { Context } from "hono";

import { allowAdminRead } from "@/lib/server/admin-auth";
import {
  leggiRegistroGenerazioni,
  type FiltriRegistro,
} from "@/lib/server/registro-generazioni";
import { logActivity } from "@/lib/activity";

// ─────────────────────────────────────────────────────────────────────────────
// L'EXPORT CSV DEL REGISTRO DELLE GENERAZIONI (voce 117, lettera 268).
//
// La console mostra cento righe; il CSV esporta CON GLI STESSI FILTRI e senza
// tetto di pagina. Ogni export scrive in `activity` chi l'ha fatto e con quali
// filtri (riga 117: «chi, quando e perché») — un scarico del registro è un
// evento che riguarda le persone, non una lettura qualunque.
//
// Fabbrica a dipendenze iniettate (idioma `admin-quota-persona.ts`): le prove
// passano il lettore e il registro fatti, la produzione usa i veri.
// ─────────────────────────────────────────────────────────────────────────────

const CAMPI_CSV = [
  "quando",
  "chi",
  "operazione",
  "modello",
  "esito",
  "costo",
  "stile",
  "ratio",
  "dettaglio",
] as const;

/** Una cella CSV: le virgolette si raddoppiano, il resto passa. */
export const cellaCsv = (valore: unknown): string => {
  const testo = valore === null || valore === undefined ? "" : String(valore);
  return `"${testo.replaceAll('"', '""')}"`;
};

export const csvDaRighe = (
  righe: Record<string, unknown>[],
): string => {
  const intestazione = CAMPI_CSV.join(",");
  const corpo = righe.map((r) =>
    CAMPI_CSV.map((campo) => cellaCsv(r[campo])).join(","),
  );
  return `${intestazione}\n${corpo.join("\n")}\n`;
};

/** I filtri ammessi dalla query string; tutto il resto si ignora. */
export const filtriDaQuery = (query: Record<string, string>): FiltriRegistro => {
  const filtri: FiltriRegistro = {};
  if (query.operazione) filtri.operazione = query.operazione;
  if (query.esito) filtri.esito = query.esito;
  if (query.chi) filtri.chi = query.chi;
  if (query.stile) filtri.stile = query.stile;
  if (query.da) filtri.da = query.da;
  if (query.a) filtri.a = query.a;
  return filtri;
};

export interface DipendenzeRottaGenerazioni {
  /** Il controllo admin (default: allowAdminRead). */
  ammesso?: (c: Context) => Promise<boolean>;
  leggi?: typeof leggiRegistroGenerazioni;
  registra?: typeof logActivity;
  adminId?: (c: Context) => Promise<string | null>;
}

export const creaRottaGenerazioni = (deps: DipendenzeRottaGenerazioni = {}) => {
  const d = {
    ammesso: deps.ammesso ?? (async (c: Context) => allowAdminRead(c as never)),
    leggi: deps.leggi ?? leggiRegistroGenerazioni,
    registra: deps.registra ?? logActivity,
    adminId:
      deps.adminId ??
      (async (c: Context) => String(c.get("authUser")?.token?.id ?? "")),
  };
  return new Hono().get("/csv", async (c) => {
    if (!(await d.ammesso(c))) return c.json({ error: "Unauthorized" }, 401);
    const filtri = filtriDaQuery(c.req.query());
    const { righe } = await d.leggi({ ...filtri, righeMassime: 100_000 });
    const admin = (await d.adminId(c)) ?? "sconosciuto";
    await d.registra(admin, "generazioni-export", undefined, JSON.stringify(filtri));
    return new Response(csvDaRighe(righe), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="generazioni.csv"',
      },
    });
  });
};

export const adminGenerazioni = creaRottaGenerazioni();
