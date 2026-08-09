"use client";
// ─────────────────────────────────────────────────────────────────────────────
// GOOGLE ANALYTICS — pannello Admin (3/8, richiesta di Marco: «mettilo in
// /admin»).
//
// ── PERCHÉ QUI E NON IN UNA COSTANTE ──
// Cambiare proprietà GA, o spegnere la misurazione, non deve richiedere un
// deploy né un giro su Vercel. È la stessa ragione per cui l'SMTP vive già in
// questo pannello.
//
// ── LE TRE COSE CHE QUESTO PANNELLO DICE, E CHE NON SI VEDONO ALTROVE ──
// 1. **Svuotare il campo spegne la misurazione.** Un interruttore che non
//    spegne non è un interruttore, e senza scriverlo nessuno lo indovina.
// 2. **Il consenso viene prima, sempre.** Anche con un identificativo giusto,
//    a chi non ha detto sì lo script non viene nemmeno richiesto. Chi legge
//    solo questa schermata potrebbe credere di aver acceso il tracciamento per
//    tutti: non è così, ed è meglio che lo sappia da qui.
// 3. **Fuori dal dominio vero non si misura mai.** Il sito di prova gemello e
//    le anteprime girano lo stesso codice: se misurassero, le visite di prova
//    finirebbero nella stessa proprietà di quelle vere, mescolate e senza modo
//    di separarle dopo.
//
// ⚠️ E il verde compare solo dopo che il server ha **riletto** il valore: è la
// correzione del 26/7 sull'SMTP, dove «salvato» e «configurato» erano due cose
// diverse e il pannello diceva la prima intendendo la seconda.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { BarChart3, RefreshCw } from "lucide-react";

import { adminHeaders } from "./admin-types";

export const FORMA_GA = /^G-[A-Z0-9]{6,}$/;

export const AdminMisuraPanel = ({ adminKey }: { adminKey: string }) => {
  const [gaId, setGaId] = useState("");
  const [caricato, setCaricato] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [esito, setEsito] = useState<{ ok: boolean; testo: string } | null>(null);
  // Che cosa sta usando il sito ADESSO, e da dove viene. Vedi la nota sotto.
  const [inUso, setInUso] = useState<{ id: string; origine: string } | null>(null);

  const leggi = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/misura", { headers: adminHeaders(adminKey) });
      if (!r.ok) return;
      const j = await r.json();
      setGaId(typeof j?.gaId === "string" ? j.gaId : "");
      setInUso(
        typeof j?.inUso === "string"
          ? { id: j.inUso, origine: typeof j?.origine === "string" ? j.origine : "" }
          : null,
      );
    } catch {
      /* il pannello resta usabile: si potrà comunque salvare */
    } finally {
      setCaricato(true);
    }
  }, [adminKey]);

  useEffect(() => {
    void leggi();
  }, [leggi]);

  const salva = useCallback(async () => {
    setSalvando(true);
    setEsito(null);
    try {
      const r = await fetch("/api/admin/misura", {
        method: "POST",
        headers: { ...adminHeaders(adminKey), "content-type": "application/json" },
        body: JSON.stringify({ gaId: gaId.trim() }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j?.ok !== true) {
        setEsito({
          ok: false,
          testo:
            j?.error ??
            "L'identificativo GA4 ha la forma G-XXXXXXXXXX. Lascia vuoto per spegnere la misurazione.",
        });
        return;
      }
      // Si rilegge dal server: «salvato» e «configurato» sono due cose diverse.
      await leggi();
      setEsito({ ok: true, testo: j?.nota ?? "Salvato." });
    } catch {
      setEsito({ ok: false, testo: "Non sono riuscito a contattare il server." });
    } finally {
      setSalvando(false);
    }
  }, [adminKey, gaId, leggi]);

  const formaOk = gaId.trim() === "" || FORMA_GA.test(gaId.trim());

  return (
    <section
      data-testid="admin-misura"
      className="adm-pannello"
    >
      <h2 className="flex items-center gap-2 text-[18px] font-bold text-adm-fg">
        <BarChart3 className="size-5 text-adm-accento-testo" aria-hidden="true" />
        Google Analytics
      </h2>
      <p className="mt-2 text-[15px] leading-6 text-adm-muted">
        L&apos;identificativo della proprietà su cui finiscono le visite.{" "}
        <strong>Lascia il campo vuoto per spegnere la misurazione</strong>: da
        quel momento nessuna pagina caricherà più Google Analytics.
      </p>

      {/* ⚠️ IL CAMPO VUOTO NON VUOL DIRE «SPENTO», e questo pannello lo faceva
          credere (9/8, chiesto da Marco: «quando lo inserisco, da qualche parte
          deve apparire»). Se qui non è mai stato salvato niente vale l'ordine
          di precedenza — variabile d'ambiente, poi l'identificativo predefinito
          scritto nel codice — e il campo resta vuoto lo stesso. Misurato quel
          giorno: la home di produzione caricava `G-3MP3BQ7QTF`, il predefinito,
          mentre questa schermata mostrava un campo vuoto. Chi la guardava
          concludeva «la misurazione è spenta» stando davanti a un sito che
          misurava. Questa riga dice quale identificativo sta usando il sito
          adesso e da dove arriva: è l'unica cosa che il campo da solo non può
          dire. */}
      {caricato && (
        <p
          data-testid="misura-in-uso"
          className="mt-4 rounded-xl border px-3 py-2.5 text-[14.5px] leading-6 text-adm-fg"
        >
          {inUso?.id ? (
            <>
              In uso adesso: <strong>{inUso.id}</strong>{" "}
              <span className="text-adm-muted">
                {inUso.origine === "pannello"
                  ? "— scelto qui nel pannello."
                  : inUso.origine === "ambiente"
                    ? "— dalla variabile NEXT_PUBLIC_GA_ID su Vercel, perché qui non è mai stato salvato niente."
                    : "— predefinito scritto nel codice, perché qui non è mai stato salvato niente."}
              </span>
            </>
          ) : (
            <>
              <strong>Nessuna misurazione.</strong>{" "}
              <span className="text-adm-muted">
                Il campo è stato svuotato qui: nessuna pagina carica Google
                Analytics.
              </span>
            </>
          )}
        </p>
      )}

      <label
        htmlFor="misura-ga-id"
        className="mt-4 block text-[14.5px] font-semibold text-adm-fg"
      >
        Identificativo GA4
      </label>
      <input
        id="misura-ga-id"
        data-testid="misura-ga-id"
        value={gaId}
        onChange={(e) => setGaId(e.target.value)}
        placeholder="G-XXXXXXXXXX"
        spellCheck={false}
        // 16px: sotto, i telefoni ingrandiscono la pagina al primo tocco.
        className="mt-1.5 w-full max-w-sm rounded-xl border px-3 py-2.5 text-[16px] text-adm-fg outline-none focus:border-adm-accento-testo"
      />
      {!formaOk && (
        <p data-testid="misura-forma" className="mt-1.5 text-[14px] text-adm-allerta">
          La forma non torna: un identificativo GA4 è <code>G-</code> seguito da
          lettere e cifre maiuscole. Salvandolo così i dati partirebbero verso il
          nulla, senza nessun errore visibile.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-testid="misura-salva"
          disabled={salvando || !caricato || !formaOk}
          onClick={() => void salva()}
          // ⚠️ `min-h-[44px]` non e' estetica: `smoke-admin-mobile` boccia ogni
          // comando piu' basso di 44px, perche' sotto quella soglia il dito
          // sbaglia bersaglio. Con `py-2.5` e testo da 15px il pulsante veniva
          // 43,x — misurato in CI, non a occhio — e la prova l'ha preso.
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-adm-accento px-4 py-2.5 text-[15px] font-semibold text-adm-su-accento transition hover:brightness-110 disabled:opacity-50"
        >
          {salvando && <RefreshCw className="size-4 animate-spin" aria-hidden="true" />}
          Salva
        </button>
        {esito && (
          <span
            data-testid="misura-esito"
            role="status"
            className={`text-[14.5px] ${esito.ok ? "text-adm-ok" : "text-adm-guasto"}`}
          >
            {esito.testo}
          </span>
        )}
      </div>

      {/* Le due cose che questa schermata non mostra e che cambiano il senso di
          quello che si sta facendo. Senza, si crede di aver acceso il
          tracciamento per tutti. */}
      <ul className="mt-5 space-y-2 border-t pt-4 text-[14.5px] leading-6 text-adm-muted">
        <li>
          <strong>Il consenso viene prima.</strong> A chi non ha detto sì nel
          banner, lo script di Google non viene nemmeno richiesto — non «parte e
          poi si spegne».
        </li>
        <li>
          <strong>Solo sul dominio vero.</strong> Il sito di prova gemello, le
          anteprime e il computer di chi sviluppa non misurano mai: le visite di
          prova finirebbero nella stessa proprietà di quelle vere, e non si
          separerebbero più.
        </li>
        <li>
          Dopo il salvataggio il sito ci mette fino a <strong>cinque minuti</strong>{" "}
          a cambiare: la lettura è in cache, altrimenti sarebbe una query al
          database a ogni visita.
        </li>
      </ul>
    </section>
  );
};
