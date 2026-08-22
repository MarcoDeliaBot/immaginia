"use client";

// SOCIAL S4 — icona BUSTA in navbar (dashboard): porta a /messages e mostra il
// badge coi messaggi non letti (poll leggero ogni 60s, come la campanella).

import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { fetchUnreadMessages } from "@/features/social/messages";

export const MessagesIcon = () => {
  const { t } = useI18n();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const n = await fetchUnreadMessages();
      if (alive) setUnread(n);
    };
    tick();
    const iv = setInterval(tick, 60000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, []);

  return (
    <Link
      href="/messages"
      data-testid="msgs-icon"
      aria-label={t("messages.title")}
      className="relative size-10 rounded-full grid place-items-center text-muted-foreground hover:bg-muted transition"
    >
      <Mail className="size-5" />
      {unread > 0 && (
        <span
          data-testid="msgs-badge"
          className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-red-500 text-primary-foreground text-[11px] font-bold grid place-items-center tabular-nums ring-2 ring-white"
        >
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
};
