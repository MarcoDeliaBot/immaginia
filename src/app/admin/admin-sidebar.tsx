"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA BARRA LATERALE DEL PANNELLO (30/7 — richiesta di Marco del 29/7).
//
// ── IL PROBLEMA, DETTO COM'ERA ──
// Il pannello è **diciassette riquadri impilati**. Cinque sezioni analitiche
// hanno un dispatcher dal 28/7; le altre dodici — migrazione, storage, SMTP,
// editor pagine, antifrode, blog, recupero, manutenzione, sistema, ticket… —
// sono una sopra l'altra, e sono state rese richiudibili «perché il pulsante
// che serviva c'era e non si trovava».
//
// ── PERCHÉ UNA BARRA E NON DODICI RIQUADRI ──
// La ragione principale non è l'ordine: è che **un'area si può mandare per
// link**. `?area=blog` apre il pannello direttamente lì. Senza, l'unico modo di
// dire a qualcuno dove guardare è «scorri fino a metà pagina».
//
// ── LE AREE SONO DATI, NON JSX ──
// Il primo passo che la roadmap chiedeva: «enumerare **tutte** le aree come
// dati, non solo le cinque analitiche». Sono qui sotto, in un elenco. Aggiungere
// una sezione al pannello vuol dire aggiungere una riga qui — e se qualcuno se
// ne dimentica, la sezione resta visibile in «Tutto», non sparisce.
//
// ── «TUTTO» ESISTE DI PROPOSITO ──
// È la voce predefinita, e mostra il pannello com'era. Chi arriva senza sapere
// dove guardare non deve prima imparare la tassonomia; e chi cerca col Ctrl+F
// del browser continua a trovare tutto in una schermata sola, che è un modo di
// usare questa pagina che non voglio togliere.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";

/** Un'area = un gruppo di sezioni. `null` come id significa «Tutto». */
export const AREE_ADMIN = [
  { id: "tutto", label: "Tutto" },
  { id: "numeri", label: "Numeri" },
  { id: "persone", label: "Persone" },
  { id: "contenuti", label: "Contenuti" },
  { id: "moderazione", label: "Moderazione" },
  { id: "sistema", label: "Sistema" },
] as const;

export type AreaAdmin = (typeof AREE_ADMIN)[number]["id"];

const valida = (v: string | null): AreaAdmin =>
  (AREE_ADMIN.find((a) => a.id === v)?.id ?? "tutto") as AreaAdmin;

/**
 * L'area attiva, letta dall'indirizzo.
 *
 * Si legge in un EFFETTO e non durante il render: sul server `window` non
 * esiste, e leggerlo lì darebbe due HTML diversi fra server e browser. È lo
 * stesso difetto già evitato col `?cestino=1` della Dashboard (rel. 52).
 */
export const useAreaAdmin = () => {
  const [area, setArea] = useState<AreaAdmin>("tutto");

  useEffect(() => {
    setArea(valida(new URLSearchParams(window.location.search).get("area")));
  }, []);

  const cambia = (nuova: AreaAdmin) => {
    setArea(nuova);
    // `replaceState` e non `push`: cambiare area non è una navigazione, e
    // riempire la cronologia costringerebbe a premere «indietro» dieci volte
    // per uscire dal pannello.
    const url = new URL(window.location.href);
    if (nuova === "tutto") url.searchParams.delete("area");
    else url.searchParams.set("area", nuova);
    window.history.replaceState(null, "", url.toString());
  };

  /** `true` se la sezione va mostrata: in «Tutto» si vede tutto. */
  const mostra = (di: AreaAdmin) => area === "tutto" || area === di;

  return { area, cambia, mostra };
};

// ── SUL TELEFONO SCORRE, NON VA A CAPO (2/8) ──
// Misurata a 375px prima di toccarla: sei voci in `flex-wrap` diventavano TRE
// righe alte 300px in tutto — mezza schermata spesa per un menu, prima ancora
// di vedere un dato. E ogni pulsante era alto 39px, sotto i 44 sui cui si
// tocca senza sbagliare.
// La cura non è rimpicciolire (peggiorerebbe il tocco): è togliere l'andare a
// capo e lasciar scorrere la barra di lato, dentro il suo contenitore. Una
// riga sola, alta 52px, con le voci alla loro misura. Da 640px in su non c'è
// niente da scorrere e la barra torna quella di prima.
// `snap-x` perché lo scorrimento si fermi su una voce intera e non a metà
// parola; `[scrollbar-width:none]` perché una barretta grigia sotto sei
// pulsanti è rumore su un telefono, e il fatto che si scorra si vede
// dall'ultima voce tagliata a destra.
export const AdminSidebar = ({
  area,
  onChange,
}: {
  area: AreaAdmin;
  onChange: (a: AreaAdmin) => void;
}) => (
  <nav
    data-testid="admin-sidebar"
    data-area={area}
    className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-2xl border bg-white p-2 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
  >
    {AREE_ADMIN.map((a) => (
      <button
        key={a.id}
        type="button"
        data-testid={`admin-area-${a.id}`}
        data-attiva={area === a.id ? "1" : "0"}
        onClick={() => onChange(a.id)}
        className={
          area === a.id
            ? "inline-flex min-h-11 shrink-0 snap-start items-center rounded-xl bg-primary px-4 text-[15px] font-semibold text-white"
            : "inline-flex min-h-11 shrink-0 snap-start items-center rounded-xl px-4 text-[15px] font-medium text-slate-600 transition hover:bg-slate-100"
        }
      >
        {a.label}
      </button>
    ))}
  </nav>
);
