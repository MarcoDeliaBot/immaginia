"use client";

// ─────────────────────────────────────────────────────────────────────────────
// MIGRAZIONE DATABASE — pulsante nel pannello Admin (24/7).
//
// Due difetti veri, trovati da Marco e corretti qui:
//
// 1. La chiave viaggia SOLO nell'intestazione `x-admin-key`: aprire
//    `/api/admin/migrate?key=…` dal browser risponde sempre 401, perché la
//    query string non viene nemmeno letta. Da qui il pulsante.
// 2. Chi entra nel pannello con la SESSIONE (superuser) non ha nessuna chiave
//    in memoria — e la schermata che la chiede compare soltanto a chi NON è
//    autenticato. Risultato: il pulsante era inutilizzabile proprio per il
//    proprietario. Ora, se la chiave manca o viene rifiutata, il riquadro la
//    chiede qui dentro e la ricorda per le volte successive.
//
// 3. (26/7) Chiedere la chiave al proprietario era un vicolo cieco: su Vercel
//    `ADMIN_SETUP_KEY` è marcata «Sensitive» e il valore NON è più leggibile
//    dopo il salvataggio, nemmeno da chi l'ha scritta. L'unica persona
//    autorizzata non poteva quindi migrare. Ora la rotta accetta anche la
//    **sessione superuser**: il pulsante funziona senza chiave.
//
// La chiave resta la via di BOOTSTRAP: a database vuoto la colonna `role` non
// esiste ancora, quindi non esiste nessun superuser e solo la chiave apre la
// porta. Per questo il campo resta, ma compare solo se serve davvero.
//
// La migrazione è idempotente: rilanciarla non fa danni e non tocca i dati.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useState } from "react";
import { Database, KeyRound, RefreshCw } from "lucide-react";

import { KEY_STORAGE, adminHeaders } from "./admin-types";

interface MigrateResult {
  ok: boolean;
  tables?: string[];
  error?: string;
  /** true quando il 401 dipende dalla chiave: mostriamo il campo. */
  needsKey?: boolean;
}

export const AdminMigratePanel = ({ adminKey }: { adminKey: string }) => {
  const [result, setResult] = useState<MigrateResult | null>(null);
  const [busy, setBusy] = useState(false);
  // Chiave digitata qui dentro da chi è entrato con la sessione.
  const [typedKey, setTypedKey] = useState("");
  const [askKey, setAskKey] = useState(false);

  const run = useCallback(
    async (key: string) => {
      // Nessuna chiave? Si prova lo stesso: se sei superuser la sessione
      // basta. Il campo compare solo se il server risponde davvero 401.
      setBusy(true);
      setResult(null);
      try {
        const response = await fetch("/api/admin/migrate", {
          headers: adminHeaders(key),
        });
        const body: MigrateResult = await response
          .json()
          .catch(() => ({ ok: false, error: "risposta non leggibile" }));
        if (response.status === 401) {
          setAskKey(true);
          setResult({
            ok: false,
            needsKey: true,
            error:
              "Non autorizzato: il tuo account non risulta superuser e non c'è una chiave valida. " +
              "Se il database è appena stato creato è normale — serve la chiave ADMIN_SETUP_KEY per il primo avvio. " +
              "Su Vercel è «Sensitive» e non si può rileggere: si sostituisce con un valore nuovo e si rilancia il deploy.",
          });
          return;
        }
        if (body.ok) {
          // Se una chiave c'era ed è servita, la ricordo per il resto del
          // pannello. Se è passata la sessione superuser non c'è nulla da
          // salvare, ed è il caso normale.
          if (key) {
            try {
              localStorage.setItem(KEY_STORAGE, key);
            } catch {}
          }
          setAskKey(false);
        }
        setResult(body);
      } catch (error) {
        setResult({
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        });
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  return (
    <section className="space-y-3" data-testid="admin-migrate">
      <h2 className="flex items-center gap-2 text-[20px] font-semibold text-adm-fg">
        <Database className="size-5 text-adm-accento-testo" aria-hidden="true" />
        Migrazione database
      </h2>
      <div className="adm-pannello">
        <p className="text-[15px] leading-7 text-adm-muted">
          Crea le tabelle e le colonne nuove dopo un rilascio. È{" "}
          <b>sicura e ripetibile</b>: se sono già presenti non fa nulla. Nessun
          dato viene modificato o cancellato.
        </p>
        <p className="mt-2 text-[14.5px] leading-6 text-adm-muted">
          Da <b>superuser</b> basta premere il pulsante: nessuna chiave da
          cercare.
        </p>
        <div className="mt-4">
          <button
            type="button"
            onClick={() => void run(typedKey.trim() || adminKey)}
            disabled={busy}
            data-testid="migrate-run"
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-adm-accento px-5 text-[16px] font-semibold text-adm-su-accento disabled:opacity-50"
          >
            <RefreshCw
              aria-hidden="true"
              className={busy ? "size-4 animate-spin" : "size-4"}
            />
            {busy ? "Migrazione in corso…" : "Esegui la migrazione"}
          </button>
        </div>

        {askKey && (
          <div className="mt-4 rounded-xl border border-adm-allerta-bordo bg-adm-allerta-soft p-4">
            <label
              htmlFor="migrate-key"
              className="flex items-center gap-2 text-[15px] font-semibold text-adm-allerta"
            >
              <KeyRound className="size-4" aria-hidden="true" />
              Chiave di configurazione (ADMIN_SETUP_KEY)
            </label>
            <p className="mt-1 text-[14px] leading-6 text-adm-allerta">
              Serve solo al <b>primo avvio</b>, quando nel database non esiste
              ancora nessun superuser: lì un ruolo non si può leggere, e la
              chiave è l&apos;unica porta. Su Vercel è marcata «Sensitive», cioè
              <b> non si può rileggere</b> dopo il salvataggio: se non la
              ricordi, sostituiscila con un valore nuovo (Settings →
              Environment Variables → ADMIN_SETUP_KEY → Edit) e rilancia il
              deploy.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                id="migrate-key"
                type="password"
                value={typedKey}
                onChange={(event) => setTypedKey(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void run(typedKey.trim());
                }}
                data-testid="migrate-key-input"
                placeholder="incolla qui la chiave"
                className="h-12 min-w-0 flex-1 basis-64 rounded-xl border px-4 text-[16px] outline-none focus:border-adm-accento-testo"
              />
              <button
                type="button"
                onClick={() => void run(typedKey.trim())}
                disabled={busy || !typedKey.trim()}
                data-testid="migrate-with-key"
                className="h-12 rounded-xl bg-adm-allerta-pieno px-5 text-[16px] font-semibold text-adm-su-accento disabled:opacity-50"
              >
                Esegui con questa chiave
              </button>
            </div>
          </div>
        )}

        {result && (
          <div
            data-testid="migrate-result"
            className={`mt-5 rounded-xl border p-5 ${
              result.ok
                ? "border-adm-ok-bordo bg-adm-ok-soft"
                : result.needsKey
                ? "border-adm-allerta-bordo bg-adm-allerta-soft"
                : "border-adm-guasto-bordo bg-adm-guasto-soft"
            }`}
          >
            <p
              data-testid="migrate-verdetto"
              className={`text-[18px] font-bold ${
                result.ok
                  ? "text-adm-ok"
                  : result.needsKey
                  ? "text-adm-allerta"
                  : "text-adm-guasto"
              }`}
            >
              {/* ⚠️ NON DICE PIÙ «verificate» (9/8). Diceva «N tabelle
                  verificate» accanto a un elenco che nessuno confronta col
                  database: è un array scritto a mano che la rotta restituisce
                  tale e quale. La parola prometteva un controllo che non
                  avviene — la stessa famiglia di «una verifica che passa per il
                  motivo sbagliato è peggio di una che manca».
                  Quello che il verde dice davvero, e che è già molto, è che
                  `runAdminMigrations()` è arrivata in fondo senza lanciare:
                  ogni istruzione è stata applicata. Quindi «applicate». */}
              {result.ok
                ? `Migrazione eseguita · ${result.tables?.length ?? 0} voci applicate`
                : result.needsKey
                ? "Serve la chiave"
                : `Non riuscita: ${result.error ?? "errore sconosciuto"}`}
            </p>
            {!result.ok && result.needsKey && result.error && (
              <p className="mt-1 text-[15px] leading-6 text-adm-allerta">
                {result.error}
              </p>
            )}
            {result.ok && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {(result.tables ?? []).map((table) => (
                  <li
                    key={table}
                    data-testid={`migrate-table-${table}`}
                    className="rounded-lg border border-adm-ok-bordo bg-adm-surface px-2.5 py-1 font-mono text-[13px] text-adm-ok"
                  >
                    {table}
                  </li>
                ))}
              </ul>
            )}
            {result.ok && (
              // ⚠️ Serve a leggere il numero. Il 9/8 il pulsante è stato premuto
              // due volte leggendo «65» tutte e due, e non c'era modo di sapere
              // se la seconda corsa girava sul codice nuovo: il conto cambia
              // solo quando cambia l'elenco, e l'elenco vive nel codice
              // pubblicato. Detto così, il numero diventa una misura di quale
              // versione è online — che è la domanda vera dopo un rilascio.
              // ⚠️ MISURATO, NON CALCOLATO. Avevo scritto `adm-fg` con la
              // motivazione che il grigio secondario, sul fondo verde tenue,
              // finisse sotto il 4,5:1 — l'avevo calcolato a mano dai valori
              // oklch. La sonda di `smoke-migrate-contrasto.mjs` dice **5,35**
              // sul tema scuro e **4,73** sul chiaro: il calcolo era sbagliato
              // e il commento era falso. Quindi resta `adm-muted`, che per un
              // testo di servizio sotto un verdetto è anche la scelta giusta,
              // e i due numeri li sorveglia una prova in tutti e due i temi.
              <p
                data-testid="migrate-nota"
                className="mt-3 text-[14px] leading-6 text-adm-muted"
              >
                Sono le voci dichiarate dal codice <b>pubblicato adesso</b>: se il
                numero non è cambiato dopo un rilascio che aggiungeva qualcosa,
                stai guardando la versione di prima — aspetta il deploy e ripremi.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
