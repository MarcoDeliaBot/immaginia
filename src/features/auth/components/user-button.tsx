"use client";

import { useSession, signOut } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { BarChart3, CreditCard, Crown, History, Loader, LogOut, ShieldCheck, UserRound } from "lucide-react";

import { 
  Avatar, 
  AvatarFallback, 
  AvatarImage
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useBilling } from "@/features/subscriptions/api/use-billing";
import { useI18n } from "@/lib/i18n";

export const UserButton = () => {
  const { t } = useI18n();
  const { shouldBlock, triggerPaywall, isLoading } = usePaywall();
  const mutation = useBilling();
  const session = useSession();

  // ruolo (19/7): la voce "Pannello di controllo" appare solo ad
  // admin/superuser. {role:null} per tutti gli altri — mai un errore.
  const { data: me } = useQuery<{ role: string | null }>({
    queryKey: ["admin-me"],
    queryFn: async () => {
      const r = await fetch("/api/admin/me");
      if (!r.ok) return { role: null };
      return r.json();
    },
    staleTime: 5 * 60_000,
    enabled: session.status === "authenticated",
  });
  const isAdmin = me?.role === "admin" || me?.role === "superuser";

  // L'avatar NON vive più nel cookie di sessione (una data-URL base64 lì
  // dentro faceva esplodere gli header → 494, incidente 22/7): lo si carica
  // dal profilo via API, con fallback all'immagine di sessione (OAuth) e poi
  // all'iniziale del nome.
  const { data: profile } = useQuery<{ image?: string | null; handle?: string | null }>({
    queryKey: ["users-me-avatar"],
    queryFn: async () => {
      const r = await fetch("/api/users/me");
      if (!r.ok) return {};
      const j = await r.json().catch(() => ({}));
      return { image: j?.data?.image ?? null, handle: j?.data?.handle ?? null };
    },
    staleTime: 5 * 60_000,
    enabled: session.status === "authenticated",
  });

  const onClick = () => {
    if (shouldBlock) {
      triggerPaywall();
      return;
    }

    mutation.mutate();
  };

  if (session.status === "loading") {
    return <Loader className="size-4 animate-spin text-muted-foreground" />
  }

  if (session.status === "unauthenticated" || !session.data) {
    return null;
  }

  const name = session.data.user?.name || session.data.user?.email || "?";
  const imageUrl = profile?.image || session.data?.user?.image;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger className="outline-none relative">
        {!shouldBlock && !isLoading && (
          <div className="absolute -top-1 -left-1 z-10 flex items-center justify-center">
            <div className="rounded-full bg-white flex items-center justify-center p-1 drop-shadow-sm">
              <Crown className="size-3 text-yellow-500 fill-yellow-500" />
            </div>
          </div>
        )}
        <Avatar className="size-10 hover:opcaity-75 transition">
          <AvatarImage alt={name} src={imageUrl || ""} />
          <AvatarFallback className="bg-blue-500 font-medium text-white flex items-center justify-center">
            {name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {/* Vai al mio profilo (Marco 23/7): apre il profilo pubblico /u/<handle>;
            se l'handle non è ancora impostato, porta a /account per crearlo. */}
        <DropdownMenuItem
          className="h-10"
          data-testid="menu-my-profile"
          onClick={() => {
            window.location.href = profile?.handle
              ? `/u/${profile.handle}`
              : "/account";
          }}
        >
          <UserRound className="size-4 mr-2 text-primary" />
          {t("dash.myProfile")}
        </DropdownMenuItem>
        {/* La tua attività (26/7): esce dalla Dashboard e vive qui, dove si
            cercano le cose che riguardano te e non la creazione. */}
        <DropdownMenuItem
          className="h-10"
          data-testid="menu-attivita"
          onClick={() => {
            window.location.href = "/attivita";
          }}
        >
          <History className="size-4 mr-2 text-primary" />
          {t("attivita.title")}
        </DropdownMenuItem>
        {/* ── ANALYTICS, ARRIVATA DALLA BARRA LATERALE (3/8, chiesta da Marco) ──
            Stessa ragione della voce qui sopra: la barra laterale è per
            **creare**, questo menu è per le cose **tue**. I numeri dei tuoi
            lavori sono le seconde.

            ⚠️ È UN LINK VERO, e non è un dettaglio di stile. Le altre voci di
            questo menu navigano con `window.location.href`, quindi non sono
            collegamenti: non si aprono in una scheda nuova, il tasto centrale
            non fa niente e un lettore di schermo le annuncia come pulsanti. Con
            `asChild` la voce resta una voce di menu **ed è** un `<a href>`.
            Serviva anche alla prova: `test-analytics-mie` verifica da sempre che
            Analytics sia «un collegamento vero e non una scritta con PRESTO»
            contando `a[href="/analytics"]`, e spostandola qui quel selettore
            sarebbe sparito — non perché la funzione fosse rotta, ma perché il
            menu non usa link. Un test che diventa rosso mentre il prodotto
            migliora è un test che va capito, non aggirato.

            ⚠️ E SÌ, COMPARE ANCHE NELLA TESTATA DELL'EDITOR. `UserButton` è
            montato in quattro posti, editor compreso, dove Analytics non c'è
            mai stata. È una **scelta**, non un effetto subito: nell'editor
            questo menu mostra già profilo, attività, abbonamento e uscita —
            cioè le cose tue — e Analytics è dello stesso genere. Nasconderla
            lì avrebbe voluto dire passare una prop attraverso quattro punti di
            montaggio per rendere il menu diverso da sé stesso a seconda della
            pagina: più codice per un prodotto meno prevedibile. */}
        <DropdownMenuItem className="h-10" data-testid="menu-analytics" asChild>
          <Link href="/analytics">
            <BarChart3 className="size-4 mr-2 text-primary" />
            {t("dash.nav.analytics")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {isAdmin && (
          <>
            <DropdownMenuItem
              className="h-10"
              data-testid="menu-admin-panel"
              onClick={() => {
                window.location.href = "/admin";
              }}
            >
              <ShieldCheck className="size-4 mr-2 text-primary" />
              {t("dash.adminPanel")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem
          disabled={mutation.isPending}
          onClick={onClick}
          className="h-10"
        >
          <CreditCard className="size-4 mr-2" />
          {t("dash.billing")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="h-10" onClick={() => signOut()}>
          <LogOut className="size-4 mr-2" />
          {t("dash.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
