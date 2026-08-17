"use client";

// ─────────────────────────────────────────────────────────────────────────────
// UN CAMPO DELLE SEZIONI STORICHE (voce 44, 13/8)
//
// Cinque forme diverse — testo, paragrafo, righe del titolo, pulsante,
// immagine — e una regola sola che vale per tutte:
//
// ⚠️ **Il campo vuoto significa «lascia il testo che c'è», non «cancellalo».**
// Il testo attuale si vede come segnaposto, quindi si sa sempre che cosa si
// sta sostituendo. Non lo si mette come valore iniziale di proposito: se lo
// facessi, salvando finirebbero nel database trentasette copie di testi che
// stanno già nel codice, e la prima volta che qualcuno cambia il codice quelle
// copie diventerebbero vecchie senza che nessuno se ne accorga.
// ─────────────────────────────────────────────────────────────────────────────

import { Eraser, ImageOff, Plus, Trash2 } from "lucide-react";

import type { CampoSezione, RigaTitolo } from "@/lib/home-sezioni";
import type { AssetHome } from "@/lib/server/home-asset";

/** Che cosa c'è adesso in pagina, in questa lingua. */
export interface ValoreAttuale {
  testo?: string;
  righe?: RigaTitolo[];
  href?: string;
  immagine?: string;
}

interface Props {
  campo: CampoSezione;
  attuale: ValoreAttuale | undefined;
  /** Il valore scritto nel pannello, se c'è. */
  testo: string | RigaTitolo[] | undefined;
  href: string | undefined;
  immagine: string | undefined;
  immaginiDisponibili: AssetHome[];
  onTesto: (valore: string | RigaTitolo[] | undefined) => void;
  onHref: (valore: string | undefined) => void;
  onImmagine: (valore: string | undefined) => void;
}

const INPUT =
  "h-11 w-full rounded-lg border px-3 text-[16px]"; // ≥16px: sotto, i telefoni ingrandiscono la pagina da soli
const AREA = "w-full resize-y rounded-lg border px-3 py-2 text-[16px] leading-6";

const Intestazione = ({
  campo,
  modificato,
  onPulisci,
}: {
  campo: CampoSezione;
  modificato: boolean;
  onPulisci: () => void;
}) => (
  <div className="mb-1 flex items-center gap-2">
    <span className="text-[14.5px] font-medium text-adm-fg">{campo.etichetta}</span>
    {modificato && (
      <>
        <span className="rounded-full bg-adm-accento-soft px-2 py-0.5 text-[12.5px] font-semibold text-adm-accento-testo">
          riscritto
        </span>
        <button
          type="button"
          onClick={onPulisci}
          data-testid={`campo-pulisci-${campo.chiave}`}
          aria-label={`Rimetti il testo originale di ${campo.etichetta}`}
          className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border px-2 text-[13px] text-adm-muted transition hover:bg-adm-surface-2"
        >
          <Eraser className="size-3.5" aria-hidden="true" />
          Testo originale
        </button>
      </>
    )}
  </div>
);

const Righe = ({
  campo,
  righe,
  onTesto,
}: {
  campo: CampoSezione;
  righe: RigaTitolo[];
  onTesto: Props["onTesto"];
}) => {
  const cambia = (indice: number, patch: Partial<RigaTitolo>) =>
    onTesto(righe.map((r, i) => (i === indice ? { ...r, ...patch } : r)));

  return (
    <div className="flex flex-col gap-2">
      {/* Il titolo grande non è una frase: è fatto di righe, e una di loro è
          evidenziata. Modellarlo come una casella di testo unica vorrebbe dire
          o perdere gli a capo o farli scrivere con del markup — che è
          esattamente ciò che questa voce non fa. */}
      {righe.map((riga, indice) => (
        <div key={indice} className="flex items-center gap-2">
          <input
            value={riga.testo}
            maxLength={campo.max}
            data-testid={`campo-riga-${campo.chiave}-${indice}`}
            onChange={(e) => cambia(indice, { testo: e.target.value })}
            className={INPUT}
          />
          <label className="flex shrink-0 items-center gap-1.5 text-[13.5px] text-adm-muted">
            <input
              type="checkbox"
              checked={riga.evidenzia}
              data-testid={`campo-riga-evidenzia-${campo.chiave}-${indice}`}
              onChange={(e) => cambia(indice, { evidenzia: e.target.checked })}
              className="size-4"
            />
            evidenzia
          </label>
          <button
            type="button"
            aria-label={`Togli la riga ${indice + 1}`}
            data-testid={`campo-riga-togli-${campo.chiave}-${indice}`}
            onClick={() => onTesto(righe.filter((_, i) => i !== indice))}
            className="grid size-9 shrink-0 place-items-center rounded-lg border text-adm-guasto"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
      {righe.length < 6 && (
        <button
          type="button"
          data-testid={`campo-riga-aggiungi-${campo.chiave}`}
          onClick={() => onTesto([...righe, { testo: "", evidenzia: false }])}
          className="inline-flex h-10 w-fit items-center gap-1.5 rounded-lg border border-dashed px-3 text-[14px] text-adm-muted"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Aggiungi una riga
        </button>
      )}
    </div>
  );
};

const Immagine = ({
  campo,
  scelta,
  attuale,
  disponibili,
  onImmagine,
}: {
  campo: CampoSezione;
  scelta: string | undefined;
  attuale: string | undefined;
  disponibili: AssetHome[];
  onImmagine: Props["onImmagine"];
}) => (
  <div>
    {/* ⚠️ Un elenco, non una casella dove scrivere un indirizzo. Il perché sta
        in `lib/server/home-asset.ts`: un indirizzo libero metterebbe sulla
        pagina più vista del sito una richiesta a un server di terzi. */}
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        data-testid={`campo-immagine-nessuna-${campo.chiave}`}
        onClick={() => onImmagine(undefined)}
        className={`flex h-[74px] w-[74px] flex-col items-center justify-center gap-1 rounded-lg border text-[12px] ${
          scelta ? "text-adm-muted" : "border-adm-accento-testo bg-adm-accento-soft text-adm-accento-testo"
        }`}
      >
        <ImageOff className="size-4" aria-hidden="true" />
        originale
      </button>
      {/* ⚠️ Lo sfondo e non un `<img>`, e non è per aggirare una regola di
          lint: queste sono **miniature di scelta**, e il nome dell'immagine è
          già scritto nel pulsante che le contiene. Un `<img>` con `alt`
          ripeterebbe a un lettore di schermo la stessa parola due volte; con
          `aria-label` sul pulsante la si dice una volta sola. */}
      {disponibili.map((asset) => (
        <button
          key={asset.file}
          type="button"
          title={`${asset.file} · ${asset.kb} kB`}
          aria-label={`Scegli ${asset.etichetta}`}
          aria-pressed={scelta === asset.file}
          data-testid={`campo-immagine-${campo.chiave}-${asset.file}`}
          onClick={() => onImmagine(asset.file)}
          style={{ backgroundImage: `url('${asset.file}')` }}
          className={`h-[74px] w-[74px] overflow-hidden rounded-lg border bg-cover bg-center ${
            scelta === asset.file ? "border-adm-accento-testo ring-2 ring-adm-accento-testo" : ""
          }`}
        />
      ))}
    </div>
    {!disponibili.length && (
      <p className="text-[13.5px] text-adm-muted">
        Nessuna immagine disponibile nel catalogo.
      </p>
    )}
    {!scelta && attuale && (
      <p className="mt-1 text-[13px] text-adm-muted">Adesso: {attuale}</p>
    )}
  </div>
);

export const AdminHomeCampo = ({
  campo,
  attuale,
  testo,
  href,
  immagine,
  immaginiDisponibili,
  onTesto,
  onHref,
  onImmagine,
}: Props) => {
  // ⚠️ Un campo che in QUESTA lingua non esiste si mostra spento, non si
  // nasconde: sapere che «Come funziona» non c'è in giapponese è
  // un'informazione. Nasconderlo lascerebbe credere che il pannello sia
  // incompleto, e riscrivere un testo che non arriverà mai a un browser è il
  // difetto per cui questa voce è in coda.
  if (!attuale) {
    return (
      <div
        data-testid={`campo-assente-${campo.chiave}`}
        className="rounded-lg border border-dashed bg-adm-surface-2 px-3 py-2 opacity-70"
      >
        <span className="text-[14px] font-medium text-adm-fg">{campo.etichetta}</span>
        <p className="text-[13.5px] text-adm-muted">
          Non c&apos;è in questa lingua: non comparirebbe da nessuna parte.
        </p>
      </div>
    );
  }

  const modificato =
    (Array.isArray(testo) ? testo.length > 0 : Boolean(testo)) ||
    Boolean(href) ||
    Boolean(immagine);

  const pulisci = () => {
    onTesto(undefined);
    onHref(undefined);
    onImmagine(undefined);
  };

  return (
    <div data-testid={`campo-${campo.chiave}`}>
      <Intestazione campo={campo} modificato={modificato} onPulisci={pulisci} />

      {campo.tipo === "righe" && (
        <Righe
          campo={campo}
          righe={
            Array.isArray(testo) && testo.length
              ? testo
              : (attuale.righe ?? [{ testo: "", evidenzia: false }])
          }
          onTesto={onTesto}
        />
      )}

      {campo.tipo === "immagine" && (
        <Immagine
          campo={campo}
          scelta={immagine}
          attuale={attuale.immagine}
          disponibili={immaginiDisponibili}
          onImmagine={onImmagine}
        />
      )}

      {(campo.tipo === "testo" || campo.tipo === "azione") && (
        <input
          value={typeof testo === "string" ? testo : ""}
          maxLength={campo.max}
          placeholder={attuale.testo ?? ""}
          data-testid={`campo-testo-${campo.chiave}`}
          onChange={(e) => onTesto(e.target.value || undefined)}
          className={INPUT}
        />
      )}

      {campo.tipo === "paragrafo" && (
        <textarea
          value={typeof testo === "string" ? testo : ""}
          maxLength={campo.max}
          rows={2}
          placeholder={attuale.testo ?? ""}
          data-testid={`campo-testo-${campo.chiave}`}
          onChange={(e) => onTesto(e.target.value || undefined)}
          className={AREA}
        />
      )}

      {(campo.tipo === "azione" || campo.tipo === "destinazione") && (
        <div className="mt-1.5">
          <span className="text-[13.5px] text-adm-muted">
            Dove porta {campo.tipo === "destinazione" ? "" : "il pulsante"} — solo
            indirizzi interni, es. <code>/modelli</code> o <code>#gratis</code>
          </span>
          <input
            value={href ?? ""}
            maxLength={200}
            placeholder={attuale.href ?? "/"}
            data-testid={`campo-href-${campo.chiave}`}
            onChange={(e) => onHref(e.target.value || undefined)}
            className={`${INPUT} mt-1`}
          />
        </div>
      )}
    </div>
  );
};
