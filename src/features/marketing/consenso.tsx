"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL BANNER DEL CONSENSO, E IL PIXEL CHE NE DIPENDE (30/7 — punto 1).
//
// ── UN COMPONENTE SOLO PER DUE COSE CHE NON SI POSSONO SEPARARE ──
// Il banner e il pixel condividono un unico stato: se stessero in due file, il
// pixel dovrebbe rileggere il consenso da sé, e ci sarebbero due verità sulla
// stessa domanda — «questa persona ha detto di sì?». Una delle due, prima o
// poi, direbbe la cosa sbagliata.
//
// ── I DUE PULSANTI HANNO LO STESSO PESO ──
// «Accetta» non è più grande, più colorato o più in alto di «Rifiuta». Un
// banner in cui il no è grigio e piccolo è un no che si spera nessuno prema —
// e le autorità l'hanno detto chiaramente. Costa niente farli uguali.
//
// ── NON SI RIPRESENTA A CHI HA GIÀ DETTO NO ──
// Richiedere il consenso a ogni visita è il modo di ottenerlo per sfinimento.
// Chi ha detto no lo ha detto: si torna a chiedere solo se cancella i dati del
// browser, e c'è un collegamento nella privacy per cambiare idea.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import Script from "next/script";

import {
  CHIAVE_CONSENSO,
  EVENTI,
  leggiConsenso,
  puoTracciare,
  vaChiesto,
  type Consenso,
} from "./pixel";

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

export const ConsensoEPixel = ({
  /**
   * I due pezzi di Google Analytics, **gia' composti dal server**: l'indirizzo
   * dello script e lo snippet di avvio. `undefined` vuol dire «qui non si
   * misura» — host di prova, oppure spento dal pannello /admin.
   *
   * ⚠️ Arrivano fatti, e non e' un vezzo: composti qui dentro, la stringa
   * dello snippet finirebbe nel PACCHETTO INIZIALE di ogni pagina, editor
   * compreso, che ha un tetto bloccante — misurato, 201 byte di troppo. Come
   * dati di una prop viaggiano nel carico della pagina, non nel codice.
   */
  ga,
}: { ga?: { src: string; init: string } } = {}) => {
  // «non scelto» finché non si legge lo storage: sul server non esiste, e
  // leggerlo durante il disegno è il difetto #418 — pagato tre volte in un
  // giorno. Il valore di partenza è anche quello più prudente.
  const [consenso, setConsenso] = useState<Consenso>("non-scelto");
  const [letto, setLetto] = useState(false);

  useEffect(() => {
    try {
      setConsenso(leggiConsenso(localStorage.getItem(CHIAVE_CONSENSO)));
    } catch {}
    setLetto(true);
  }, []);

  const scegli = useCallback((scelta: "si" | "no") => {
    setConsenso(scelta);
    try {
      localStorage.setItem(CHIAVE_CONSENSO, scelta);
    } catch {}
  }, []);

  // Il banner non si disegna prima di aver letto: comparire e sparire un
  // istante dopo è peggio che comparire mezzo secondo più tardi.
  const mostra = letto && (vaChiesto(consenso, PIXEL_ID) || vaChiesto(consenso, ga?.src));
  const attivo = letto && puoTracciare(consenso, PIXEL_ID);

  const misura = letto && puoTracciare(consenso, ga?.src);

  // ── GOOGLE ANALYTICS (3/8, voce 31 — chiesta da Marco) ────────────────────
  // Stessa regola del pixel qui sopra: e' uno strumento di profilazione, e non
  // si carica finche' non c'e' un si'. Non «parte e poi si spegne»: uno script
  // di Google caricato ha gia' fatto la sua richiesta ai loro server.
  //
  // `gaId` arriva gia' deciso dal server (pannello /admin → variabile
  // d'ambiente → predefinito) ed e' `undefined` fuori dal dominio vero, cosi'
  // staging, anteprime e localhost non inquinano la proprieta' con visite di
  // prova che dopo non si separerebbero piu'.
  useEffect(() => {
    if (!misura || !ga) return;
    // Uno script creato cosi' e' gia' asincrono: non serve dirlo.
    const loader = document.createElement("script");
    loader.src = ga.src;
    document.head.appendChild(loader);
    const init = document.createElement("script");
    init.textContent = ga.init;
    document.head.appendChild(init);
  }, [misura, ga]);

  // ─────────────────────────────────────────────────────────────────────────
  // QUANTO SOLLEVARE IL BANNER (4/8) — si MISURA la barra, non si indovina.
  //
  // Le due barre mobili sono alte `72px + env(safe-area-inset-bottom)`, e quel
  // secondo pezzo cambia da telefono a telefono: scriverlo a mano qui vorrebbe
  // dire azzeccarlo su un modello e sbagliarlo sugli altri. Si legge l'altezza
  // vera dell'elemento che c'è davvero.
  //
  // ⚠️ Si guarda anche se è VISIBILE: le stesse barre esistono nel DOM anche da
  // desktop, dove però stanno di lato (`lg:`) e non coprono niente. Sollevare
  // il banner lì lascerebbe una striscia vuota in fondo senza motivo.
  useEffect(() => {
    if (!mostra) return;
    const calcola = () => {
      const barra =
        document.querySelector('[data-testid="dashboard-mobile-nav"]') ??
        document.querySelector('[data-testid="editor-sidebar"]');
      let sollevo = 0;
      if (barra) {
        const r = barra.getBoundingClientRect();
        // In basso e larga quanto lo schermo = è la barra mobile.
        const inBasso = r.bottom >= window.innerHeight - 2 && r.width >= window.innerWidth - 2;
        if (inBasso && r.height > 0) sollevo = Math.round(r.height);
      }
      document.documentElement.style.setProperty("--consenso-sollevato", `${sollevo}px`);
    };
    calcola();
    // Ruotare il telefono cambia sia l'altezza sia il fatto che la barra ci sia.
    window.addEventListener("resize", calcola);
    window.addEventListener("orientationchange", calcola);
    return () => {
      window.removeEventListener("resize", calcola);
      window.removeEventListener("orientationchange", calcola);
      document.documentElement.style.removeProperty("--consenso-sollevato");
    };
  }, [mostra]);

  return (
    <>
      {/* IL PIXEL NON SI CARICA finché non c'è un sì. Non «parte e si spegne»:
          uno script di Meta caricato ha già fatto la sua richiesta ai loro
          server, e a quel punto il consenso è arrivato tardi. */}
      {attivo && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window,document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${PIXEL_ID}');fbq('track','PageView');`}
        </Script>
      )}

      {mostra && (
        <div
          data-testid="consenso-banner"
          role="dialog"
          aria-label="Consenso ai cookie di misurazione"
          // ─────────────────────────────────────────────────────────────────
          // ⚠️ z-[80] E NON z-[60] (4/8, segnalato da Marco: «da mobile, una
          // volta loggati, l'OK non si può premere»).
          //
          // Il banner stava a **60**. Le due barre di navigazione mobile — la
          // Dashboard (`dashboard-mobile-nav`) e l'editor (`editor-sidebar`) —
          // stanno a **70**, sono `fixed bottom-0` e alte 72px: coprivano
          // esattamente la riga dei pulsanti. Da sloggato non si vedeva,
          // perché quelle barre non ci sono: il difetto compariva **solo dopo
          // il login**, che è il caso in cui nessuno lo prova.
          //
          // Non basta salire sopra: il banner deve anche **sollevarsi**, o
          // coprirebbe lui la navigazione. `--nav-mobile` misura la barra vera
          // quando c'è (vedi l'effetto qui sopra) e vale 0 quando non c'è —
          // così da sloggato il banner resta attaccato in fondo com'era.
          // ─────────────────────────────────────────────────────────────────
          style={{ bottom: "var(--consenso-sollevato, 0px)" }}
          className="fixed inset-x-0 z-[80] border-t bg-white p-4 shadow-[0_-4px_24px_rgba(0,0,0,.08)]"
        >
          <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-4">
            <p className="min-w-[16rem] flex-1 text-[14.5px] leading-6 text-slate-700">
              Usiamo un cookie di <strong>misurazione</strong> per capire quali
              annunci funzionano. Non serve a farti funzionare il sito, e senza
              non cambia niente di quello che puoi fare.
            </p>
            {/* Stesso peso ai due pulsanti: un «no» grigio e piccolo è un no
                che si spera nessuno prema. */}
            <div className="flex gap-2">
              <button
                type="button"
                data-testid="consenso-no"
                onClick={() => scegli("no")}
                className="rounded-xl border px-4 py-2.5 text-[14.5px] font-semibold text-slate-800 transition hover:border-slate-400"
              >
                Rifiuta
              </button>
              <button
                type="button"
                data-testid="consenso-si"
                onClick={() => scegli("si")}
                className="rounded-xl border border-violet-600 bg-violet-600 px-4 py-2.5 text-[14.5px] font-semibold text-white transition hover:brightness-110"
              >
                Accetta
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

/**
 * Manda un evento al pixel, se e solo se è lecito.
 *
 * Il consenso si rilegge **a ogni chiamata** e non si tiene in una variabile:
 * chi cambia idea mentre naviga deve smettere di essere seguito subito, non
 * alla prossima visita.
 */
export const eventoPixel = (evento: (typeof EVENTI)[keyof typeof EVENTI]): void => {
  try {
    if (typeof window === "undefined") return;
    const consenso = leggiConsenso(localStorage.getItem(CHIAVE_CONSENSO));
    if (!puoTracciare(consenso, PIXEL_ID)) return;
    const fbq = (window as unknown as { fbq?: (a: string, b: string) => void }).fbq;
    fbq?.("track", evento);
  } catch {}
};
