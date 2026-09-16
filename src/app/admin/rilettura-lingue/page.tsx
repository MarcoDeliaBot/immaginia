"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

// ─────────────────────────────────────────────────────────────────────────────
// LA VISTA DI RILETTURA (voce 186, incarico 14). Una lingua alla volta,
// chiave per chiave, con l'italiano accanto. Si marca «va bene» o si corregge
// sul posto; quando tutte le righe hanno la firma, «Marca lingua rivista»
// toglie il locale da BOZZE_NON_VERIFICATE — l'unico modo ammesso, la stessa
// riscrittura del comando `verifica`. Le rotte rifiutano chi non è del
// pannello: `allowAdminRead` decide, non questa pagina.
// ─────────────────────────────────────────────────────────────────────────────

const KEY_STORAGE = "immaginia.adminKey";

type ChiaveRilettura = {
  chiave: string;
  it: string;
  en: string;
  bozza: string;
  segnaposto: string[];
  stato: "da-rivedere" | "bene" | "corretta";
  corretta: string | null;
};

type StatoLingua = {
  locale: string;
  èBozza: boolean;
  conteggio: number;
  riviste: number;
  chiavi: ChiaveRilettura[];
};

const headers = (key: string, json = false): HeadersInit => ({
  ...(key ? { "X-Admin-Key": key } : {}),
  ...(json ? { "Content-Type": "application/json" } : {}),
});

export default function RiletturaLinguePage() {
  const [key, setKey] = useState("");
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [bozze, setBozze] = useState<string[]>([]);
  const [locale, setLocale] = useState("");
  const [stato, setStato] = useState<StatoLingua | null>(null);
  const [bozzeTesto, setBozzeTesto] = useState<Record<string, string>>({});
  const [filtro, setFiltro] = useState<"da-rivedere" | "tutte">("da-rivedere");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confermaRivista, setConfermaRivista] = useState(false);

  useEffect(() => {
    setKey(localStorage.getItem(KEY_STORAGE) ?? "");
  }, []);

  const caricaBozze = useCallback(async (adminKey: string) => {
    const response = await fetch("/api/rilettura-roadmap", { headers: headers(adminKey) });
    if (response.status === 401) {
      setAuthorized(false);
      return;
    }
    if (!response.ok) throw new Error();
    const json = (await response.json()) as { bozze: string[] };
    setBozze(json.bozze ?? []);
    setAuthorized(true);
  }, []);

  const apriLingua = useCallback(
    async (adminKey: string, scelta: string) => {
      if (!scelta) return;
      setLoading(true);
      try {
        const response = await fetch(
          `/api/rilettura-roadmap?locale=${encodeURIComponent(scelta)}`,
          { headers: headers(adminKey) },
        );
        if (response.status === 401) {
          setAuthorized(false);
          return;
        }
        if (!response.ok) throw new Error();
        const json = (await response.json()) as StatoLingua;
        setStato(json);
        setBozzeTesto(
          Object.fromEntries((json.chiavi ?? []).filter((k) => k.stato === "corretta").map((k) => [k.chiave, k.corretta ?? ""])),
        );
      } catch {
        toast.error("La lingua non si apre. Riprova.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!key) return;
    caricaBozze(key).catch(() => toast.error("La lista delle bozze non arriva. Riprova."));
  }, [key, caricaBozze]);

  const azione = async (
    via: "va-bene" | "correzione",
    chiave: string,
    testo?: string,
  ): Promise<boolean> => {
    setSaving(true);
    try {
      const response = await fetch(
        `/api/rilettura-roadmap/${encodeURIComponent(locale)}/${via}`,
        {
          method: "POST",
          headers: headers(key, true),
          body: JSON.stringify(via === "va-bene" ? { chiave } : { chiave, testo }),
        },
      );
      if (response.status === 401) {
        setAuthorized(false);
        return false;
      }
      if (response.status === 400) {
        const json = (await response.json()) as { error?: string; dettaglio?: string };
        if (json.error === "segnaposto-perso") {
          toast.error(`Correzione rifiutata: perde il segnaposto ${json.dettaglio}`);
        } else if (json.error === "segnaposto-aggiunto") {
          toast.error(`Correzione rifiutata: introduce il segnaposto ${json.dettaglio}, che le reference non hanno`);
        } else if (json.error === "cifra-persa") {
          toast.error(`Correzione rifiutata: perde il numero ${json.dettaglio}`);
        } else {
          toast.error("Correzione rifiutata");
        }
        return false;
      }
      if (!response.ok) throw new Error();
      return true;
    } catch {
      toast.error("Non è riuscito. Riprova.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const vaBene = async (chiave: string) => {
    if (!(await azione("va-bene", chiave))) return;
    toast.success("Va bene");
    await apriLingua(key, locale);
  };

  const salvaCorrezione = async (chiave: string) => {
    const testo = (bozzeTesto[chiave] ?? "").trim();
    if (!testo) {
      toast.error("Il testo della correzione è vuoto");
      return;
    }
    const esito = await azione("correzione", chiave, testo);
    if (!esito) return;
    toast.success("Correzione salvata");
    await apriLingua(key, locale);
  };

  const marcaRivista = async () => {
    setConfermaRivista(false);
    setSaving(true);
    try {
      const response = await fetch(
        `/api/rilettura-roadmap/${encodeURIComponent(locale)}/rivista`,
        { method: "POST", headers: headers(key, true) },
      );
      if (response.status === 409) {
        toast.error("Questa lingua non risulta una bozza: niente da togliere");
        return;
      }
      if (response.status === 503) {
        const json = (await response.json()) as { error?: string };
        toast.error(
          json.error === "sola-lettura"
            ? "Qui il repository è di sola lettura: la rilettura si chiude dove c'è il codice"
            : "Il file dei contenuti non è raggiungibile da questo deployment",
        );
        return;
      }
      if (!response.ok) throw new Error();
      toast.success("Uscita dalle bozze: il registro è aggiornato");
      setBozze((vecchie) => vecchie.filter((l) => l !== locale));
      await apriLingua(key, locale);
    } catch {
      toast.error("Non è riuscito. Riprova.");
    } finally {
      setSaving(false);
    }
  };

  const visibili = useMemo(() => {
    const tutte = stato?.chiavi ?? [];
    return filtro === "tutte" ? tutte : tutte.filter((k) => k.stato === "da-rivedere");
  }, [stato, filtro]);

  if (authorized === null || (loading && authorized !== false)) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground" data-testid="rilettura-caricamento">
        <Loader2 className="size-4 animate-spin" /> Apertura della rilettura…
      </div>
    );
  }

  if (authorized === false) {
    return (
      <div className="p-6 text-sm text-muted-foreground" data-testid="rilettura-negata">
        Serve la chiave del pannello: la si inserisce dalla{" "}
        <Link href="/admin" className="underline font-bold">console</Link>.
      </div>
    );
  }

  return (
    <div className="p-6" data-testid="rilettura-lingue">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black">Rilettura delle lingue</h1>
          <p className="mt-1 text-min text-muted-foreground">
            Le bozze della roadmap pubblica, una lingua alla volta, con l&rsquo;italiano accanto. Nessuna lingua esce dalle
            bozze finché non è marcata qui: è la regola del registro.
          </p>
        </div>
        {stato ? (
          <div className="flex items-center gap-3">
            <span className="adm-pill" data-testid="rilettura-progresso">
              {stato.riviste} riviste su {stato.conteggio}
            </span>
            {stato.èBozza ? (
              confermaRivista ? (
                <span className="flex items-center gap-2">
                  <button type="button" className="adm-btn" disabled={saving} onClick={marcaRivista} data-testid="rilettura-rivista-si">
                    Sì, esce dalle bozze
                  </button>
                  <button type="button" className="adm-btn" onClick={() => setConfermaRivista(false)}>
                    Annulla
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="adm-btn"
                  disabled={saving}
                  onClick={() => setConfermaRivista(true)}
                  data-testid="rilettura-rivista"
                >
                  Marca lingua rivista
                </button>
              )
            ) : (
              <span className="adm-pill" data-testid="rilettura-verificata">Verificata</span>
            )}
          </div>
        ) : null}
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-bold">
          Lingua
          <select
            className="adm-input h-9 w-48"
            value={locale}
            onChange={(event) => {
              setLocale(event.target.value);
              setStato(null);
              void apriLingua(key, event.target.value);
            }}
            data-testid="rilettura-selettore"
          >
            <option value="">Scegli una bozza…</option>
            {bozze.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </label>
        {stato ? (
          <label className="flex items-center gap-2 text-sm font-bold">
            Mostra
            <select
              className="adm-input h-9"
              value={filtro}
              onChange={(event) => setFiltro(event.target.value as "da-rivedere" | "tutte")}
            >
              <option value="da-rivedere">Solo da rivedere</option>
              <option value="tutte">Tutte</option>
            </select>
          </label>
        ) : null}
      </div>

      {stato ? (
        <ul className="flex flex-col gap-3">
          {visibili.map((riga) => (
            <li key={riga.chiave} className="adm-card p-3" data-testid="rilettura-riga" data-chiave={riga.chiave} data-stato={riga.stato}>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <code className="text-[11px] font-bold">{riga.chiave}</code>
                {riga.segnaposto.length > 0 ? (
                  <span className="adm-pill" title="Questi segnaposto devono sopravvivere alla correzione">
                    {riga.segnaposto.join(" ")}
                  </span>
                ) : null}
                {riga.stato === "bene" ? <span className="adm-pill">Va bene</span> : null}
                {riga.stato === "corretta" ? <span className="adm-pill">Corretta</span> : null}
              </div>
              <p className="text-sm"><span className="font-black">IT</span> · {riga.it || "—"}</p>
              <p className="mt-1 text-sm text-muted-foreground"><span className="font-black">EN</span> · {riga.en || "—"}</p>
              <p className="mt-1 text-sm font-bold"><span className="font-black">{locale.toUpperCase()}</span> · {riga.stato === "corretta" ? riga.corretta : riga.bozza}</p>
              <div className="mt-2 flex flex-wrap items-start gap-2">
                <textarea
                  className="adm-input min-h-[40px] w-full max-w-xl"
                  placeholder="Correzione sul posto (le parole si cambiano; segnaposto e numeri no)"
                  value={bozzeTesto[riga.chiave] ?? ""}
                  onChange={(event) => setBozzeTesto((vecchie) => ({ ...vecchie, [riga.chiave]: event.target.value }))}
                  data-testid="rilettura-input"
                />
                <button type="button" className="adm-btn" disabled={saving} onClick={() => void salvaCorrezione(riga.chiave)}>
                  Salva correzione
                </button>
                <button type="button" className="adm-btn" disabled={saving} onClick={() => void vaBene(riga.chiave)}>
                  Va bene
                </button>
              </div>
            </li>
          ))}
          {visibili.length === 0 ? (
            <li className="p-4 text-sm text-muted-foreground" data-testid="rilettura-fine">
              Niente da rivedere in questo filtro.
            </li>
          ) : null}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Scegli una lingua: {bozze.length} bozze in elenco.</p>
      )}
    </div>
  );
}
