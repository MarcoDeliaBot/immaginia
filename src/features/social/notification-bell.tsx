"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S4 — la CAMPANELLA in navbar. Mostra un pallino col numero di notifiche
// non lette; al clic apre un pannello con l'elenco (chi ha fatto cosa, quando) e
// segna tutto come letto (il badge sparisce). Ogni riga è cliccabile e porta al
// design o al profilo di chi ha agito. Poll leggero ogni 60s per il conteggio.
// Vive nell'area /dashboard (utente loggato): da sloggato resta muta (0).
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { useSondaggioVisibile } from "@/hooks/use-sondaggio-visibile";
import {
  ArrowRightLeft,
  Bell,
  Check,
  FolderPlus,
  Heart,
  LifeBuoy,
  MessageCircle,
  MessageSquareQuote,
  Send,
  StickyNote,
  UserPlus,
  Users,
  StickyNote,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import {
  Notification,
  NotifType,
  fetchNotifications,
  fetchUnreadCount,
  markAllRead,
  notifLink,
  timeAgo,
} from "@/features/social/notifications";

const ICON: Record<NotifType, typeof Bell> = {
  follow: UserPlus,
  like: Heart,
  comment: MessageCircle,
  friend_request: Users,
  friend_accept: Check,
  support_reply: LifeBuoy,
  // Team (26/7): un'icona diversa per «ti hanno invitato» e «qualcosa si è
  // mosso», così si distinguono senza leggere.
  project_invite: FolderPlus,
  project_stage: ArrowRightLeft,
  // VOCE 170: una nota di un collaboratore — si distingue dall'icona.
  project_note: StickyNote,
  // Voce 45: una critica non è un commento — si distingue senza leggere.
  critique: MessageSquareQuote,
  // Voce 36: la richiesta e la sua accettazione condividono l'icona — sono la
  // stessa cosa in due momenti — e si distinguono dal colore: ambra = c'e' una
  // decisione da prendere, verde = e' andata.
  contatto_richiesta: Send,
  contatto_accettato: Check,
  // Voce 170: la nota è un foglietto appuntato, non un messaggio.
  project_note: StickyNote,
};
const ICON_COLOR: Record<NotifType, string> = {
  follow: "text-sky-500",
  like: "text-red-500",
  comment: "text-violet-500",
  friend_request: "text-amber-500",
  friend_accept: "text-emerald-500",
  support_reply: "text-marchio-testo",
  project_invite: "text-fuchsia-500",
  project_stage: "text-cyan-500",
  project_note: "text-amber-500",
  critique: "text-teal-500",
  contatto_richiesta: "text-amber-500",
  contatto_accettato: "text-emerald-500",
  project_note: "text-yellow-500",
};

export const NotificationBell = () => {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  // Conteggio al montaggio + sondaggio leggero ogni 60s, ma SOLO a scheda
  // visibile (voce 234): nascosta non chiama, e chi rientra ha un giro subito.
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);
  const giroNonLette = useCallback(async () => {
    const n = await fetchUnreadCount();
    if (vivo.current) setUnread(n);
  }, []);
  useSondaggioVisibile(giroNonLette, 60000);

  // chiudi cliccando fuori o con Esc
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = useCallback(async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      setLoading(true);
      const { notifications, unread: u } = await fetchNotifications();
      setItems(notifications);
      setLoading(false);
      // aprendo il pannello, tutto diventa "letto"
      if (u > 0) {
        setUnread(0);
        void markAllRead();
      }
    }
  }, [open]);

  const label = useCallback(
    (n: Notification): string => {
      const name =
        n.actorName ?? (n.actorHandle ? `@${n.actorHandle}` : t("notif.someone"));
      const title = n.meta ?? "";
      switch (n.type) {
        case "follow":
          return t("notif.follow", { name });
        case "like":
          return t("notif.like", { name, title });
        case "comment":
          return t("notif.comment", { name, title });
        case "friend_request":
          return t("notif.friend_request", { name });
        case "friend_accept":
          return t("notif.friend_accept", { name });
        case "support_reply":
          return t("notif.support_reply", { title });
        // Team (26/7): `meta` porta il nome del progetto e, per il passaggio
        // di stato, la colonna d'arrivo. Un avviso che dice solo «un progetto
        // è cambiato» costringe ad aprire la bacheca per sapere quale.
        case "project_invite":
          return t("notif.project_invite", { name, title });
        case "project_stage":
          return t("notif.project_stage", { name, title });
        // VOCE 170: la nota di un collaboratore. `meta` porta le prime 80
        // lettere della nota (tagliate sul server) — nel messaggio non finisce
        // mai la nota intera, né altro del progetto.
        case "project_note":
          return t("notif.project_note", { name, testo: title });
        // `meta` porta il titolo del lavoro: «ha criticato X» senza dire quale
        // costringerebbe ad aprire per sapere di cosa si parla.
        case "critique":
          return t("notif.critique", { name, title });
        // Voce 36: `meta` porta il MOTIVO della richiesta (una delle cinque
        // parole chiuse), mai il testo — la campanella si legge in un elenco,
        // e il messaggio si legge dopo aver accettato.
        case "contatto_richiesta":
          return t("notif.contatto_richiesta", { name });
        case "contatto_accettato":
          return t("notif.contatto_accettato", { name });
        // Voce 170: `meta` porta (in JSON) il titolo del progetto e i PRIMI
        // 80 caratteri della nota — un assaggio, mai il contenuto intero.
        // Un meta che non si parsa resta testo nudo: la riga non è mai vuota.
        case "project_note": {
          let titolo = "";
          let assaggio = "";
          try {
            const m = JSON.parse(n.meta ?? "") as { t?: unknown; n?: unknown };
            titolo = typeof m.t === "string" ? m.t : "";
            assaggio = typeof m.n === "string" ? m.n : "";
          } catch {
            titolo = n.meta ?? "";
          }
          return t("notif.project_note", { name, title: titolo, testo: assaggio });
        }
        default:
          return name;
      }
    },
    [t],
  );

  const openItem = useCallback(
    (n: Notification) => {
      setOpen(false);
      router.push(notifLink(n));
    },
    [router],
  );

  return (
    <div className="relative" ref={wrap}>
      <button
        type="button"
        data-testid="notif-bell"
        onClick={toggle}
        aria-label={t("notif.title")}
        className="relative size-10 rounded-full grid place-items-center text-muted-foreground hover:bg-muted transition"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span
            data-testid="notif-badge"
            className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-red-500 text-primary-foreground text-[11px] font-bold grid place-items-center tabular-nums ring-2 ring-white"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          data-testid="notif-panel"
          className="absolute right-0 mt-2 w-[360px] max-w-[92vw] rounded-2xl border bg-card shadow-xl overflow-hidden z-50"
        >
          <div className="px-4 py-3 border-b flex items-center gap-2">
            <Bell className="size-4 text-marchio-testo" />
            <span className="text-[15px] font-semibold text-foreground">
              {t("notif.title")}
            </span>
          </div>

          <div className="max-h-[420px] overflow-auto">
            {loading ? (
              <div className="py-10 text-center text-[14px] text-muted-foreground">
                …
              </div>
            ) : items.length === 0 ? (
              <p
                data-testid="notif-empty"
                className="py-10 px-4 text-center text-[14px] text-muted-foreground"
              >
                {t("notif.empty")}
              </p>
            ) : (
              <ul>
                {items.map((n) => {
                  const Icon = ICON[n.type] ?? Bell;
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        data-testid="notif-item"
                        data-read={n.read ? "1" : "0"}
                        onClick={() => openItem(n)}
                        className={cn(
                          "w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-muted transition border-b last:border-b-0",
                          !n.read && "bg-primary/5",
                        )}
                      >
                        <span className="relative shrink-0">
                          {n.actorImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={n.actorImage}
                              alt=""
                              className="size-9 rounded-full object-cover"
                            />
                          ) : (
                            <span className="size-9 rounded-full bg-primary/15 text-marchio-testo text-[14px] font-semibold grid place-items-center">
                              {(n.actorName ?? n.actorHandle ?? "?")
                                .slice(0, 1)
                                .toUpperCase()}
                            </span>
                          )}
                          <span
                            className={cn(
                              "absolute -bottom-0.5 -right-0.5 size-4 rounded-full bg-card grid place-items-center",
                              ICON_COLOR[n.type],
                            )}
                          >
                            <Icon className="size-3" />
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] text-foreground leading-snug">
                            {label(n)}
                          </span>
                          <span className="block text-[12px] text-muted-foreground mt-0.5">
                            {timeAgo(n.createdAt, lang)}
                          </span>
                        </span>
                        {!n.read && (
                          <span className="mt-1 size-2 rounded-full bg-primary shrink-0" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
