"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { enCollab } from "@/lib/i18n/en-collab";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import {
  confrontaVersioni,
  type ConfrontoPagina,
  type ConfrontoVersioni,
  type EsitoOggetto,
  type OggettoConfronto,
  type Riquadro,
} from "@/lib/confronto-versioni";
import type { RenderVersione } from "@/features/editor/utils/rendi-versione";

// Come la superficie che la ospita: le stringhe della collaborazione stanno
// fuori dal pacchetto iniziale, e chi le mostra le registra all'import.
registraDizionarioExtra(enCollab);

// ─────────────────────────────────────────────────────────────────────────────
// IL CONFRONTO VISUALE FRA DUE VERSIONI SALVATE (voce 41)
//
// ── LE TRE PROMESSE CHE QUESTO FILE DEVE MANTENERE ──
// 1. **Guardare non cambia niente.** Qui dentro si fanno solo letture (`GET`).
//    Il ripristino non c'e' e non deve entrarci: sta nella pagina, ha la sua
//    conferma, ed e' quella distanza a rendere il confronto utile.
// 2. **Quando non si puo' dire con certezza, si ripiega e si dice perche'.**
//    Una pagina senza identita' stabile degli oggetti non produce un elenco
//    inventato: produce due disegni affiancati e una riga che spiega.
// 3. **Il disegno dichiara quanto e' fedele.** Caratteri assenti e immagini
//    non arrivate si contano e si scrivono, altrimenti un buco nel rendering
//    verrebbe letto come una differenza fra le versioni.
//
// ── PERCHE' FABRIC ARRIVA CON UN `import()` ──
// Pesa, e la pagina della collaborazione il piu' delle volte serve a copiare
// un link. Si carica quando l'utente chiede davvero un confronto.
// ─────────────────────────────────────────────────────────────────────────────

export interface VersioneInElenco {
  id: string;
  name: string;
  width: number;
  height: number;
  createdAt: string;
}

interface Contenuto {
  json: string;
  width: number;
  height: number;
}

const COLORI: Record<EsitoOggetto, string> = {
  aggiunto: "border-emerald-500 bg-emerald-500/10",
  rimosso: "border-red-500 bg-red-500/10",
  spostato: "border-amber-500 bg-amber-500/10",
  modificato: "border-violet-500 bg-violet-500/10",
  uguale: "border-transparent",
};

const PASTIGLIE: Record<EsitoOggetto, string> = {
  aggiunto: "bg-emerald-500/10 text-emerald-800 border-emerald-200",
  rimosso: "bg-red-500/10 text-red-800 border-red-200",
  spostato: "bg-amber-500/10 text-amber-900 border-amber-200",
  modificato: "bg-primary/10 text-marchio-testo border-violet-200",
  uguale: "bg-muted text-foreground border-border",
};

const CHIAVI_ESITO = {
  aggiunto: "collab.diffAdded",
  rimosso: "collab.diffRemoved",
  spostato: "collab.diffMoved",
  modificato: "collab.diffChanged",
  uguale: "collab.diffSame",
} as const;

const CHIAVI_DETTAGLIO = {
  posizione: "collab.diffPosition",
  dimensione: "collab.diffSize",
  rotazione: "collab.diffTurn",
  aspetto: "collab.diffLook",
  testo: "collab.diffText",
  ordine: "collab.diffLayerOrder",
} as const;

const CHIAVI_MOTIVO = {
  "json-illeggibile": "collab.diffWhyUnreadable",
  "senza-identita": "collab.diffWhyNoIds",
  "troppi-oggetti": "collab.diffWhyTooMany",
} as const;

/** Oltre questo numero l'elenco non si legge piu': si dice quanti restano. */
const MAX_IN_ELENCO = 80;

/**
 * Quanti disegni si tengono in memoria.
 *
 * ⚠️ Non e' un'ottimizzazione: e' quello che tiene in piedi la scheda del
 * telefono. Ogni disegno e' un PNG fino a 900 px dentro una stringa; su un
 * documento da trenta pagine, girandole tutte, se ne accumulavano sessanta e
 * non ne usciva mai nessuno. Otto sono la pagina che si guarda piu' quelle
 * intorno, cioe' tutto quello che serve per andare avanti e indietro senza
 * ridisegnare.
 */
const MAX_DISEGNI = 8;

const scartaVecchi = (
  mappa: Record<string, RenderVersione>,
): Record<string, RenderVersione> => {
  const chiavi = Object.keys(mappa);
  if (chiavi.length <= MAX_DISEGNI) return mappa;
  const out: Record<string, RenderVersione> = {};
  for (const k of chiavi.slice(chiavi.length - MAX_DISEGNI)) out[k] = mappa[k];
  return out;
};

/**
 * Il riquadro in percentuale sul foglio: cosi' il segno segue il disegno
 * quando la finestra cambia larghezza, senza ricalcolare niente.
 *
 * ⚠️ Il foglio puo' MANCARE: un JSON salvato senza il rettangolo bianco esiste
 * davvero (`ensureWorkspace` in `utils/pages.ts` nasce per un progetto di
 * Marco che era finito cosi'). Senza un ripiego si dividerebbe per uno e i
 * segni finirebbero centomila volte fuori dal riquadro. Il ripiego e' la
 * misura con cui il disegno e' stato reso davvero.
 */
const inPercentuale = (riquadro: Riquadro, foglio: Riquadro | null) => {
  const larghezza = foglio?.width || 1;
  const altezza = foglio?.height || 1;
  return {
    left: `${(riquadro.left / larghezza) * 100}%`,
    top: `${(riquadro.top / altezza) * 100}%`,
    width: `${(riquadro.width / larghezza) * 100}%`,
    height: `${(riquadro.height / altezza) * 100}%`,
  };
};

const Pastiglia = ({ esito, testo }: { esito: EsitoOggetto; testo: string }) => (
  <span
    data-testid={`confronto-conteggio-${esito}`}
    className={cn(
      "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm font-semibold",
      PASTIGLIE[esito],
    )}
  >
    {testo}
  </span>
);

/** Un disegno con i suoi segni sopra, o il motivo per cui non c'e'. */
const Lato = ({
  titolo,
  render,
  foglio,
  segni,
  mostraSegni,
  testId,
}: {
  titolo: string;
  render: RenderVersione | null;
  foglio: Riquadro | null;
  segni: Array<{ chiave: string; esito: EsitoOggetto; riquadro: Riquadro }>;
  mostraSegni: boolean;
  testId: string;
}) => {
  const { t } = useI18n();
  // Se il foglio non c'era nel JSON, il sistema di riferimento e' la misura
  // con cui il disegno e' stato reso: e' l'unica cosa vera che abbiamo.
  const riferimento: Riquadro | null =
    foglio ??
    (render ? { left: 0, top: 0, width: render.larghezza, height: render.altezza } : null);
  return (
    <figure className="min-w-0 space-y-2">
      <figcaption className="text-sm font-semibold text-foreground">{titolo}</figcaption>
      {/* Il disegno e' lo SFONDO di un riquadro con le proporzioni del foglio,
          non un `<img>`: cosi' i segni ci stanno sopra nello stesso sistema di
          coordinate, il riquadro tiene l'altezza anche mentre il disegno non
          c'e' ancora (niente salto della pagina), e non serve una deroga a
          ESLint per un elemento immagine grezzo. Per chi usa un lettore di
          schermo resta un'immagine, dichiarata con `role` ed etichetta. */}
      <div
        data-testid={testId}
        className="relative overflow-hidden rounded-xl border bg-[repeating-conic-gradient(#f1f5f9_0%_25%,white_0%_50%)] bg-[length:20px_20px]"
        style={{ aspectRatio: `${render?.larghezza || 4} / ${render?.altezza || 3}` }}
      >
        {render?.url ? (
          <div
            data-testid={`${testId}-tela`}
            role="img"
            aria-label={titolo}
            className="absolute inset-0 bg-contain bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${render.url})` }}
          />
        ) : (
          <div className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">
            {render ? t("collab.compareError") : <Loader2 className="size-6 animate-spin" />}
          </div>
        )}
        {mostraSegni && render?.url
          ? segni.map((segno) => (
              <span
                key={`${segno.chiave}-${segno.esito}`}
                data-testid={`confronto-segno-${segno.esito}`}
                aria-hidden="true"
                className={cn("absolute rounded-sm border-2", COLORI[segno.esito])}
                style={inPercentuale(segno.riquadro, riferimento)}
              />
            ))
          : null}
      </div>
      {render && (render.fontiMancanti.length > 0 || render.immaginiMancanti > 0) ? (
        <p data-testid={`${testId}-mancanti`} className="flex items-start gap-1.5 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>
            {render.fontiMancanti.length > 0
              ? t("collab.diffMissingFonts", { n: render.fontiMancanti.length })
              : null}{" "}
            {render.immaginiMancanti > 0
              ? t("collab.diffMissingImages", { n: render.immaginiMancanti })
              : null}
          </span>
        </p>
      ) : null}
    </figure>
  );
};

export const ConfrontoVersioniDialog = ({
  projectId,
  versioni,
  onClose,
}: {
  projectId: string;
  versioni: VersioneInElenco[];
  onClose: () => void;
}) => {
  const { t, lang } = useI18n();
  const contenitore = useRef<HTMLDivElement>(null);
  const tornaA = useRef<Element | null>(null);

  // L'elenco arriva dal piu' recente al piu' vecchio: la scelta di partenza
  // che serve quasi sempre e' «le ultime due».
  const [idPrima, setIdPrima] = useState(() => versioni[1]?.id ?? versioni[0]?.id ?? "");
  const [idDopo, setIdDopo] = useState(() => versioni[0]?.id ?? "");
  const [carico, setCarico] = useState(false);
  const [errore, setErrore] = useState(false);
  const [confronto, setConfronto] = useState<ConfrontoVersioni | null>(null);
  const [pagina, setPagina] = useState(0);
  const [segni, setSegni] = useState(true);
  const [disegni, setDisegni] = useState<Record<string, RenderVersione>>({});
  const contenuti = useRef(new Map<string, Contenuto>());
  const giro = useRef(0);
  // Lo specchio dei disegni per l'effetto: metterli fra le dipendenze
  // rifarebbe partire l'effetto a ogni disegno finito, cioe' un giro senza
  // fine. Il riferimento si legge senza far ripartire niente.
  const disegniRef = useRef(disegni);
  disegniRef.current = disegni;

  const data = useCallback(
    (valore: string) =>
      new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(
        new Date(valore),
      ),
    [lang],
  );

  const etichettaVersione = useCallback(
    (v: VersioneInElenco) => `${v.name} · ${data(v.createdAt)}`,
    [data],
  );

  /**
   * Le due scelte si tengono in ordine di tempo da sole.
   *
   * Senza questo, i due menu accettano qualunque coppia e il confronto
   * risponde lo stesso — ma le etichette «versione precedente» e «versione
   * successiva» direbbero il falso, e con loro «Prima» e «Dopo» sopra i due
   * disegni. Un confronto letto al contrario e' peggio di nessun confronto:
   * fa credere che sia stato aggiunto quello che e' stato tolto.
   */
  const scegli = useCallback(
    (prossimaPrima: string, prossimaDopo: string) => {
      const quando = (id: string) => {
        const trovata = versioni.find((v) => v.id === id);
        return trovata ? new Date(trovata.createdAt).getTime() : 0;
      };
      const invertite = quando(prossimaPrima) > quando(prossimaDopo);
      setIdPrima(invertite ? prossimaDopo : prossimaPrima);
      setIdDopo(invertite ? prossimaPrima : prossimaDopo);
      setConfronto(null);
      setErrore(false);
      setCarico(false);
      // ⚠️ IL GIRO SI BRUCIA QUI, NON SOLO IN `avvia`. Senza questa riga una
      // lettura gia' partita continuava a essere valida: chi cambiava versione
      // mentre le due letture erano in volo si vedeva arrivare, un istante
      // dopo, il confronto della coppia PRECEDENTE — con i menu che ne
      // mostravano un'altra. Un confronto attribuito alla coppia sbagliata non
      // si vede che e' sbagliato: si legge e ci si crede.
      giro.current += 1;
    },
    [versioni],
  );

  // ── Chiusura, fuoco e tastiera ────────────────────────────────────────────
  // Il fuoco entra nella finestra all'apertura e torna da dove veniva alla
  // chiusura: senza, chi naviga da tastiera si ritrova in cima al documento e
  // deve rifare tutta la strada.
  useEffect(() => {
    tornaA.current = document.activeElement;
    contenitore.current?.focus();
    const precedente = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = precedente;
      const dove = tornaA.current;
      if (dove instanceof HTMLElement) dove.focus();
    };
  }, []);

  const suTasto = (evento: React.KeyboardEvent<HTMLDivElement>) => {
    if (evento.key === "Escape") {
      evento.stopPropagation();
      onClose();
      return;
    }
    if (evento.key !== "Tab") return;
    // Trappola del fuoco: dentro una finestra modale il tabulatore non deve
    // uscire sulla pagina sotto, che e' inerte e non si puo' usare.
    const dentro = contenitore.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), select, input, a[href], [tabindex]:not([tabindex="-1"])',
    );
    if (!dentro || dentro.length === 0) return;
    const primo = dentro[0];
    const ultimo = dentro[dentro.length - 1];
    if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primo.focus();
    } else if (evento.shiftKey && document.activeElement === primo) {
      evento.preventDefault();
      ultimo.focus();
    }
  };

  // ── Le due letture ────────────────────────────────────────────────────────
  const leggi = useCallback(
    async (id: string): Promise<Contenuto> => {
      const gia = contenuti.current.get(id);
      if (gia) return gia;
      const risposta = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(projectId)}/versions/${encodeURIComponent(id)}/content`,
      );
      if (!risposta.ok) throw new Error("contenuto");
      const corpo = await risposta.json();
      const contenuto: Contenuto = {
        json: typeof corpo?.data?.json === "string" ? corpo.data.json : "",
        width: Number(corpo?.data?.width) || 0,
        height: Number(corpo?.data?.height) || 0,
      };
      contenuti.current.set(id, contenuto);
      return contenuto;
    },
    [projectId],
  );

  const avvia = useCallback(async () => {
    if (!idPrima || !idDopo || idPrima === idDopo) return;
    setCarico(true);
    setErrore(false);
    setConfronto(null);
    setDisegni({});
    const mio = (giro.current += 1);
    try {
      const [a, b] = await Promise.all([leggi(idPrima), leggi(idDopo)]);
      if (mio !== giro.current) return;
      setConfronto(confrontaVersioni(a.json, b.json));
      setPagina(0);
    } catch {
      if (mio === giro.current) setErrore(true);
    } finally {
      if (mio === giro.current) setCarico(false);
    }
  }, [idPrima, idDopo, leggi]);

  const attiva: ConfrontoPagina | null = confronto?.pagine[pagina] ?? null;

  // ── I due disegni della pagina che si sta guardando ───────────────────────
  // Solo quella: un progetto da trenta pagine disegnato tutto in una volta
  // bloccherebbe la scheda per secondi, e di quelle trenta se ne guarda una.
  useEffect(() => {
    if (!attiva) return;
    let vivo = true;
    const lavoro = async () => {
      const lati: Array<[string, string | null, Contenuto | undefined]> = [
        [`${idPrima}:${pagina}`, attiva.jsonPrima, contenuti.current.get(idPrima)],
        [`${idDopo}:${pagina}`, attiva.jsonDopo, contenuti.current.get(idDopo)],
      ];
      // Chi e' gia' stato disegnato non si ridisegna: senza questo controllo
      // tornare su una pagina rifaceva tutto il lavoro da capo, tela Fabric
      // compresa.
      const daFare = lati.filter(
        ([chiave, json, contenuto]) => json !== null && contenuto && !disegniRef.current[chiave],
      );
      if (!daFare.length) return;
      const { rendiPaginaVersione } = await import(
        "@/features/editor/utils/rendi-versione"
      );
      for (const [chiave, json, contenuto] of daFare) {
        if (!vivo || json === null || !contenuto) continue;
        const esito = await rendiPaginaVersione(json, {
          width: contenuto.width,
          height: contenuto.height,
        });
        if (!vivo) return;
        setDisegni((prima) => scartaVecchi({ ...prima, [chiave]: esito }));
      }
    };
    void lavoro();
    return () => {
      vivo = false;
    };
  }, [attiva, idPrima, idDopo, pagina]);

  // Sul disegno di PRIMA si segna quello che c'era: cio' che e' sparito e da
  // dove e' partito quello che si e' spostato. Su quello di DOPO, quello che
  // c'e' adesso. Sono due domande diverse, e nessuna delle due si risponde
  // guardando un'immagine sola.
  const segniPrima = useMemo(() => {
    const out: Array<{ chiave: string; esito: EsitoOggetto; riquadro: Riquadro }> = [];
    for (const o of attiva?.oggetti ?? []) {
      if (!o.prima) continue;
      if (o.esito !== "rimosso" && o.esito !== "spostato") continue;
      out.push({ chiave: o.chiave, esito: o.esito, riquadro: o.prima });
    }
    return out;
  }, [attiva]);

  const segniDopo = useMemo(() => {
    const out: Array<{ chiave: string; esito: EsitoOggetto; riquadro: Riquadro }> = [];
    for (const o of attiva?.oggetti ?? []) {
      if (!o.dopo) continue;
      if (o.esito === "uguale" || o.esito === "rimosso") continue;
      out.push({ chiave: o.chiave, esito: o.esito, riquadro: o.dopo });
    }
    return out;
  }, [attiva]);

  const cambiati: OggettoConfronto[] = useMemo(
    () => (attiva?.oggetti ?? []).filter((o) => o.esito !== "uguale"),
    [attiva],
  );

  const nomePagina = (p: ConfrontoPagina) => {
    const proprio = (p.nomeDopo || p.nomePrima || "").trim();
    if (proprio) return proprio;
    const indice = p.indiceDopo ?? p.indicePrima ?? 0;
    return t("collab.comparePage", { n: indice + 1 });
  };

  const abbastanza = Boolean(idPrima && idDopo && idPrima !== idDopo);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[var(--sovrapposizione)] p-0 sm:p-6"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onClose();
      }}
    >
      <div
        ref={contenitore}
        data-testid="confronto-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confronto-titolo"
        tabIndex={-1}
        onKeyDown={suTasto}
        className="min-h-full w-full max-w-6xl bg-card p-4 outline-none sm:min-h-0 sm:rounded-2xl sm:p-6"
      >
        {/* Niente `flex-wrap`: a 375 px il titolo prendeva tutta la riga e la
            chiusura scavalcava sotto la descrizione, 107 px piu' in basso e dal
            lato opposto (misurato: y=81 a 1440 px, y=128 a 375 px). Il titolo ha
            `min-w-0` e manda a capo il proprio testo, il pulsante ha `shrink-0`:
            senza wrap restano sulla stessa riga a qualunque larghezza. */}
        <header className="flex items-start gap-3">
          <div className="mr-auto min-w-0">
            <h2 id="confronto-titolo" className="text-xl font-bold sm:text-2xl">
              {t("collab.compareTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("collab.compareSafe")}</p>
          </div>
          <button
            type="button"
            data-testid="confronto-chiudi"
            onClick={onClose}
            aria-label={t("collab.compareClose")}
            className="grid size-11 shrink-0 place-items-center rounded-xl border hover:bg-muted"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <label className="grid gap-1 text-sm font-medium">
            {t("collab.compareOlder")}
            <select
              data-testid="confronto-scelta-prima"
              value={idPrima}
              onChange={(evento) => scegli(evento.target.value, idDopo)}
              className="h-11 rounded-xl border bg-card px-3 text-base font-normal"
            >
              {versioni.map((v) => (
                <option key={v.id} value={v.id}>
                  {etichettaVersione(v)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {t("collab.compareNewer")}
            <select
              data-testid="confronto-scelta-dopo"
              value={idDopo}
              onChange={(evento) => scegli(idPrima, evento.target.value)}
              className="h-11 rounded-xl border bg-card px-3 text-base font-normal"
            >
              {versioni.map((v) => (
                <option key={v.id} value={v.id}>
                  {etichettaVersione(v)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            data-testid="confronto-avvia"
            onClick={() => void avvia()}
            disabled={!abbastanza || carico}
            className="inline-flex h-11 items-center justify-center gap-2 self-end rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50"
          >
            {carico ? <Loader2 className="size-4 animate-spin" /> : null}
            {t("collab.compareStart")}
          </button>
        </div>

        {!abbastanza ? (
          <p data-testid="confronto-serve-due" className="mt-3 text-sm text-amber-800">
            {t("collab.compareNeedTwo")}
          </p>
        ) : null}
        {/* `role="status"` e `role="alert"`: chi usa un lettore di schermo
            preme «Mostra le differenze» e il fuoco resta sul pulsante — senza
            un annuncio non saprebbe mai che il confronto e' pronto, ne' che e'
            fallito. */}
        {carico ? (
          <p className="mt-3 text-sm text-muted-foreground">{t("collab.compareLoading")}</p>
        ) : null}
        {errore ? (
          <p role="alert" data-testid="confronto-errore" className="mt-3 text-sm text-red-700">
            {t("collab.compareError")}
          </p>
        ) : null}

        {confronto ? (
          <div className="mt-5 space-y-4">
            {/* Il verdetto sta in una regione «viva»: chi usa un lettore di
                schermo preme «Mostra le differenze» e il fuoco resta sul
                pulsante — senza questo non saprebbe mai che il confronto e'
                pronto, ne' che cosa dice. */}
            {confronto.identiche ? (
              <p
                role="status"
                aria-live="polite"
                data-testid="confronto-identiche"
                className="rounded-xl border bg-muted p-4 text-base"
              >
                {t("collab.compareSame")}
              </p>
            ) : (
              <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-2">
                <Pastiglia esito="aggiunto" testo={`${t("collab.diffAdded")} ${confronto.conteggi.aggiunti}`} />
                <Pastiglia esito="rimosso" testo={`${t("collab.diffRemoved")} ${confronto.conteggi.rimossi}`} />
                <Pastiglia esito="spostato" testo={`${t("collab.diffMoved")} ${confronto.conteggi.spostati}`} />
                <Pastiglia esito="modificato" testo={`${t("collab.diffChanged")} ${confronto.conteggi.modificati}`} />
                <button
                  type="button"
                  data-testid="confronto-segni"
                  onClick={() => setSegni((v) => !v)}
                  aria-pressed={segni}
                  // `ms-auto`, non `ml-auto`: il margine deve stare sul bordo di
                  // USCITA, che in arabo e' a sinistra. Misurato con `dir="rtl"`:
                  // con `ml-auto` questo pulsante si fermava a meta' riga (x=870
                  // invece di 134), appoggiato alle pastiglie invece che al bordo.
                  className="ms-auto inline-flex h-11 items-center gap-2 rounded-xl border px-3 text-sm font-medium"
                >
                  {segni ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  {t("collab.diffMarks")}
                </button>
              </div>
            )}

            {confronto.pagineTroncate ? (
              <p className="text-sm text-amber-800">
                {t("collab.comparePagesCut", { n: confronto.pagine.length })}
              </p>
            ) : null}

            {confronto.pagine.length > 1 ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPagina((p) => Math.max(0, p - 1))}
                  disabled={pagina === 0}
                  aria-label={t("collab.diffBefore")}
                  className="grid size-11 shrink-0 place-items-center rounded-xl border disabled:opacity-40"
                >
                  <ChevronLeft className="size-5" />
                </button>
                {/* Pulsanti veri con `aria-current`, non un `tablist`: il
                    modello a schede pretende `tabpanel` e `aria-controls`, e
                    un ARIA a meta' e' peggio di nessun ARIA — annuncia una
                    struttura che poi non c'e'. */}
                <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto">
                  {confronto.pagine.map((p, i) => (
                    <button
                      key={p.chiave}
                      type="button"
                      aria-current={i === pagina ? "true" : undefined}
                      data-testid="confronto-pagina"
                      onClick={() => setPagina(i)}
                      className={cn(
                        "h-11 shrink-0 rounded-xl border px-3 text-sm font-medium",
                        i === pagina ? "border-primary bg-primary/10 text-marchio-testo" : "bg-card",
                      )}
                    >
                      {nomePagina(p)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setPagina((p) => Math.min(confronto.pagine.length - 1, p + 1))}
                  disabled={pagina >= confronto.pagine.length - 1}
                  aria-label={t("collab.diffAfter")}
                  className="grid size-11 shrink-0 place-items-center rounded-xl border disabled:opacity-40"
                >
                  <ChevronRight className="size-5" />
                </button>
              </div>
            ) : null}

            {attiva ? (
              <section data-testid="confronto-pagina-attiva" className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {attiva.stato === "aggiunta" ? (
                    <Pastiglia esito="aggiunto" testo={t("collab.comparePageAdded")} />
                  ) : null}
                  {attiva.stato === "rimossa" ? (
                    <Pastiglia esito="rimosso" testo={t("collab.comparePageRemoved")} />
                  ) : null}
                  {attiva.misuraCambiata ? (
                    <Pastiglia esito="modificato" testo={t("collab.comparePageResized")} />
                  ) : null}
                  {/* Una pagina che ha scavalcato le altre: e' una differenza
                      vera, e senza questa riga il confronto avrebbe risposto
                      «identiche» a un documento con la copertina in fondo. */}
                  {attiva.spostata ? (
                    <Pastiglia esito="spostato" testo={t("collab.diffMoved")} />
                  ) : null}
                  {/* Il nome nuovo accanto al vecchio dice piu' di qualunque
                      etichetta, e non costa una chiave in trentasei lingue. */}
                  {attiva.nomeCambiato ? (
                    <span data-testid="confronto-pagina-rinominata" className="text-sm text-foreground">
                      {(attiva.nomePrima || "—").trim()} → {(attiva.nomeDopo || "—").trim()}
                    </span>
                  ) : null}
                  {!attiva.perOggetti && attiva.motivo ? (
                    <Pastiglia esito="uguale" testo={t("collab.diffAsImages")} />
                  ) : null}
                </div>

                {!attiva.perOggetti && attiva.motivo ? (
                  <p data-testid="confronto-motivo" className="text-sm text-foreground">
                    {t(CHIAVI_MOTIVO[attiva.motivo])}
                  </p>
                ) : null}

                <div className="grid gap-4 md:grid-cols-2">
                  {attiva.jsonPrima !== null ? (
                    <Lato
                      testId="confronto-lato-prima"
                      titolo={t("collab.diffBefore")}
                      render={disegni[`${idPrima}:${pagina}`] ?? null}
                      foglio={attiva.foglioPrima}
                      segni={segniPrima}
                      mostraSegni={segni && attiva.perOggetti}
                    />
                  ) : null}
                  {attiva.jsonDopo !== null ? (
                    <Lato
                      testId="confronto-lato-dopo"
                      titolo={t("collab.diffAfter")}
                      render={disegni[`${idDopo}:${pagina}`] ?? null}
                      foglio={attiva.foglioDopo}
                      segni={segniDopo}
                      mostraSegni={segni && attiva.perOggetti}
                    />
                  ) : null}
                </div>

                {attiva.perOggetti ? (
                  <div>
                    <h3 className="text-base font-bold">{t("collab.diffObjects")}</h3>
                    {cambiati.length === 0 ? (
                      <p data-testid="confronto-niente" className="mt-2 text-sm text-muted-foreground">
                        {t("collab.diffNothing")}
                      </p>
                    ) : (
                      <ul data-testid="confronto-elenco" className="mt-2 divide-y rounded-xl border">
                        {cambiati.slice(0, MAX_IN_ELENCO).map((o) => (
                          <li key={o.chiave} data-testid="confronto-oggetto" data-esito={o.esito} className="flex flex-wrap items-center gap-2 p-3">
                            <Pastiglia esito={o.esito} testo={t(CHIAVI_ESITO[o.esito])} />
                            <span className="min-w-0 flex-1 truncate text-sm">
                              {o.etichetta || o.tipo}
                            </span>
                            {o.dettagli.length > 0 ? (
                              <span className="text-sm text-muted-foreground">
                                {o.dettagli.map((d) => t(CHIAVI_DETTAGLIO[d])).join(" · ")}
                              </span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                    {cambiati.length > MAX_IN_ELENCO ? (
                      <p className="mt-2 text-sm text-muted-foreground">
                        {`+${cambiati.length - MAX_IN_ELENCO}`}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
};
