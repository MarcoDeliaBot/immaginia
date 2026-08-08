"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL GUSCIO DELLA CONSOLE (fase 2, 8/8)
//
// Traduce il guscio del prototipo `design/immaginia-admin.html`: rotaia da
// 264px con le voci raggruppate e l'indicatore dell'attiva, testata appiccicata
// con lente, contrassegno dell'ambiente, tema e notifiche, e — sotto i 920px —
// la rotaia che diventa un cassetto con la tendina e l'hamburger.
//
// ── PERCHÉ L'AREA VIVE QUI E NON PIÙ IN `page.tsx` ──
// La rotaia sta nel layout e il contenuto nella pagina: sono due alberi diversi,
// e finché lo stato dell'area stava dentro la pagina la rotaia non poteva
// cambiarlo. Adesso lo stato sta qui e viaggia in un contesto; `useAreaAdmin`
// lo legge, quindi `page.tsx` non si accorge di niente e continua a chiamare
// `mostra(...)` come prima.
//
// ⚠️ NIENTE `scrollIntoView`, come vietato dal prompt e già pagato il 2/8: su
// una barra che non è un contenitore scorrevole risale fino al documento e fa
// saltare la PAGINA al caricamento. Si scrive `scrollTop` a mano, e solo quando
// c'è davvero qualcosa da scorrere.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

import { GRUPPI_NAV } from "./admin-nav";
import { InterruttoreTema } from "./admin-tema";
import { PaletteComandi } from "./admin-comandi";
import { AREE_ADMIN, ContestoArea, type AreaAdmin } from "./admin-sidebar";
import { FornitoreAvvisi } from "./admin-ui-livelli";

import type { Ambiente } from "@/lib/ambiente-esecuzione";

const valida = (v: string | null): AreaAdmin =>
  (AREE_ADMIN.find((a) => a.id === v)?.id ?? "tutto") as AreaAdmin;

export const AdminShell = ({
  ambiente,
  children,
}: {
  ambiente: Ambiente;
  children: React.ReactNode;
}) => {
  const [area, setArea] = useState<AreaAdmin>("tutto");
  const [cassetto, setCassetto] = useState(false);
  const [palette, setPalette] = useState(false);
  const rotaia = useRef<HTMLElement | null>(null);
  const hamburger = useRef<HTMLButtonElement | null>(null);

  // Si legge in un effetto e non nel render: sul server `window` non esiste, e
  // leggerlo lì darebbe due alberi diversi fra server e browser.
  useEffect(() => {
    setArea(valida(new URLSearchParams(window.location.search).get("area")));
  }, []);

  const cambia = useCallback((nuova: AreaAdmin) => {
    setArea(nuova);
    // `replaceState` e non `push`: cambiare area non è una navigazione, e
    // riempire la cronologia costringerebbe a premere «indietro» dieci volte.
    const url = new URL(window.location.href);
    if (nuova === "tutto") url.searchParams.delete("area");
    else url.searchParams.set("area", nuova);
    window.history.replaceState(null, "", url.toString());
  }, []);

  // Scegliere un'area dal cassetto lo chiude: restare aperti sopra il contenuto
  // appena scelto vorrebbe dire nascondere la cosa che si è chiesta.
  const scegli = (a: AreaAdmin) => {
    cambia(a);
    setCassetto(false);
  };

  // ── LA VOCE ATTIVA DEVE VEDERSI ANCHE QUANDO LA ROTAIA SCORRE ──
  // Con sei voci non scorre mai; con dodici sì, e allora `?area=sistema`
  // aprirebbe la rotaia ferma in cima, cioè un link che disorienta invece di
  // orientare. La guardia `scrollHeight > clientHeight` fa sì che su schermo
  // largo questo codice non tocchi niente, senza dover indovinare una soglia.
  useEffect(() => {
    const nav = rotaia.current;
    if (!nav) return;
    const allinea = () => {
      if (nav.scrollHeight <= nav.clientHeight) return;
      const voce = nav.querySelector<HTMLElement>('[data-attiva="1"]');
      if (!voce) return;
      const b = nav.getBoundingClientRect();
      const v = voce.getBoundingClientRect();
      const inizio = v.top - b.top + nav.scrollTop;
      if (inizio < nav.scrollTop || inizio + v.height > nav.scrollTop + nav.clientHeight) {
        nav.scrollTop = Math.max(0, inizio - 8);
      }
    };
    allinea();
    void document.fonts?.ready.then(allinea).catch(() => {});
    window.addEventListener("resize", allinea);
    return () => window.removeEventListener("resize", allinea);
  }, [area, cassetto]);

  // Esc chiude quello che è aperto; Ctrl/⌘+K apre la palette.
  useEffect(() => {
    const tasti = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCassetto(false);
        setPalette(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener("keydown", tasti);
    return () => window.removeEventListener("keydown", tasti);
  }, []);

  // Chiudendo il cassetto la messa a fuoco torna all'hamburger: senza, finisce
  // in cima al documento e chi naviga da tastiera riparte da capo.
  const chiudiCassetto = () => {
    setCassetto(false);
    hamburger.current?.focus();
  };

  return (
    <ContestoArea.Provider value={{ area, cambia }}>
      {/* Il fornitore degli avvisi avvolge tutta la console: una conferma la
        * puo' chiedere qualunque sezione, e non ha senso che ognuna si porti
        * dietro il proprio angolo in basso a destra. */}
      <FornitoreAvvisi>
      <div className="adm-app">
        <aside
          className={cassetto ? "adm-rail adm-rail-aperta" : "adm-rail"}
          id="adm-rail"
          data-aperta={cassetto ? "1" : "0"}
        >
          <div className="adm-rail-testa">
            <span className="adm-marchio" aria-hidden="true">
              i
            </span>
            <span className="adm-brand">
              Immaginia<small>Console admin</small>
            </span>
          </div>

          <nav
            ref={rotaia}
            className="adm-nav"
            aria-label="Aree della console"
            data-testid="admin-sidebar"
            data-area={area}
          >
            {GRUPPI_NAV.map((gruppo) => (
              <div key={gruppo.titolo}>
                <div className="adm-nav-gruppo">{gruppo.titolo}</div>
                {gruppo.voci.map((voce) => (
                  <button
                    key={voce.id}
                    type="button"
                    data-testid={`admin-area-${voce.id}`}
                    data-attiva={area === voce.id ? "1" : "0"}
                    aria-current={area === voce.id ? "page" : undefined}
                    className={
                      area === voce.id ? "adm-nav-voce adm-nav-attiva" : "adm-nav-voce"
                    }
                    onClick={() => scegli(voce.id)}
                  >
                    {voce.icona}
                    {voce.label}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </aside>

        <div className="adm-main">
          <header className="adm-topbar" data-testid="admin-topbar">
            <button
              ref={hamburger}
              type="button"
              className="adm-icon-btn adm-hamburger"
              data-testid="admin-hamburger"
              aria-label="Apri le aree della console"
              aria-expanded={cassetto}
              aria-controls="adm-rail"
              onClick={() => setCassetto(true)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>

            <button
              type="button"
              className="adm-cerca"
              data-testid="admin-cerca"
              aria-label="Cerca un'area o esegui un comando"
              onClick={() => setPalette(true)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4 4" />
              </svg>
              <span>Cerca un&apos;area, esegui un comando…</span>
              <kbd>Ctrl K</kbd>
            </button>

            {/* ⚠️ QUESTO NON È NEL PROTOTIPO, E SERVE. Sotto i 920px la rotaia
              * è un cassetto chiuso: senza questa scritta, aprire `?area=sistema`
              * da telefono non direbbe da nessuna parte dove sei — e il motivo
              * per cui le aree hanno un indirizzo è proprio poterle mandare per
              * link. La vecchia barra a pastiglie quella garanzia ce l'aveva.
              * Nel prototipo il problema non esiste perché ogni sua schermata ha
              * un titolo grande; le nostre aree sono filtri sulla stessa pagina.
              * Si vede solo dove la rotaia non si vede. */}
            <span className="adm-area-attiva" data-testid="admin-area-attiva">
              {AREE_ADMIN.find((a) => a.id === area)?.label}
            </span>

            <span className="adm-spinta" />

            {/* ⚠️ Il contrassegno dice l'ambiente VERO, letto sul server. In
              * produzione non compare niente: un cartello che dice «produzione»
              * sulla produzione è rumore, ed è la stessa scelta che fa già
              * `cartello-prova.tsx`. Il prototipo qui scriveva «Dati demo»,
              * che era vero del mockup e sarebbe una bugia qui. */}
            {ambiente !== "produzione" && (
              <span
                className="adm-pill adm-pill-ambiente"
                data-testid="admin-ambiente"
                title="Questa non è www.immaginia.com"
              >
                {ambiente === "prova" ? "Sito di prova" : "Sviluppo"}
              </span>
            )}

            <InterruttoreTema />

            <Link
              href="/admin/tickets"
              className="adm-icon-btn"
              data-testid="admin-ticket-link"
              aria-label="Vai alla coda dei ticket"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M6 9a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 13 6 9z" />
                <path d="M10.2 18a2 2 0 0 0 3.6 0" />
              </svg>
            </Link>
          </header>

          <div className="adm-scorrevole">
            <div className="adm-vista">{children}</div>
          </div>
        </div>

        {/* La tendina esiste solo col cassetto aperto, ed è cliccabile per
          * chiuderlo. `aria-hidden` perché non è un comando: il modo dichiarato
          * per chiudere da tastiera è Esc. */}
        <div
          className={cassetto ? "adm-tendina adm-tendina-aperta" : "adm-tendina"}
          onClick={chiudiCassetto}
          aria-hidden="true"
        />

        <PaletteComandi
          aperta={palette}
          onChiudi={() => setPalette(false)}
          onScegli={(a) => {
            scegli(a);
            setPalette(false);
          }}
        />
      </div>
      </FornitoreAvvisi>
    </ContestoArea.Provider>
  );
};
