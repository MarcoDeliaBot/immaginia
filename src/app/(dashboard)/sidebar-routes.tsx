"use client";

import { useEffect, useState } from "react";
import {
  Clapperboard,
  Crown,
  FolderKanban,
  Home,
  Gift,
  KanbanSquare,
  LayoutTemplate,
  MessageCircleQuestion,
  MessageSquareHeart,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Settings,
  Trash2,
  Users,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { FeedbackDialog } from "@/components/feedback-dialog";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useCheckout } from "@/features/subscriptions/api/use-checkout";

import { useI18n } from "@/lib/i18n";

import { SidebarItem } from "./sidebar-item";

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
// ⚠️ «Progetti» NON è principale: punta a `/dashboard` come Home e non ha uno
// stato attivo reale — due dei cinque posti del telefono per lo stesso
// collegamento. Resta nel pannello finché non ha una pagina sua.
const attiva = (m: string, x: string) =>
  m[0] === "=" ? x === m.slice(1) : m[0] === "^" ? x.startsWith(m.slice(1)) : false;

const DEST = [
  { id: "home", href: "/dashboard", icon: Home, k: "dash.home", p: true, m: "=/dashboard" },
  { id: "template", href: "/modelli", icon: LayoutTemplate, k: "dash.nav.templates", p: true, m: "^/modelli" },
  { id: "ai", href: "/genera-immagini", icon: Wand2, k: "dash.nav.aiStudio", p: true, badge: "dash.nav.new", m: "=/genera-immagini" },
  { id: "brand", href: "/brand-kit", icon: Palette, k: "dash.nav.brandKit", p: true, m: "^/brand-kit" },
  { id: "progetti", href: "/dashboard", icon: FolderKanban, k: "dash.nav.projects", m: "" },
  { id: "pubblica", href: "/gallery", icon: Send, k: "dash.nav.publish", m: "^/gallery" },
  { id: "comunita", href: "/reputazione", icon: Users, k: "dash.nav.community", m: "=/reputazione" },
  { id: "video", href: "/video", icon: Clapperboard, k: "dash.video", m: "^/video" },
  { id: "board", href: "/board", icon: KanbanSquare, k: "board.title", m: "^/board" },
  { id: "premi", href: "/premi", icon: Gift, k: "premi.title", m: "^/premi" },
  { id: "account", href: "/account", icon: Settings, k: "dash.nav.settings", m: "^/account" },
  { id: "cestino", href: "/dashboard?cestino=1", icon: Trash2, k: "dash.nav.trash", m: "" },
];

export const SidebarRoutes = ({
  expanded,
  onToggle,
  /** Quale fetta rendere sul telefono. Senza, rende tutto: è il desktop. */
  soloMobile,
}: {
  expanded?: boolean;
  onToggle?: () => void;
  soloMobile?: "principali" | "secondarie";
} = {}) => {
  const { t } = useI18n();
  const checkout = useCheckout();
  const { shouldBlock, isLoading, triggerPaywall } = usePaywall();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const pathname = usePathname();
  // Il cestino e evidenziato solo quando ci si e davvero. Si legge da
  // window.location invece che da useSearchParams: quello obbliga a un confine
  // Suspense su tutto il ramo, e qui serve una sola informazione booleana.
  const [cestinoAperto, setCestinoAperto] = useState(false);
  useEffect(() => {
    const leggi = () => setCestinoAperto(new URLSearchParams(window.location.search).has("cestino"));
    leggi();
    window.addEventListener("popstate", leggi);
    return () => window.removeEventListener("popstate", leggi);
  }, [pathname]);

  return (
    // ── LA BARRA SCORRE, INVECE DI SPINGERE FUORI L'ULTIMA VOCE (30/7) ──
    // Aggiungendo «Premi» il pulsante «Riduci» in fondo e' finito sotto il
    // bordo dello schermo su finestre basse: visibile per il DOM, irraggiungibile
    // per chi lo usa. Una prova l'ha trovato subito («element is outside of the
    // viewport»), ed e' un difetto vero — non un test da allargare. In verticale
    // l'elenco scorre da solo; la barra orizzontale del telefono resta com'era.
    <div className="flex min-w-0 flex-1 items-stretch gap-0.5 overflow-x-auto px-1.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-col lg:gap-1 lg:overflow-y-auto lg:px-3 lg:py-4">
      {/* Passa a Pro: in icon-only diventa una corona (solo se free) */}
      {shouldBlock && !isLoading && (
        <SidebarItem
          expanded={expanded}
          href={pathname}
          icon={Crown}
          label={t("dash.upgrade")}
          accent
          onClick={() => checkout.mutate()}
        />
      )}

      {/* ── VOCI DEL RIFERIMENTO APPROVATO (27/7) ──────────────────────────
          Marco le ha elencate tre volte, quindi ci sono tutte. Due però —
          **Brand Kit** e **Analytics** — non hanno una pagina dietro: nessun
          codice, nessuna rotta.
          Sono mostrate **disattivate, con l'etichetta «PRESTO»**. La struttura
          del menu è quella del riferimento; il clic non porta a un 404. Un
          collegamento morto la prima volta sembra un guasto e la seconda
          insegna a diffidare del menu intero — e questa è la terza volta che
          quelle due voci vengono chieste, quindi mostrare la struttura senza
          fingere la funzione è la lettura più fedele della richiesta.
          Appena le pagine esistono si toglie `disabled` e basta. */}
      {DEST.filter((d) =>
        soloMobile === "principali" ? d.p : soloMobile === "secondarie" ? !d.p : true,
      ).map((d) => (
        <SidebarItem
          key={d.id}
          expanded={soloMobile ? false : expanded}
          href={d.href}
          icon={d.icon}
          label={t(d.k as never)}
          badgeText={d.badge ? t(d.badge as never) : undefined}
          isActive={attiva(d.m, pathname)}
        />
      ))}
      {/* ── IL CESTINO ADESSO CI PORTA DAVVERO (29/7, segnalato da Marco) ──
          Era `href="/dashboard"`: se sei gia' sulla Dashboard — e ci sei
          sempre, perche' e' da li' che si preme — il collegamento porta dove
          sei, cioe' **non succede niente**. Identico al «+» della testata
          (voce 2b, 28/7): un `<Link>` alla pagina su cui si e' gia'.
          Il cestino ESISTE ed e' pieno: e' il filtro `tab: "trash"`, che pero'
          si raggiungeva solo aprendo il menu «Filtra». La voce di menu ci va
          adesso con `?cestino=1`, letto da `projects-section`. */}
      <SidebarItem
        expanded={expanded}
        href="/dashboard?cestino=1"
        icon={Trash2}
        label={t("dash.nav.trash")}
        // La prova cerca QUESTO, non la parola «Cestino» (29/7, rel. 53). La
        // prima versione cercava un `<a>` col testo /cestino/i: verde qui,
        // rossa in CI, perche' il dizionario si carica DOPO il mount e li' la
        // voce diceva ancora «Trash». E' la stessa trappola gia' pagata il
        // 27/7 col menu delle schede: il testo e' fatto per cambiare, un
        // `data-testid` no.
        testId="sidebar-trash"
        isActive={pathname === "/dashboard" && cestinoAperto}
      />

      {/* Feedback + Support IN BASSO */}
      <div className="flex gap-0.5 lg:mt-auto lg:flex-col lg:gap-1">
        {/* GRUPPO SECONDARIO (27/7, correttivo): Studio Video e Bacheca non
            sono nel riferimento, ma esistono e servono. Scendono qui invece di
            sparire — «non alterare l'impianto visivo principale» non voleva
            dire «cancellare due sezioni del prodotto». */}
        <SidebarItem
          expanded={expanded}
          href="/video"
          icon={Clapperboard}
          label={t("dash.video")}
          isActive={pathname === "/video"}
        />
        <SidebarItem
          expanded={expanded}
          href="/board"
          icon={KanbanSquare}
          label={t("board.title")}
          isActive={pathname === "/board"}
        />
        {/* I premi stanno accanto alla Bacheca e non dentro l'account: sono
            una cosa che si GUADAGNA, non un'impostazione da cambiare. */}
        <SidebarItem
          expanded={expanded}
          href="/premi"
          icon={Gift}
          label={t("premi.title")}
          isActive={pathname === "/premi"}
        />
        <SidebarItem
          expanded={expanded}
          href="/account"
          icon={Settings}
          label={t("dash.nav.settings")}
          isActive={pathname === "/account"}
        />
        {/* Box promozionale (riferimento approvato). Compare SOLO a barra
            aperta: da chiusa sarebbe un rettangolo colorato senza parole, cioè
            un elemento che occupa spazio e non dice niente. E resta piccolo di
            proposito — la richiesta era esplicita: «non deve sembrare un banner
            pubblicitario invadente». */}
        {expanded && (
          <div className="hidden lg:block">
            <div className="rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 p-3 text-white">
              <p className="text-[13px] font-bold">✨ {t("dash.promo.title")}</p>
              <p className="mt-1 text-[12.5px] leading-4 text-violet-100">
                {t("dash.promo.body")}
              </p>
              <Link
                href="/genera-immagini"
                data-testid="sidebar-promo"
                className="mt-2.5 inline-flex h-8 items-center rounded-lg bg-white/20 px-3 text-[12.5px] font-semibold transition hover:bg-white/30"
              >
                {t("dash.promo.cta")}
              </Link>
            </div>
          </div>
        )}
        <SidebarItem
          expanded={expanded}
          href={pathname}
          icon={MessageSquareHeart}
          label={t("feedback.title")}
          onClick={() => setFeedbackOpen(true)}
        />
        <SidebarItem
          expanded={expanded}
          href="/support"
          icon={MessageCircleQuestion}
          label={t("dash.support")}
          isActive={pathname === "/support"}
        />

        {onToggle && (
          <button
            type="button"
            data-testid="sidebar-toggle"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-label={t("dash.home")}
            className="hidden h-9 items-center gap-2.5 rounded-[11px] px-3 text-[13px] font-medium text-slate-400 transition hover:bg-white hover:text-slate-600 lg:flex"
          >
            {expanded ? (
              <PanelLeftClose className="size-[18px]" />
            ) : (
              <PanelLeftOpen className="size-[18px]" />
            )}
            {expanded && <span>{t("dash.nav.collapse")}</span>}
          </button>
        )}
      </div>

      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </div>
  );
};
