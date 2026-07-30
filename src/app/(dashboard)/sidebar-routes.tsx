"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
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
export const SidebarRoutes = ({
  expanded,
  onToggle,
}: { expanded?: boolean; onToggle?: () => void } = {}) => {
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
      <SidebarItem
        expanded={expanded}
        href="/dashboard"
        icon={Home}
        label={t("dash.home")}
        isActive={pathname === "/dashboard"}
      />
      <SidebarItem
        expanded={expanded}
        href="/dashboard"
        icon={FolderKanban}
        label={t("dash.nav.projects")}
        isActive={false}
      />
      <SidebarItem
        expanded={expanded}
        href="/modelli"
        icon={LayoutTemplate}
        label={t("dash.nav.templates")}
        isActive={pathname.startsWith("/modelli")}
      />
      <SidebarItem
        expanded={expanded}
        href="/genera-immagini"
        icon={Wand2}
        label={t("dash.nav.aiStudio")}
        badgeText={t("dash.nav.new")}
        isActive={pathname === "/genera-immagini"}
      />
      {/* ACCESA il 28/7 (blocco 1c). Era spenta con «PRESTO» perche' dietro
          non c'era niente, e Marco l'aveva chiesta tre volte: una voce che
          porta a una pagina vuota insegna a diffidare di tutto il menu.
          Adesso la pagina c'e', quindi la voce e' un collegamento vero. */}
      <SidebarItem
        expanded={expanded}
        href="/brand-kit"
        icon={Palette}
        label={t("dash.nav.brandKit")}
        isActive={pathname.startsWith("/brand-kit")}
      />
      <SidebarItem
        expanded={expanded}
        href="/gallery"
        icon={Send}
        label={t("dash.nav.publish")}
        isActive={pathname.startsWith("/gallery")}
      />
      {/* ACCESA il 28/7 (blocco 1d). Come il Brand Kit: era spenta perche'
          dietro non c'era niente. I dati c'erano da mesi nella telemetria, ma
          li guardava solo il pannello Admin — cioe' Marco, in forma aggregata
          su tutto il prodotto. Chi pubblica non ha mai visto i propri. */}
      <SidebarItem
        expanded={expanded}
        href="/analytics"
        icon={BarChart3}
        label={t("dash.nav.analytics")}
        isActive={pathname.startsWith("/analytics")}
      />
      <SidebarItem
        expanded={expanded}
        href="/reputazione"
        icon={Users}
        label={t("dash.nav.community")}
        isActive={pathname === "/reputazione"}
      />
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
