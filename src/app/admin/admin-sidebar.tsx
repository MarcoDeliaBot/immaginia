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
import { useEffect, useRef, useState } from "react";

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
// ⚠️ NIENTE `scroll-snap` (tolto il 2/8, dopo averlo misurato). L'avevo messo
// perché lo scorrimento si fermasse su una voce intera invece che a metà
// parola. Sembrava gratis e non lo era: con `snap-mandatory` il browser
// riaggancia al punto d'aggancio più vicino DOPO ogni scorrimento, compreso
// quello che facciamo noi qui sotto per portare in vista l'area attiva.
// Misurato: chiedevo 295 (il massimo), lo snap riportava a 284, e «Sistema»
// sbordava di UN pixel — quindi restava marcata come non visibile. Fra un
// abbellimento e la garanzia che la voce scelta si veda, vince la garanzia.
// `[scrollbar-width:none]` resta: una barretta grigia sotto sei pulsanti è
// rumore su un telefono, e che si scorra si vede dall'ultima voce tagliata.
export const AdminSidebar = ({
  area,
  onChange,
}: {
  area: AreaAdmin;
  onChange: (a: AreaAdmin) => void;
}) => {
  const barra = useRef<HTMLElement | null>(null);

  // ── LA VOCE ATTIVA DEVE VEDERSI (2/8, difetto trovato in revisione) ──
  // Facendo scorrere la barra invece di mandarla a capo avevo rotto in
  // silenzio proprio la cosa per cui la barra esiste: aprire `?area=sistema`
  // mostrava le sezioni di Sistema con la barra ferma all'inizio, dove
  // «Sistema» sta fuori schermo e nessuna delle voci visibili risulta scelta.
  // Il link che doveva orientare disorientava.
  //
  // ⚠️ `scrollLeft` sulla barra e NON `scrollIntoView` sul pulsante: da 640px
  // in su la barra e' `sm:overflow-visible`, cioe' non e' un contenitore
  // scorrevole — `scrollIntoView` risalirebbe fino al documento e farebbe
  // saltare la PAGINA al caricamento. La guardia `scrollWidth > clientWidth`
  // e' anche la risposta al «serve solo su telefono»: su schermo largo e'
  // falsa da sola, senza dover indovinare un breakpoint in JavaScript.
  // ⚠️ I CONTI SI FANNO CON `getBoundingClientRect`, NON CON `offsetLeft`.
  // La prima versione usava `offsetLeft`, che è la distanza dall'`offsetParent`
  // — e la barra non è posizionata, quindi l'`offsetParent` è un antenato
  // qualsiasi: numeri che non c'entrano niente col contenitore che scorre.
  // Misurato in browser: «Sistema» restava fuori schermo esattamente come
  // prima della correzione. Ero convinto di averlo risolto perché il codice
  // *sembrava* giusto.
  //
  // E si allinea sempre a SINISTRA, anche quando la voce sborda a destra:
  // porta con sé anche le voci che vengono dopo, e il browser taglia da solo
  // al massimo scorrimento quando la voce è l'ultima. Allineare a destra
  // mostrerebbe la voce attaccata al bordo, che sembra tagliata.
  // ⚠️ E SI RIMISURA QUANDO ARRIVA IL CARATTERE. Terzo tentativo, e i primi due
  // li ho scoperti sbagliati solo misurando in browser:
  //   1º — `offsetLeft`, che è relativo all'`offsetParent` e non alla barra;
  //   2º — giusto nei conti, ma eseguito UNA VOLTA SOLA al montaggio, cioè
  //        mentre il testo è ancora nel carattere di ripiego. Con quello le sei
  //        etichette sono più strette, «Sistema» risultava a 291px invece che a
  //        536, e la barra si fermava a 275: un numero calcolato bene su una
  //        pagina che dopo mezzo secondo non esisteva più.
  // Un carattere self-hosted arriva SEMPRE dopo il primo disegno, quindi non è
  // un caso limite: è il caso normale. `document.fonts.ready` è il momento in
  // cui le larghezze diventano quelle vere; `resize` copre la rotazione del
  // telefono e lo zoom del browser.
  useEffect(() => {
    const nav = barra.current;
    if (!nav) return;
    const allinea = () => {
      if (nav.scrollWidth <= nav.clientWidth) return;
      const voce = nav.querySelector<HTMLElement>('[data-attiva="1"]');
      if (!voce) return;
      const bordoBarra = nav.getBoundingClientRect();
      const bordoVoce = voce.getBoundingClientRect();
      const inizio = bordoVoce.left - bordoBarra.left + nav.scrollLeft;
      const fine = inizio + bordoVoce.width;
      if (inizio < nav.scrollLeft || fine > nav.scrollLeft + nav.clientWidth) {
        nav.scrollLeft = Math.max(0, inizio - 8);
      }
    };
    allinea();
    // `?.` perché `document.fonts` non esiste ovunque, e una barra che non si
    // riallinea è meglio di una pagina che non monta.
    void document.fonts?.ready.then(allinea).catch(() => {});
    window.addEventListener("resize", allinea);
    return () => window.removeEventListener("resize", allinea);
  }, [area]);

  return (
  <nav
    ref={barra}
    data-testid="admin-sidebar"
    data-area={area}
    className="flex gap-2 overflow-x-auto rounded-2xl border bg-white p-2 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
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
            ? "inline-flex min-h-11 shrink-0 items-center rounded-xl bg-primary px-4 text-[15px] font-semibold text-white"
            : "inline-flex min-h-11 shrink-0 items-center rounded-xl px-4 text-[15px] font-medium text-slate-600 transition hover:bg-slate-100"
        }
      >
        {a.label}
      </button>
    ))}
  </nav>
  );
};
