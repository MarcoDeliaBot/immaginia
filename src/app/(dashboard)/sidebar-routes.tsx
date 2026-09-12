"use client";

import { useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  Clapperboard,
  Crown,
  Home,
  KanbanSquare,
  LayoutTemplate,
  MessageCircleQuestion,
  MessageSquareHeart,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Trash2,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { FeedbackDialog } from "@/components/feedback-dialog";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useCheckout } from "@/features/subscriptions/api/use-checkout";

import { useI18n } from "@/lib/i18n";

import { SidebarItem } from "./sidebar-item";
import { enDash } from "@/lib/i18n/en-dash";
import { enBoard } from "@/lib/i18n/en-board";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enDashboard } from "@/lib/i18n/en-dashboard";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enDash);
registraDizionarioExtra(enBoard);

// Sidebar dashboard SOLO ICONE (Marco 19/7):
// - Billing TOLTO (resta nel menu avatar e nella pagina /account)
// - "Impostazioni account" AGGIUNTO in alto
// - Feedback + Support spinti IN BASSO (mt-auto)
// ── LE DESTINAZIONI, IN UN ELENCO SOLO (5/8) ────────────────────────────────
// Su telefono servono DUE superfici — la barra da cinque posti e il pannello
// «Altro» — e scrivere le voci due volte significa che alla prima aggiunta una
// resta indietro. Qui sono un elenco compatto: `p` = principale sul telefono,
// `m` = come si riconosce la pagina attiva (`=` uguale, `^` inizia per).
//
// ⚠️ Ci stanno solo le DESTINAZIONI. Feedback apre un dialogo, «Passa a Pro»
// avvia un pagamento, il controllo di espansione muove la barra: non sono link
// e restano scritti a mano più sotto.
//
// ⚠️ «PROGETTI» È USCITA DA QUI (13/8, voce 75). Era
// `{ href: "/dashboard", m: "" }`: lo STESSO indirizzo di Home e un criterio di
// attivazione vuoto, cioè una voce che non si accende mai. Due voci di menu
// per un collegamento solo, e una delle due spenta per sempre.
// Il 5/8 era stata spostata nel pannello secondario con un «finché non ha una
// pagina sua» scritto soltanto dentro questo commento: una scadenza che nessuno
// poteva vedere. `/progetti` non esiste, quindi la voce esce invece di aspettare
// ancora — rinominarla avrebbe lasciato in piedi lo stesso link.
// Non si rimette senza una pagina sua: `navigazione-dashboard.test.ts` diventa
// rosso su un indirizzo ripetuto, su un `m` vuoto e su un href senza `page.tsx`.
// ⚠️ La chiave `dash.nav.projects` RESTA nei dizionari, inutilizzata e per
// decisione: toglierla voleva dire toccare 36 cataloghi e finire addosso al
// lavoro in corso sulla voce 116, senza cambiare di una virgola quello che si
// vede. Una chiave che nessuno legge non disegna niente; una voce di menu si.
// `cestino` = ci si trova nel cestino, per il percorso nuovo o per la query
// vecchia. Serve ancora a spegnere «Home» quando si arriva da un vecchio link
// `/dashboard?cestino=1`: li' il percorso e' `/dashboard` per tutti e due.
const attiva = (m: string, x: string, cestino: boolean) =>
  m === "?cestino"
    ? cestino
    : m[0] === "="
      ? x === m.slice(1) && !cestino
      : m[0] === "^"
        ? x.startsWith(m.slice(1))
        : false;

const DEST = [
  { id: "home", href: "/dashboard", icon: Home, k: "dash.home", p: true, m: "=/dashboard" },
  { id: "template", href: "/modelli", icon: LayoutTemplate, k: "dash.nav.templates", p: true, m: "^/modelli" },
  { id: "ai", href: "/genera-immagini", icon: Wand2, k: "dash.nav.aiStudio", p: true, m: "=/genera-immagini" },
  { id: "brand", href: "/brand-kit", icon: Palette, k: "dash.nav.brandKit", p: true, m: "^/brand-kit" },
  { id: "pubblica", href: "/gallery", icon: Send, k: "dash.nav.publish", m: "^/gallery" },
  { id: "video", href: "/video", icon: Clapperboard, k: "dash.video", m: "^/video" },
  { id: "board", href: "/board", icon: KanbanSquare, k: "board.title", m: "^/board" },
  // ⚠️ «Premi», «Impostazioni» e «Community» NON sono più qui (5/8 e 8/8,
  // chiesto da Marco): vivono nel menu sotto l'avatar, in
  // `user-menu-analytics.tsx`. Il criterio è quello già applicato ad Analytics
  // il 3/8 — **la barra è per CREARE, il menu dell'avatar è per le cose TUE** —
  // e riguardano te, non il lavoro aperto. `/reputazione` è il caso più chiaro
  // di tutti: portfolio, critiche ricevute, disponibilità e richieste sono la
  // tua reputazione, non uno strumento con cui si fa una grafica.
  // Non si rimettono qui: due strade per la stessa pagina non sono una
  // comodità, sono due posti da tenere allineati. `test-analytics-mie` lo
  // verifica sul DOM in tutte e due le direzioni.
  // ⚠️ E da telefono NON si perde: `navbar.tsx` — la testata mobile — monta lo
  // stesso `UserButton extra={<VociMenuDashboard />}` della testata desktop.
  // Verificato prima di spostarla, perché uscendo da `DEST` la voce esce anche
  // dal pannello «Altro», che era la sua unica casa sul telefono.
  // ⚠️ `/cestino` E NON `/dashboard?cestino=1` (6/8): verso lo STESSO percorso
  // con un'altra query la navigazione di Next si perde una volta su tre —
  // misurato. Il vecchio indirizzo continua a funzionare, vedi `cestino/page.tsx`.
  { id: "cestino", href: "/cestino", icon: Trash2, k: "dash.nav.trash", m: "?cestino" },
  { id: "support", href: "/support", icon: MessageCircleQuestion, k: "dash.support", m: "=/support" },
];

export const SidebarRoutes = ({
  expanded,
  onToggle,
}: { expanded?: boolean; onToggle?: () => void } = {}) => {
  const { t } = useI18n();
  const checkout = useCheckout();
  const { shouldBlock, isLoading } = usePaywall();
  const [altroAperto, setAltroAperto] = useState(false);
  const altroRef = useRef<HTMLButtonElement>(null);
  // Callback ref invece di un effetto: il focus entra quando il nodo nasce.
  const pannelloRef = (n: HTMLDivElement | null) =>
    n?.querySelector<HTMLElement>("a,button")?.focus();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const pathname = usePathname();
  // ── L'INDIRIZZO È LA FONTE, E NON SE NE TIENE UNA COPIA (6/8) ──
  // Qui c'era uno `useState` aggiornato **a mano dentro l'`onClick`**, perché
  // `usePathname()` non si accorge di un cambio di query e `pushState` non
  // emette `popstate`. Faceva due danni:
  //
  //  1. era una SECONDA copia della stessa informazione, e si è disallineata:
  //     l'evidenziazione si spostava sul Cestino mentre il contenuto restava
  //     sui progetti attivi — cioè l'interfaccia diceva «sei nel cestino»
  //     mostrando l'elenco sbagliato. È il difetto segnalato dal cliente;
  //  2. **impediva la navigazione stessa**, ed è la parte che non si sarebbe
  //     mai indovinata leggendo il codice. Next avvia il passaggio di pagina
  //     dentro una transizione; un aggiornamento di stato sincrono nello stesso
  //     gesto la interrompe. Misurato: la voce che cambia questo stato navigava
  //     **3 volte su 5**, quella che non lo tocca **5 su 5**.
  //
  // `useSearchParams()` costa un confine `Suspense`, che sta in `sidebar.tsx` e
  // avvolge SOLO questa barra — non «tutto il ramo», che era il timore scritto
  // qui prima. In cambio non c'è più niente da tenere allineato a mano.
  const search = useSearchParams();
  const cestinoAperto = pathname === "/cestino" || search.get("cestino") !== null;


  // ── UNA FUNZIONE, NESSUN WRAPPER (5/8) ──
  // Restituisce gli elementi diretti: se qui ci fosse un `<div>`, la griglia a
  // cinque colonne avrebbe un figlio solo — il difetto misurato ieri.
  const rendi = (lista: typeof DEST, chiudi?: () => void) =>
    lista.map((d) => (
      <SidebarItem
        key={d.id}
        expanded={expanded}
        href={d.href}
        icon={d.icon}
        label={t(d.k as never)}
        badgeText={d.id === "ai" ? t("dash.nav.new") : undefined}
        isActive={attiva(d.m, pathname, cestinoAperto)}
        testId={d.id === "cestino" ? "sidebar-trash" : undefined}
        // ⚠️ NIENTE STATO QUI DENTRO (6/8): un aggiornamento sincrono in
        // questo gesto interrompe la transizione con cui Next cambia pagina, e
        // la navigazione si perde — misurato, 2 volte su 5. `chiudi` chiude il
        // pannello «Altro» del telefono e c'è solo quando quel pannello è
        // aperto; per le altre voci non viene passato affatto.
        onClick={chiudi}
      />
    ));

  // Sceso da quattro a due il 5/8: «Premi» e «Impostazioni» sono passate al menu
  // dell'avatar. Il gruppo in fondo esiste dal 19/7 e resta — Studio Video e
  // Bacheca non sono nel riferimento visivo ma servono, e scendono invece di
  // sparire.
  const IN_FONDO = ["video", "board"];
  // Un passaggio solo invece di cinque `.filter()` sullo stesso elenco.
  const primarie: typeof DEST = [];
  const secondarie: typeof DEST = [];
  const deskSopra: typeof DEST = [];
  const deskSotto: typeof DEST = [];
  const assistenza: typeof DEST = [];
  for (const d of DEST) {
    (d.p ? primarie : secondarie).push(d);
    if (d.id === "support") assistenza.push(d);
    else if (IN_FONDO.includes(d.id)) deskSotto.push(d);
    else deskSopra.push(d);
  }
  // ⚠️ IL DESKTOP HA DUE GRUPPI, e il refactoring li aveva appiattiti in uno.
  // Quello in fondo (`mt-auto`) esiste dal 19/7: Studio Video, Bacheca, Premi e
  // Account non sono nel riferimento visivo ma servono, e scendono invece di
  // sparire. Si derivano da `DEST` per id, senza un secondo elenco.
  // Assistenza sta in `DEST` ma va resa DOPO Feedback: l'ordine del gruppo in
  // fondo è video → bacheca → premi → account → promo → feedback → assistenza.
  const chiudiAltro = () => setAltroAperto(false);

  // ⚠️ `Escape` sul PANNELLO, non su `window` (5/8): il pannello ha già il
  // focus dentro, quindi l'evento risale fin qui da solo. Un listener globale
  // costava un effetto, un cleanup e una closure — 332 byte che il budget non
  // aveva. Il focus iniziale resta, ed è ciò che fa funzionare il bubbling.
  const suTasto = (e: ReactKeyboardEvent) => {
    if (e.key !== "Escape") return;
    setAltroAperto(false);
    altroRef.current?.focus();
  };

  // ⚠️ «Passa a Pro» e Feedback NON sono destinazioni: erano resi con
  // `href={pathname}`, cioè collegamenti alla pagina corrente. Adesso sono
  // pulsanti veri, come devono essere.
  // ⚠️ Le stesse azioni del desktop, stesso componente: due rappresentazioni
  // della stessa voce si separano alla prima modifica.
  const azioniMobili = (
    <>
      {shouldBlock && !isLoading && (
        <SidebarItem expanded={false} icon={Crown} label={t("dash.upgrade")} testId="nav-upgrade" onClick={() => { chiudiAltro(); checkout.mutate({ piano: "pro", periodicita: "mensile" }); }} />
      )}
      <SidebarItem expanded={false} icon={MessageSquareHeart} label={t("feedback.title")} testId="nav-feedback" onClick={() => { chiudiAltro(); setFeedbackOpen(true); }} />
    </>
  );

  return (
    <>
      <div className="nav-mobile">
        <div data-testid="nav-barra" className="nav-barra">
          {rendi(primarie, chiudiAltro)}
          <button
            type="button"
            ref={altroRef}
            data-testid="nav-altro"
            aria-expanded={altroAperto}
            aria-controls="nav-pannello"
            onClick={() => setAltroAperto((v) => !v)}
            className="nav-altro"
          >
            <span className="nav-punti" aria-hidden>•••</span>
            <span className="nav-altro-testo">{t("dash.nav.more")}</span>
          </button>
        </div>
        {altroAperto && (
          <div ref={pannelloRef} id="nav-pannello" data-testid="nav-pannello" className="nav-pannello" onKeyDown={suTasto}>
            {rendi(secondarie, chiudiAltro)}
            {azioniMobili}
          </div>
        )}
      </div>

      <div className="nav-desktop">
        <div className="nav-desktop-list">
          {shouldBlock && !isLoading && (
            <SidebarItem expanded={expanded} icon={Crown} label={t("dash.upgrade")} testId="sidebar-upgrade" onClick={() => checkout.mutate({ piano: "pro", periodicita: "mensile" })} accent />
          )}
          {rendi(deskSopra)}
          <div className="nav-desktop-bottom">
            {rendi(deskSotto)}
            {expanded && (
              <div className="hidden lg:block">
                <div className="nav-promo">
                  <p className="text-[13px] font-bold">✨ {t("dash.promo.title")}</p>
                  <p className="mt-1 text-min leading-4 text-violet-100">{t("dash.promo.body")}</p>
                  <Link href="/genera-immagini" data-testid="sidebar-promo" className="nav-promo-cta">
                    {t("dash.promo.cta")}
                  </Link>
                </div>
              </div>
            )}
            <SidebarItem expanded={expanded} icon={MessageSquareHeart} label={t("feedback.title")} testId="sidebar-feedback" onClick={() => setFeedbackOpen(true)} />
            {rendi(assistenza)}
            {onToggle && (
              <button type="button" onClick={onToggle} data-testid="sidebar-toggle" className="sidebar-toggle">
                {expanded ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
                {expanded && <span>{t("dash.nav.collapse")}</span>}
              </button>
            )}
          </div>
        </div>
      </div>

      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
};
