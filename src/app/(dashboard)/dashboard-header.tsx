"use client";

// ─────────────────────────────────────────────────────────────────────────────
// TESTATA APPLICATIVA DESKTOP (27/7, riallineamento al riferimento approvato).
//
// Prima non esisteva: su desktop la vecchia `navbar` era una striscia
// trasparente con tre icone spinte a destra e **nessun logo** (`lg:hidden`).
// Il risultato è che la Dashboard non sembrava un'applicazione: sembrava una
// pagina lunga con dei comandi sparsi dentro il contenuto.
//
// Il riferimento chiede quattro cose in una riga sola: identità a sinistra,
// **ricerca universale al centro**, azione principale a destra, e gli strumenti
// di servizio in fondo. Sono in quest'ordine perché è l'ordine in cui si
// guardano: chi sono → cosa cerco → cosa faccio → il resto.
//
// ── DUE COSE CHE NON SONO ARREDAMENTO ──
//
// **La ricerca è larga e sta in mezzo.** Non è vezzo grafico: una casella di
// ricerca stretta e in un angolo comunica «cerca dentro questa lista». Una
// larga e centrale comunica «chiedimi qualsiasi cosa» — che è la direzione in
// cui va (i comandi con Ctrl+K sono in coda, il segnaposto già lo dice).
//
// **`Ctrl + K` è scritto dentro la casella.** Una scorciatoia che non si vede
// non esiste: chi non la conosce non la scopre mai, e chi la conosce non è
// sicuro che ci sia. Oggi la combinazione **mette a fuoco** la ricerca; quando
// arriverà l'esecuzione dei comandi aprirà la stessa casella, quindi la
// promessa scritta qui non diventerà falsa nel frattempo.
//
// Su mobile la testata resta com'era: logo e icone. La ricerca larga in cima
// costerebbe un terzo dello schermo a chi apre l'app per guardare i progetti.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CircleHelp, Plus, Search } from "lucide-react";

import { Spark } from "@/components/brand";
import { Wordmark } from "@/components/brand/wordmark";
import { UserButton } from "@/features/auth/components/user-button";
import { VociMenuDashboard } from "./user-menu-analytics";
import { NotificationBell } from "@/features/social/notification-bell";
import { MessagesIcon } from "@/features/social/messages-icon";
import { SelettoreTema } from "@/components/tema/selettore-tema";
import { useTema } from "@/components/tema/fornitore-tema";
import { useI18n } from "@/lib/i18n";
import type { SceltaTema } from "@/lib/tema/nucleo";

import { useDashboardSearch } from "./dashboard-search";

/** Il tema nella barra Dashboard: tre voci, memoria nel browser e account.
 *  Dal 15/9 la STRUTTURA della pillola della home, identica (Marco: «deve
 *  essere così», con l'HTML incollato in ricevuta): span.pillola-tema-posto >
 *  div.pillola-tema[role=radiogroup] con Automatico · ☀ · ☾. Il foglio con le
 *  classi è quello della dashboard (pillola-tema-dashboard.css); il motore
 *  resta l'unico della voce 132 (stessa scelta, stesso account). */
const ORDINE_PILLOLA: readonly SceltaTema[] = ["sistema", "giorno", "notte"];
const TemaNellaBarra = () => {
  const { scelta, imposta } = useTema();
  const { t } = useI18n();
  const [stretto, setStretto] = useState(false);
  useEffect(() => {
    const domanda = window.matchMedia("(max-width: 640px)");
    const ascolta = () => setStretto(domanda.matches);
    ascolta();
    domanda.addEventListener("change", ascolta);
    return () => domanda.removeEventListener("change", ascolta);
  }, []);
  return (
    <span className="pillola-tema-posto" data-pillola-tema="posto">
      <SelettoreTema
        className="pillola-tema"
        pittura="css"
        valore={scelta}
        onCambia={imposta}
        etichette={{
          gruppo: t("tema.aspetto"),
          giorno: t("tema.chiaro"),
          notte: t("tema.scuro"),
          sistema: t("tema.automatico"),
        }}
        ordine={ORDINE_PILLOLA}
        iconaSu={stretto ? ORDINE_PILLOLA : ["giorno", "notte"]}
      />
    </span>
  );
};
import { enDash } from "@/lib/i18n/en-dash";
import { enDashboard } from "@/lib/i18n/en-dashboard";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enDash);
registraDizionarioExtra(enDashboard);

export const DashboardHeader = () => {
  const { t } = useI18n();
  const router = useRouter();
  const creando = useRef(false);
  const pathname = usePathname();
  const { search, setSearch } = useDashboardSearch();
  const input = useRef<HTMLInputElement>(null);

  // Ctrl/Cmd + K mette a fuoco la ricerca da qualunque punto della Dashboard.
  // `preventDefault` perché nei browser Chromium quella combinazione è la
  // ricerca del browser: senza, si aprirebbero due caselle insieme.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header
      data-testid="dashboard-header"
      // `flex-wrap` + `order`: UN SOLO campo di ricerca, che va a capo sotto
      // `lg` e sta in mezzo sopra. La prima versione lo nascondeva con
      // `lg:block` e sotto i 1024px **spariva del tutto** — era l'unica casella
      // rimasta dopo averla tolta dal Cockpit, quindi su telefono non si poteva
      // più cercare niente. L'ha trovato `test-mobile-recovery` a 320px.
      // Due campi con lo stesso `data-testid` avrebbero risolto la grafica e
      // rotto i test (e confuso chi usa uno screen reader): meglio uno solo che
      // cambia posto.
      className="sticky top-0 z-40 flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-border bg-card px-3 py-1.5 sm:px-4 sm:py-2 lg:h-[72px] lg:flex-nowrap lg:gap-4 lg:px-6 lg:py-0"
    >
      {/* Identità. Su desktop il logo era sparito del tutto. */}
      <Link
        href="/dashboard"
        aria-label="Immaginia"
        className="order-1 flex shrink-0 items-center gap-2 transition hover:opacity-80"
      >
        {/* ── LA STELLA UNA VOLTA SOLA (29/7, segnalato da Marco) ──
            Qui c'erano `Spark` E `Wordmark` uno accanto all'altro, ma il
            Wordmark **contiene gia'** la sua stella: su desktop se ne vedevano
            **due**, una grande e una dentro la scritta. E' lo stesso difetto
            della release 37 — «il logo era duplicato perche' la struttura era
            sbagliata» — rientrato da un'altra porta: allora erano due loghi in
            due contenitori, adesso e' un logo dentro un logo.
            Adesso si escludono: sotto `lg` la sola stella (non c'e' spazio per
            la scritta), da `lg` in su il marchio intero, che la stella ce
            l'ha. */}
        <Spark className="size-7 text-primary lg:hidden" />
        <Wordmark className="hidden h-5 w-auto text-foreground lg:block" />
      </Link>

      {/* Ricerca universale: 360–480px come da riferimento, centrata su
          desktop; a piena larghezza sulla seconda riga sotto `lg`. */}
      <div className="order-3 w-full min-w-0 lg:order-2 lg:mx-auto lg:max-w-[420px]">
        <label className="relative block">
          <span className="sr-only">{t("dash.header.search")}</span>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            ref={input}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              // Si va alla Dashboard con INVIO, non mentre si digita e non al
              // focus. Le due versioni precedenti erano entrambe sbagliate:
              // · sul focus bastava un clic — o un `Tab` di passaggio — per
              //   essere trascinati via dalla pagina che si stava guardando;
              // · mentre si digita, la prima lettera faceva cambiare pagina e
              //   le successive finivano nel vuoto.
              // Invio è l'unico gesto che significa «portami lì». Il testo
              // sopravvive al cambio pagina perché vive nel contesto, non in
              // questo campo.
              if (event.key === "Enter" && search && pathname !== "/dashboard") {
                router.push("/dashboard");
              }
            }}
            placeholder={t("dash.header.search")}
            data-testid="dash-search"
            className="h-[40px] w-full rounded-[12px] border border-border bg-card pl-11 pr-4 sm:h-[42px] text-nota text-foreground outline-none transition placeholder:text-muted-foreground focus:border-violet-400 focus:ring-2 focus:ring-violet-200 lg:pr-[86px]"
          />
          {/* La scorciatoia si mostra solo dove esiste una tastiera. */}
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border bg-muted px-2 py-1 text-[12px] font-medium text-muted-foreground lg:block"
          >
            Ctrl + K
          </kbd>
        </label>
      </div>

      <div className="order-2 ml-auto flex shrink-0 items-center gap-1.5 lg:order-3 lg:gap-2">
        {/* ── IL «+» ADESSO CREA (28/7, voce 2b) — PONTE, non destinazione ──
            Segnalazione di Marco: «da mobile il pulsante + non funziona». Non
            era rotto: era un `<Link href="/dashboard">`, quindi premuto DALLA
            Dashboard portava dove sei già — cioè non succedeva niente. Su
            schermo largo la parola «Crea» accanto lo fa leggere come
            navigazione; su telefono resta solo il simbolo, che promette.

            Volevo un MENU con i tre percorsi del Cockpit, e non ci sta.
            `/editor` NON sta dentro `(dashboard)` — verificato: vive in
            `src/app/editor/[projectId]`. Il costo passa dai CHUNK CONDIVISI:
            il budget somma tutti i moduli client del manifesto dell'editor, e
            il codice della testata finisce in un pacchetto condiviso che
            l'editor scarica pur non mostrandola mai. Menu, icone e mutazione
            costavano ~3KB sul budget bloccante; provato anche con
            `next/dynamic` — peggio, l'infrastruttura pesa più di ciò che
            risparmia. Questa versione sfora di 305 byte, ed è il motivo per
            cui il tetto è stato alzato **una volta, con scadenza**: quando il
            pacchetto dell'editor sarà dimagrito (voce 2g), qui torna il menu e
            il tetto torna giù. */}
        <button
          type="button"
          data-testid="header-create"
          aria-label={t("dash.header.create")}
          onClick={async () => {
            // `useRef` e non uno stato: serve solo contro il doppio tocco, e
            // uno stato costringerebbe a ridisegnare la testata.
            if (creando.current) return;
            creando.current = true;
            try {
              const risposta = await fetch("/api/projects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: t("dash.untitled"),
                  json: "",
                  width: 1080,
                  height: 1080,
                }),
              });
              const corpo = await risposta.json().catch(() => null);
              const id = corpo?.data?.id;
              if (id) router.push(`/editor/${id}`);
              else creando.current = false;
            } catch {
              creando.current = false;
            }
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-primary px-3.5 text-nota font-semibold text-primary-foreground transition hover:bg-violet-500 lg:h-[42px] lg:px-5"
        >
          <Plus className="size-[18px]" />
          <span className="hidden sm:inline">{t("dash.header.create")}</span>
        </button>

        {/*
          Voce 132 (19/8): il comando tema esce dalla sola console Admin —
          fin qui chi non e' Admin non aveva DOVE cambiarlo. Stesso motore
          (SelettoreTema + useTema), etichette tradotte perche' questa barra
          e' di tutti, non la console di una persona sola.
        */}
        <TemaNellaBarra />
        <MessagesIcon />
        <NotificationBell />

        <Link
          href="/support"
          aria-label={t("dash.header.help")}
          title={t("dash.header.help")}
          data-testid="header-help"
          className="hidden size-10 items-center justify-center rounded-[11px] text-muted-foreground transition hover:bg-muted hover:text-foreground lg:inline-flex"
        >
          <CircleHelp className="size-[19px]" />
        </Link>

        <UserButton extra={<VociMenuDashboard />} />
      </div>
    </header>
  );
};
