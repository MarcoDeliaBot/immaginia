"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LE SEZIONI STORICHE DELLA HOMEPAGE, DAL PANNELLO (voce 44, 13/8)
//
// Fino a oggi da qui si **aggiungevano** sezioni nuove alla home; le sette
// storiche — apertura, vantaggi, funzioni gratuite, come funziona, modelli,
// beta, chiusura — stavano nel codice. Adesso si cambiano testi, pulsanti,
// immagini, ordine e visibilità.
//
// Tre scelte che contano più delle funzioni:
//
// · **Si lavora su UNA lingua per volta.** Le home sono trentasette e i testi
//   sono salvati per lingua: una riscrittura fatta qui vale solo per la lingua
//   scelta. È il contrario di come funzionava la riscrittura del 26/7, che
//   valeva per tutte insieme — e per questo un titolo battuto in italiano
//   compariva anche sulla home giapponese.
//
// · **Prima la bozza, poi la pubblicazione.** «Salva bozza» non cambia niente
//   per i visitatori; «Anteprima» apre la home resa con la bozza; «Pubblica» la
//   dà al mondo. La homepage è la pagina più vista del sito: cambiarla non deve
//   poter essere l'effetto collaterale di aver digitato.
//
// · **Nascondere non cancella.** Una sezione tolta resta con tutto il suo
//   testo: ci si ripensa senza riscriverla.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  ExternalLink,
  History,
  Languages,
  RotateCcw,
  Save,
  Send,
} from "lucide-react";

import { adminHeaders } from "./admin-types";
import { AdminHomeCampo, type ValoreAttuale } from "./admin-home-campo";
import {
  migraRiscrittureVecchie,
  risolviOrdine,
  type RigaTitolo,
  type SezioneStorica,
  type SezioniHome,
} from "@/lib/home-sezioni";
import type { AssetHome } from "@/lib/server/home-asset";

export interface LinguaHome {
  codice: string;
  etichetta: string;
}

export interface VersioneHome {
  id: string;
  createdAt: string;
  stato: "bozza" | "pubblicata";
}

interface Props {
  adminKey: string;
  sezioni: SezioneStorica[];
  lingue: LinguaHome[];
  immagini: AssetHome[];
  versioni: VersioneHome[];
  /** Il modello attualmente in bozza (o pubblicato, se non c'è una bozza). */
  modello: SezioniHome | null;
  bozzaViva: boolean;
  /**
   * Le riscritture del 26/7, se ce ne sono di salvate. Sanno cambiare titolo e
   * primo paragrafo di cinque sezioni, **per tutte le lingue insieme**: sono la
   * versione povera di questo pannello, e si possono portare dentro il modello
   * nuovo con un pulsante.
   */
  riscrittureVecchie?: Record<string, { heading?: string; body?: string }>;
  /** Salva o pubblica: la decide il chiamante, che possiede il resto della pagina. */
  onSalva: (modello: SezioniHome, stato: "bozza" | "pubblicata") => Promise<boolean>;
  onRipristina: (versionId: string) => Promise<boolean>;
}

const VUOTO: SezioniHome = {
  testi: {},
  azioni: {},
  immagini: {},
  ordine: [],
  nascoste: [],
};

interface Quadro {
  lingua: string;
  sezioni: string[];
  valori: Record<string, ValoreAttuale>;
}

export const AdminHomeSezioni = ({
  adminKey,
  sezioni,
  lingue,
  immagini,
  versioni,
  modello,
  bozzaViva,
  riscrittureVecchie,
  onSalva,
  onRipristina,
}: Props) => {
  // ⚠️ Non l'italiano: la lingua predefinita delle home è quella che vede chi
  // apre www.immaginia.com senza dire da dove arriva. Il pannello è in
  // italiano, la home no.
  const [lingua, setLingua] = useState("en_us");
  const [stato, setStato] = useState<SezioniHome>(modello ?? VUOTO);
  const [quadro, setQuadro] = useState<Quadro | null>(null);
  const [caricando, setCaricando] = useState(false);
  const [inCorso, setInCorso] = useState<"" | "bozza" | "pubblica" | "ripristino">("");
  const [storiaAperta, setStoriaAperta] = useState(false);
  const [sporco, setSporco] = useState(false);

  useEffect(() => {
    setStato(modello ?? VUOTO);
    setSporco(false);
  }, [modello]);

  // I testi che ci sono ADESSO in quella lingua: si leggono dalla pagina vera,
  // non da una copia. Vedi `lib/server/home-valori.ts`.
  const caricaQuadro = useCallback(
    async (codice: string) => {
      setCaricando(true);
      try {
        const risposta = await fetch(`/api/admin/pages/home/lingua/${codice}`, {
          headers: adminHeaders(adminKey),
        });
        if (!risposta.ok) {
          setQuadro(null);
          return;
        }
        const corpo = await risposta.json();
        setQuadro({
          lingua: codice,
          sezioni: Array.isArray(corpo?.sezioni) ? corpo.sezioni : [],
          valori: corpo?.valori ?? {},
        });
      } catch {
        setQuadro(null);
      } finally {
        setCaricando(false);
      }
    },
    [adminKey],
  );

  useEffect(() => {
    void caricaQuadro(lingua);
  }, [caricaQuadro, lingua]);

  const ordine = useMemo(() => risolviOrdine(stato.ordine), [stato.ordine]);
  const nascoste = useMemo(() => new Set(stato.nascoste), [stato.nascoste]);
  const perId = useMemo(
    () => new Map(sezioni.map((sezione) => [sezione.id, sezione])),
    [sezioni],
  );

  const cambia = (patch: Partial<SezioniHome>) => {
    setStato((corrente) => ({ ...corrente, ...patch }));
    setSporco(true);
  };

  const scriviTesto = (chiave: string, valore: string | RigaTitolo[] | undefined) => {
    const perLingua = { ...(stato.testi[lingua] ?? {}) };
    if (valore === undefined || (Array.isArray(valore) && !valore.length)) {
      delete perLingua[chiave];
    } else {
      perLingua[chiave] = valore;
    }
    const testi = { ...stato.testi };
    if (Object.keys(perLingua).length) testi[lingua] = perLingua;
    else delete testi[lingua];
    cambia({ testi });
  };

  const scriviMappa = (
    campo: "azioni" | "immagini",
    chiave: string,
    valore: string | undefined,
  ) => {
    const mappa = { ...stato[campo] };
    if (valore === undefined || valore === "") delete mappa[chiave];
    else mappa[chiave] = valore;
    cambia({ [campo]: mappa });
  };

  const sposta = (id: string, direzione: -1 | 1) => {
    const nuovo = [...ordine];
    const da = nuovo.indexOf(id);
    const a = da + direzione;
    if (a < 0 || a >= nuovo.length) return;
    [nuovo[da], nuovo[a]] = [nuovo[a], nuovo[da]];
    cambia({ ordine: nuovo });
  };

  const mostraNascondi = (id: string) => {
    const nuove = nascoste.has(id)
      ? stato.nascoste.filter((x) => x !== id)
      : [...stato.nascoste, id];
    cambia({ nascoste: nuove });
  };

  // ⚠️ Nascondere TUTTO non è una scelta editoriale: è una home vuota. Il
  // server lo impedisce comunque (vedi `sezioniVisibili`), ma dirlo qui evita
  // di far premere «Pubblica» a chi crede di aver fatto una cosa che non
  // succederà.
  const tutteNascoste = ordine.every((id) => nascoste.has(id));

  const salva = async (destinazione: "bozza" | "pubblicata") => {
    setInCorso(destinazione === "bozza" ? "bozza" : "pubblica");
    const fatto = await onSalva(stato, destinazione);
    if (fatto) setSporco(false);
    setInCorso("");
  };

  return (
    <fieldset
      className="mt-6 rounded-xl border p-4"
      data-testid="admin-home-sezioni"
    >
      <legend className="px-2 text-[15px] font-semibold text-adm-fg">
        Sezioni storiche della homepage
      </legend>

      <p className="text-[14px] leading-6 text-adm-muted">
        Cambia testi, pulsanti, immagini, ordine e visibilità delle sezioni che
        la home ha da sempre. Si salvano <b>contenuti</b>, non codice.
      </p>

      {/* ── LA LINGUA ────────────────────────────────────────────────────── */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Languages className="size-4 text-adm-accento-testo" aria-hidden="true" />
        <label className="text-[14.5px] font-medium text-adm-fg" htmlFor="home-lingua">
          Lingua della home
        </label>
        <select
          id="home-lingua"
          data-testid="home-lingua"
          value={lingua}
          onChange={(e) => setLingua(e.target.value)}
          className="h-11 rounded-lg border px-3 text-[16px]"
        >
          {lingue.map((voce) => (
            <option key={voce.codice} value={voce.codice}>
              {voce.codice} — {voce.etichetta}
            </option>
          ))}
        </select>
        {caricando && (
          <span className="text-[13.5px] text-adm-muted">leggo la pagina…</span>
        )}
      </div>

      <p className="mt-2 text-[13.5px] leading-6 text-adm-muted">
        ⚠️ Quello che scrivi vale <b>solo per questa lingua</b>. Le altre
        trentasei restano con i loro testi: una frase scritta qui in italiano non
        comparirà sulla home giapponese.
      </p>

      {/* ── LE RISCRITTURE VECCHIE ────────────────────────────────────────
          Ci sono solo se qualcuno ne aveva salvate. Portarle dentro il modello
          nuovo le copia **in tutte le lingue**, ed è voluto: erano applicate
          dopo la traduzione, quindi comparivano già ovunque. Copiarle solo
          sull'italiano sarebbe più corretto e cambierebbe ciò che vedono i
          visitatori oggi — che è la cosa che questa migrazione non deve fare.
          Da lì in poi si correggono una lingua alla volta. */}
      {riscrittureVecchie && Object.keys(riscrittureVecchie).length > 0 && (
        <div
          data-testid="home-riscritture-vecchie"
          className="mt-3 rounded-xl border border-adm-accento-testo bg-adm-accento-soft px-4 py-3"
        >
          <p className="text-[14px] leading-6 text-adm-accento-testo">
            Ci sono <b>{Object.keys(riscrittureVecchie).length} riscritture</b> del
            vecchio editor, che valgono per tutte le lingue insieme. Portandole
            qui vengono copiate lingua per lingua — <b>si vede tutto e non cambia
            niente</b> per chi visita — e da lì si correggono una alla volta.
          </p>
          <button
            type="button"
            data-testid="home-migra-vecchie"
            onClick={() => {
              const migrate = migraRiscrittureVecchie(
                riscrittureVecchie,
                lingue.map((l) => l.codice),
              );
              // ⚠️ Non si sovrascrive ciò che è già stato scritto qui dentro:
              // il modello nuovo vince sempre sul vecchio.
              const testi = { ...stato.testi };
              for (const [codice, campi] of Object.entries(migrate.testi)) {
                testi[codice] = { ...campi, ...(testi[codice] ?? {}) };
              }
              cambia({ testi });
            }}
            className="mt-2 inline-flex h-11 items-center rounded-xl border border-adm-accento-testo px-4 text-[14.5px] font-medium text-adm-accento-testo"
          >
            Portale nel modello nuovo
          </button>
        </div>
      )}

      {/* ── LE SEZIONI ───────────────────────────────────────────────────── */}
      <div className="mt-4 flex flex-col gap-3">
        {ordine.map((id, indice) => {
          const sezione = perId.get(id);
          if (!sezione) return null;
          const presente = quadro?.sezioni.includes(id) ?? true;
          const nascosta = nascoste.has(id);
          return (
            <div
              key={id}
              data-testid={`home-sezione-${id}`}
              className={`rounded-xl border p-4 ${
                nascosta ? "bg-adm-surface-2 opacity-75" : "bg-adm-surface"
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[15px] font-semibold text-adm-fg">
                    {indice + 1}. {sezione.etichetta}
                    {nascosta && " · nascosta"}
                  </span>
                  <p className="text-[13.5px] leading-6 text-adm-muted">
                    {sezione.descrizione}
                  </p>
                  {!presente && (
                    <p
                      data-testid={`home-sezione-assente-${id}`}
                      className="text-[13.5px] font-medium text-adm-allerta"
                    >
                      Questa sezione non esiste nella lingua scelta: qui non si
                      vede, e riscriverla non cambierebbe niente.
                    </p>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    aria-label={`Sposta ${sezione.etichetta} su`}
                    data-testid={`home-su-${id}`}
                    onClick={() => sposta(id, -1)}
                    disabled={indice === 0}
                    className="grid size-10 place-items-center rounded-lg border disabled:opacity-40"
                  >
                    <ChevronUp className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Sposta ${sezione.etichetta} giù`}
                    data-testid={`home-giu-${id}`}
                    onClick={() => sposta(id, 1)}
                    disabled={indice === ordine.length - 1}
                    className="grid size-10 place-items-center rounded-lg border disabled:opacity-40"
                  >
                    <ChevronDown className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={
                      nascosta
                        ? `Mostra ${sezione.etichetta}`
                        : `Nascondi ${sezione.etichetta}`
                    }
                    data-testid={`home-visibile-${id}`}
                    onClick={() => mostraNascondi(id)}
                    className="grid size-10 place-items-center rounded-lg border"
                  >
                    {nascosta ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid gap-3">
                {sezione.campi.map((campo) => (
                  <AdminHomeCampo
                    key={campo.chiave}
                    campo={campo}
                    attuale={
                      campo.variabileCss
                        ? // La foto della campagna non sta nel markup: è una
                          // variabile CSS, quindi non c'è un «valore attuale»
                          // da leggere in pagina. Si mostra comunque.
                          { immagine: undefined }
                        : quadro?.valori[campo.chiave]
                    }
                    testo={stato.testi[lingua]?.[campo.chiave]}
                    href={stato.azioni[campo.chiave]}
                    immagine={stato.immagini[campo.chiave]}
                    immaginiDisponibili={immagini}
                    onTesto={(v) => scriviTesto(campo.chiave, v)}
                    onHref={(v) => scriviMappa("azioni", campo.chiave, v)}
                    onImmagine={(v) => scriviMappa("immagini", campo.chiave, v)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {tutteNascoste && (
        <p
          data-testid="home-tutte-nascoste"
          className="mt-4 rounded-xl border border-adm-guasto-bordo bg-adm-guasto-soft px-4 py-3 text-[14px] text-adm-guasto"
        >
          Sono nascoste tutte le sezioni: sarebbe una homepage vuota. Il sito le
          rimetterà tutte, quindi questa scelta non avrà effetto — mostrane
          almeno una.
        </p>
      )}

      {/* ── BOZZA · ANTEPRIMA · PUBBLICA ─────────────────────────────────── */}
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t pt-4">
        <button
          type="button"
          data-testid="home-salva-bozza"
          onClick={() => void salva("bozza")}
          disabled={Boolean(inCorso)}
          className="inline-flex h-12 items-center gap-2 rounded-xl border px-4 text-[15px] font-medium transition hover:bg-adm-surface-2 disabled:opacity-50"
        >
          <Save className="size-4" aria-hidden="true" />
          {inCorso === "bozza" ? "Salvo…" : "Salva bozza"}
        </button>
        <a
          href={`/admin/anteprima/${lingua}`}
          target="_blank"
          rel="noreferrer"
          data-testid="home-anteprima"
          className="inline-flex h-12 items-center gap-2 rounded-xl border px-4 text-[15px] font-medium transition hover:bg-adm-surface-2"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          Anteprima della bozza
        </a>
        <button
          type="button"
          data-testid="home-pubblica"
          onClick={() => void salva("pubblicata")}
          disabled={Boolean(inCorso)}
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-adm-accento px-5 text-[16px] font-semibold text-adm-su-accento disabled:opacity-50"
        >
          <Send className="size-4" aria-hidden="true" />
          {inCorso === "pubblica" ? "Pubblico…" : "Pubblica"}
        </button>
        {sporco && (
          <span
            data-testid="home-sporco"
            className="text-[14px] font-medium text-adm-allerta"
          >
            Modifiche non ancora salvate
          </span>
        )}
        {!sporco && bozzaViva && (
          <span
            data-testid="home-bozza-viva"
            className="text-[14px] font-medium text-adm-accento-testo"
          >
            C&apos;è una bozza non pubblicata
          </span>
        )}
      </div>

      {/* ── LA STORIA, E IL RITORNO INDIETRO ─────────────────────────────── */}
      {versioni.length > 0 && (
        <div className="mt-4 border-t pt-4">
          <button
            type="button"
            data-testid="home-storia"
            onClick={() => setStoriaAperta((x) => !x)}
            className="inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-[14.5px] font-medium transition hover:bg-adm-surface-2"
          >
            <History className="size-4" aria-hidden="true" />
            {versioni.length} versioni conservate
          </button>
          {storiaAperta && (
            <ul className="mt-3 flex flex-col gap-2">
              {versioni.map((versione) => (
                <li
                  key={versione.id}
                  data-testid={`home-versione-${versione.id}`}
                  className="flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2"
                >
                  <span className="text-[14px] text-adm-fg">
                    {versione.createdAt.replace("T", " ").replace("Z", "")}
                  </span>
                  <span className="rounded-full border px-2 py-0.5 text-[12.5px] text-adm-muted">
                    {versione.stato}
                  </span>
                  <button
                    type="button"
                    data-testid={`home-ripristina-${versione.id}`}
                    onClick={async () => {
                      setInCorso("ripristino");
                      await onRipristina(versione.id);
                      setInCorso("");
                    }}
                    disabled={Boolean(inCorso)}
                    className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-[14px] font-medium disabled:opacity-50"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Ripristina
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[13px] leading-6 text-adm-muted">
            Ripristinare <b>pubblica una copia</b> di quella versione: non
            cancella niente, quindi anche un ripristino sbagliato si annulla
            ripristinando la versione di prima.
          </p>
        </div>
      )}
    </fieldset>
  );
};
