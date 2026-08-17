// VOCE 157 (estrazione) — il modulo della chiave d'ingresso, com'era dentro
// la page.tsx: sta in un file suo perche' la pagina ha un tetto di righe.
import { KeyRound } from "lucide-react";

export const ModuloChiaveAdmin = ({
  valore,
  scrivi,
  errore,
  carico,
  invia,
}: {
  valore: string;
  scrivi: (v: string) => void;
  errore: string;
  carico: boolean;
  invia: (chiave: string, silenzioso?: boolean) => Promise<boolean>;
}) => {
  return (
    <main className="min-h-[70vh] flex items-center justify-center p-6">
<form
          data-testid="admin-login"
          className="w-full max-w-md rounded-2xl border bg-adm-surface p-8 shadow-sm space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valore.trim()) void invia(valore.trim());
          }}
        >
          <div className="flex items-center gap-3">
            <KeyRound className="size-7 text-adm-accento-testo" />
            <h1 className="text-[22px] font-bold text-adm-fg">
              Pannello di controllo
            </h1>
          </div>
          <p className="text-[15px] text-adm-muted">
            Stanza privata di Immaginia. Serve la chiave di amministrazione.
          </p>
          <input
            type="password"
            data-testid="admin-key"
            value={valore}
            onChange={(e) => scrivi(e.target.value)}
            placeholder="Chiave admin"
            className="w-full rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-adm-accento-testo"
          />
          {errore && (
            <p data-testid="admin-error" className="text-[16px] text-adm-guasto">
              {errore}
            </p>
          )}
          <button
            type="submit"
            disabled={carico || !valore.trim()}
            data-testid="admin-enter"
            className="w-full h-12 rounded-xl bg-adm-accento text-adm-su-accento text-[16px] font-semibold disabled:opacity-50"
          >
            {carico ? "Verifico…" : "Entra"}
          </button>
        </form>
      </main>
  );

};
