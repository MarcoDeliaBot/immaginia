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
  { id: "progetti", href: "/dashboard", icon: FolderKanban, k: "dash.nav.projects", m: "" },
  { id: "pubblica", href: "/gallery", icon: Send, k: "dash.nav.publish", m: "^/gallery" },
  { id: "comunita", href: "/reputazione", icon: Users, k: "dash.nav.community", m: "=/reputazione" },
  { id: "video", href: "/video", icon: Clapperboard, k: "dash.video", m: "^/video" },
  { id: "board", href: "/board", icon: KanbanSquare, k: "board.title", m: "^/board" },
  { id: "premi", href: "/premi", icon: Gift, k: "premi.title", m: "^/premi" },
  { id: "account", href: "/account", icon: Settings, k: "dash.nav.settings", m: "^/account" },
  { id: "cestino", href: "/dashboard?cestino=1", icon: Trash2, k: "dash.nav.trash", m: "?cestino" },
  { id: "support", href: "/support", icon: MessageCircleQuestion, k: "dash.support", m: "=/support" },
];

export const SidebarRoutes = ({
  expanded,
  onToggle,
}: { expanded?: boolean; onToggle?: () => void } = {}) => {
  const { t } = useI18n();
  const checkout = useCheckout();
  const { shouldBlock, isLoading, triggerPaywall } = usePaywall();
  const [altroAperto, setAltroAperto] = useState(false);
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
        onClick={chiudi}
      />
    ));

  const primarie = DEST.filter((d) => d.p);
  const secondarie = DEST.filter((d) => !d.p);
  const chiudiAltro = () => setAltroAperto(false);

  // ⚠️ «Passa a Pro» e Feedback NON sono destinazioni: erano resi con
  // `href={pathname}`, cioè collegamenti alla pagina corrente. Adesso sono
  // pulsanti veri, come devono essere.
  const azioniMobili = (
    <>
      {shouldBlock && !isLoading && (
        <button type="button" data-testid="nav-upgrade" onClick={() => { chiudiAltro(); triggerPaywall(); }} className="nav-azione">
          <Crown className="size-5" aria-hidden />
          <span className="nav-altro-testo">{t("dash.upgrade")}</span>
        </button>
      )}
      <button type="button" data-testid="nav-feedback" onClick={() => { chiudiAltro(); setFeedbackOpen(true); }} className="nav-azione">
        <MessageSquareHeart className="size-5" aria-hidden />
        <span className="nav-altro-testo">{t("feedback.title")}</span>
      </button>
    </>
  );

  return (
    <>
      <div className="nav-mobile">
        <div data-testid="nav-barra" className="nav-barra">
          {rendi(primarie)}
          <button
            type="button"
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
          <div id="nav-pannello" data-testid="nav-pannello" className="nav-pannello">
            {rendi(secondarie, chiudiAltro)}
            {azioniMobili}
          </div>
        )}
      </div>

      <div className="nav-desktop">
        <div className="flex min-w-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
          {shouldBlock && !isLoading && (
            <SidebarItem expanded={expanded} href={pathname} icon={Crown} label={t("dash.upgrade")} onClick={() => triggerPaywall()} accent />
          )}
          {rendi(DEST)}
          <div className="mt-auto flex flex-col gap-1">
            {expanded && (
              <div className="hidden lg:block">
                <div className="rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 p-3 text-white">
                  <p className="text-[13px] font-bold">✨ {t("dash.promo.title")}</p>
                  <p className="mt-1 text-[12.5px] leading-4 text-violet-100">{t("dash.promo.body")}</p>
                  <Link href="/genera-immagini" data-testid="sidebar-promo" className="mt-2.5 inline-flex h-8 items-center rounded-lg bg-white/20 px-3 text-[12.5px] font-semibold transition hover:bg-white/30">
                    {t("dash.promo.cta")}
                  </Link>
                </div>
              </div>
            )}
            <SidebarItem expanded={expanded} href={pathname} icon={MessageSquareHeart} label={t("feedback.title")} onClick={() => setFeedbackOpen(true)} />
            {onToggle && (
              <button type="button" onClick={onToggle} data-testid="sidebar-toggle" className="flex h-10 items-center gap-2 rounded-lg px-2 text-[13px] text-muted-foreground transition hover:bg-white/60">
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
