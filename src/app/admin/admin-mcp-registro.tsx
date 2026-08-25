"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DELLE CHIAVI MCP EMESSE — SOLA LETTURA (24/8).
//
// Elenca ogni chiave emessa: nome, proprietario, ambiti, creazione, scadenza,
// ultimo uso, stato. NESSUN pulsante di revoca, per costruzione: revocare la
// chiave di un'altra persona è una decisione di Marco, non un click (è la
// stessa linea della voce 212). La prova e2e conta i pulsanti dentro la
// tabella e pretende zero: se un giorno la revoca dovesse entrare qui, deve
// passare da una decisione, non da una dimenticanza.
//
// ⚠️ Scritto senza un database raggiungibile da questo cantiere
// (`DATABASE_URL` assente, misurato il 24/8): la rotta e questa tabella sono
// provate solo con l'API sostituita, non contro dati veri.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";

import { AdminBlocco } from "./admin-blocco";
import { adminHeaders } from "./admin-types";

interface ChiaveEmessa {
  id: string;
  name: string;
  prefix: string;
  ownerEmail: string | null;
  ownerName: string | null;
  scopes: string[];
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

const dataBreve = (valore: string | null) => {
  if (!valore) return "—";
  try {
    return new Intl.DateTimeFormat("it-IT", { dateStyle: "medium" }).format(
      new Date(valore),
    );
  } catch {
    return valore.slice(0, 10);
  }
};

const statoDi = (chiave: ChiaveEmessa): { testo: string; classe: string } => {
  if (chiave.revokedAt) return { testo: "revocata", classe: "text-adm-guasto" };
  if (new Date(chiave.expiresAt).getTime() < Date.now())
    return { testo: "scaduta", classe: "text-adm-muted" };
  return { testo: "attiva", classe: "text-adm-ok" };
};

export const AdminMcpRegistro = ({ adminKey }: { adminKey: string }) => {
  const [righe, setRighe] = useState<ChiaveEmessa[] | null>(null);
  const [errore, setErrore] = useState(false);

  useEffect(() => {
    fetch("/api/admin/mcp-tokens", { headers: adminHeaders(adminKey) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("mcp-tokens"))))
      .then((j) => setRighe(Array.isArray(j?.data) ? j.data : []))
      .catch(() => setErrore(true));
  }, [adminKey]);

  return (
    <AdminBlocco
      testId="admin-mcp-registro"
      titolo="Registro delle chiavi MCP"
      sottotitolo="Tutte le chiavi emesse, in sola lettura: qui si guarda, non si revoca."
      conteggio={righe ? righe.length : null}
      suffisso="emesse"
    >
      <div className="adm-pannello">
        {errore ? (
          <p className="text-[14px] text-adm-guasto">
            Non riesco a leggere il registro: riprova con «Aggiorna».
          </p>
        ) : righe === null ? (
          <p className="text-[14px] text-adm-muted">Carico le chiavi…</p>
        ) : righe.length === 0 ? (
          <p className="text-[14px] text-adm-muted">
            Nessuna chiave è mai stata emessa.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[14px]">
              <caption className="sr-only">
                Le chiavi MCP emesse, con proprietario, ambiti e date
              </caption>
              <thead>
                <tr className="border-b text-left text-[13px] text-adm-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Nome</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Proprietario</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Ambiti</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Creata</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Scade</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Ultimo uso</th>
                  <th scope="col" className="py-2 font-medium">Stato</th>
                </tr>
              </thead>
              <tbody>
                {righe.map((chiave) => {
                  const stato = statoDi(chiave);
                  return (
                    <tr
                      key={chiave.id}
                      data-testid="admin-mcp-registro-riga"
                      className="border-b last:border-0"
                    >
                      <td className="py-2 pr-4">
                        <span className="block font-semibold text-adm-fg">{chiave.name}</span>
                        <span className="block font-mono text-[13px] text-adm-muted">
                          {chiave.prefix}
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-adm-fg">
                        {chiave.ownerName ?? chiave.ownerEmail ?? "—"}
                        {chiave.ownerName && chiave.ownerEmail && (
                          <span className="block text-[13px] text-adm-muted">
                            {chiave.ownerEmail}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-4">
                        <span className="font-mono text-[13px] text-adm-muted">
                          {chiave.scopes.join(", ") || "—"}
                        </span>
                      </td>
                      <td className="py-2 pr-4 tabular-nums text-adm-muted">
                        {dataBreve(chiave.createdAt)}
                      </td>
                      <td className="py-2 pr-4 tabular-nums text-adm-muted">
                        {dataBreve(chiave.expiresAt)}
                      </td>
                      <td className="py-2 pr-4 tabular-nums text-adm-muted">
                        {chiave.lastUsedAt ? dataBreve(chiave.lastUsedAt) : "Mai"}
                      </td>
                      <td className={`py-2 font-medium ${stato.classe}`}>{stato.testo}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminBlocco>
  );
};
