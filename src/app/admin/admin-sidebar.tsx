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
// ⚠️ AGGIORNATO L'8/8 (fase 2 della grafica nuova). La barra a pastiglie
// orizzontali che stava in questo file NON C'È PIÙ: l'ha sostituita la rotaia
// da 264px di `admin-shell.tsx`, che vive nel layout. Qui restano le tre cose
// che non dipendono da come la barra è disegnata — l'elenco delle aree, il tipo,
// e il modo di leggere quale area è attiva.
//
// Il contesto sta QUI e non nel guscio di proposito: `page.tsx` chiama
// `useAreaAdmin`, il guscio fornisce il valore, e se i due si importassero a
// vicenda nascerebbe un anello. `AREE_ADMIN` era già di casa in questo file.
import { createContext, useContext, useEffect, useState } from "react";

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
interface StatoArea {
  area: AreaAdmin;
  cambia: (a: AreaAdmin) => void;
}

/** Lo fornisce `AdminShell`. `null` quando il guscio non c'è (per esempio in
 *  una prova che monta la sola pagina): allora si ricade sullo stato locale. */
export const ContestoArea = createContext<StatoArea | null>(null);

export const useAreaAdmin = () => {
  const dalGuscio = useContext(ContestoArea);
  const [areaLocale, setAreaLocale] = useState<AreaAdmin>("tutto");

  useEffect(() => {
    // Col guscio presente lo stato è suo: leggere l'indirizzo anche qui
    // vorrebbe dire tenere due verità sullo stesso dato.
    if (dalGuscio) return;
    setAreaLocale(valida(new URLSearchParams(window.location.search).get("area")));
  }, [dalGuscio]);

  const cambiaLocale = (nuova: AreaAdmin) => {
    setAreaLocale(nuova);
    // `replaceState` e non `push`: cambiare area non è una navigazione, e
    // riempire la cronologia costringerebbe a premere «indietro» dieci volte
    // per uscire dal pannello.
    const url = new URL(window.location.href);
    if (nuova === "tutto") url.searchParams.delete("area");
    else url.searchParams.set("area", nuova);
    window.history.replaceState(null, "", url.toString());
  };

  const area = dalGuscio ? dalGuscio.area : areaLocale;
  const cambia = dalGuscio ? dalGuscio.cambia : cambiaLocale;

  /** `true` se la sezione va mostrata: in «Tutto» si vede tutto. */
  const mostra = (di: AreaAdmin) => area === "tutto" || area === di;

  return { area, cambia, mostra };
};
