"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LE CHIAVI DI ACCESSO MCP, NEL PANNELLO (24/8, decisione di Marco).
//
// Questa scheda stava in /account e la vedeva OGNI utente registrato. Da oggi
// la vede solo chi apre il pannello di controllo, ed è un TRASLOCO, non un
// `if`: se restasse montata nell'account resa invisibile, il suo codice
// viaggerebbe comunque nel pacchetto di ogni utente.
//
// Chi non passa da qui non perde niente, verificato in produzione il 24/8:
// ChatGPT si collega via OAuth 2.1 (i due /.well-known/ rispondono 200) e la
// sua schermata di collegamento non ha nemmeno un posto dove incollare una
// chiave. La scheda serve ai client con un file di configurazione: Claude
// Desktop, Cursor, Codex. Il prezzo, dichiarato e non nascosto: via OAuth
// `commands:write` non è concedibile (`lib/oauth/protocollo.ts`), quindi
// «modifica parlando un progetto già fatto» resta raggiungibile SOLO con una
// chiave creata da qui.
//
// Le stringhe restano tradotte (chiavi `mcp.*`, pezzo `en-mcp.ts` registrato
// qui sotto): vivono in 36 dizionari, e questa scheda — a differenza del resto
// di /admin — le ha sempre mostrate nella lingua di chi la usa. Il perché del
// nome nuovo delle chiavi sta scritto in `en-mcp.ts`.
// ─────────────────────────────────────────────────────────────────────────────

import { useRef, useState } from "react";
import { Copy, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/lib/i18n";
import { enMcp } from "@/lib/i18n/en-mcp";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

import { AdminBlocco } from "./admin-blocco";

// Le stringhe di questa scheda vivono fuori dal pacchetto iniziale (voce 32):
// chi le mostra le registra all'import. Sincrono di proposito — un caricamento
// pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enMcp);

interface ApiTokenView {
  id: string;
  name: string;
  prefix: string;
  expiresAt: string;
  lastUsedAt: string | null;
}

interface AdminMcpPanelProps {
  /**
   * Solo per l'anteprima di sviluppo (`/dev/mcp-preview`): il blocco parte
   * aperto, cosi' `smoke-i18n-estratti` legge le stringhe del gruppo `mcp`
   * senza dover cliccare. In /admin resta chiuso, come ogni blocco raro.
   */
  apertoDiDefault?: boolean;
}

export const AdminMcpPanel = ({ apertoDiDefault = false }: AdminMcpPanelProps = {}) => {
  const { t, lang } = useI18n();
  const [tokens, setTokens] = useState<ApiTokenView[]>([]);
  const [name, setName] = useState("Claude / Cursor");
  const [secret, setSecret] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const response = await fetch("/api/mcp/tokens");
      if (!response.ok) throw new Error("tokens");
      const payload = await response.json();
      setTokens(Array.isArray(payload?.data) ? payload.data : []);
    } catch {
      toast.error(t("feedback.error"));
    } finally {
      setLoading(false);
    }
  };

  // Le chiavi si chiedono alla PRIMA APERTURA del blocco, non al mount: la
  // scheda vive in un <details> chiuso per difetto, e caricare al mount
  // significava una GET /api/mcp/tokens a OGNI apertura di /admin — anche per
  // chi il blocco non lo tocca. Con una sessione che quell'endpoint rifiuta
  // (la politica di accesso e' la voce 215, ancora aperta) la chiamata era un
  // 401 con console.error, che la prova 44 conta giustamente come evento non
  // spiegato. Il blocco chiuso non mostra nulla di quei dati: non c'e' niente
  // da anticipare.
  const caricato = useRef(false);
  const allaPrimaApertura = () => {
    if (caricato.current) return;
    caricato.current = true;
    void load();
  };

  const create = async () => {
    if (!name.trim() || creating) return;
    setCreating(true);
    try {
      const response = await fetch("/api/mcp/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (payload?.error === "token-limit") {
          toast.error(t("mcp.limit"));
          return;
        }
        throw new Error("create token");
      }
      setSecret(payload.data.token);
      await load();
    } catch {
      toast.error(t("feedback.error"));
    } finally {
      setCreating(false);
    }
  };

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      toast.success(t("mcp.copied"));
    } catch {
      toast.error(t("feedback.error"));
    }
  };

  const revoke = async (id: string) => {
    if (!window.confirm(t("mcp.confirmRevoke"))) return;
    const response = await fetch(`/api/mcp/tokens/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => null);
    if (!response?.ok) {
      toast.error(t("feedback.error"));
      return;
    }
    setTokens((current) => current.filter((token) => token.id !== id));
  };

  const formatDate = (value: string) => {
    try {
      return new Intl.DateTimeFormat(lang, { dateStyle: "medium" }).format(
        new Date(value),
      );
    } catch {
      return value.slice(0, 10);
    }
  };

  return (
    <AdminBlocco
      testId="mcp-access-panel"
      titolo={t("mcp.title")}
      conteggio={loading ? null : tokens.length}
      suffisso="attive"
      apertoDiDefault={apertoDiDefault}
      onApri={allaPrimaApertura}
    >
      <div className="adm-pannello">
        <p className="mb-4 text-[14px] leading-relaxed text-adm-muted">
          {t("mcp.desc")}
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            data-testid="mcp-token-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            aria-label={t("mcp.name")}
            className="h-11 min-w-0 flex-1 rounded-xl border px-3 text-[15px] outline-none focus:border-adm-accento-testo"
          />
          <button
            type="button"
            data-testid="mcp-token-create"
            disabled={creating || !name.trim() || tokens.length >= 5}
            onClick={() => void create()}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-adm-accento px-4 text-[15px] font-semibold text-adm-su-accento disabled:opacity-50"
          >
            {creating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            {t("mcp.create")}
          </button>
        </div>

        {secret && (
          <div
            data-testid="mcp-token-secret"
            className="mt-4 rounded-xl border border-adm-allerta-bordo bg-adm-allerta-soft p-3"
          >
            <p className="mb-2 text-[13px] font-medium leading-snug text-adm-allerta">
              {t("mcp.copyOnce")}
            </p>
            <div className="flex gap-2">
              <input
                readOnly
                value={secret}
                spellCheck={false}
                autoComplete="off"
                className="h-10 min-w-0 flex-1 rounded-lg border bg-adm-surface px-2 font-mono text-[13px]"
              />
              <button
                type="button"
                data-testid="mcp-token-copy"
                onClick={() => void copySecret()}
                className="flex h-10 items-center gap-2 rounded-lg border bg-adm-surface px-3 text-[13px] font-medium"
              >
                <Copy className="size-4" />
                {t("mcp.copy")}
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 space-y-2">
          {loading ? (
            <Loader2 className="size-5 animate-spin text-adm-accento-testo" />
          ) : tokens.length === 0 ? (
            <p className="text-[14px] text-adm-muted">{t("mcp.empty")}</p>
          ) : (
            tokens.map((token) => (
              <div key={token.id} className="flex items-center gap-3 rounded-xl border px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-adm-fg">{token.name}</p>
                  <p className="truncate font-mono text-[13px] text-adm-muted">{token.prefix}</p>
                  <p className="text-[13px] text-adm-muted">
                    {t("mcp.expires", { date: formatDate(token.expiresAt) })}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid={`mcp-token-revoke-${token.id}`}
                  onClick={() => void revoke(token.id)}
                  className="flex h-10 items-center gap-2 rounded-lg border px-3 text-[13px] font-medium text-adm-guasto hover:bg-adm-guasto-soft"
                >
                  <Trash2 className="size-4" />
                  {t("mcp.revoke")}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminBlocco>
  );
};
