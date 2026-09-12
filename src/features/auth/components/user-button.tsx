"use client";

import { useSession, signOut } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import {CreditCard, History, Loader, LogOut, ShieldCheck, UserRound} from "lucide-react";
import { SegnoPro } from "@/components/segno-pro";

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
import { enDashboard } from "@/lib/i18n/en-dashboard";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

/**
 * `extra`: una voce di menu in piu', decisa da CHI MONTA il bottone.
 *
 * Esiste per una ragione misurata, non estetica: `UserButton` sta anche nella
 * testata dell'editor, e ogni import fatto qui dentro finisce nel pacchetto
 * iniziale dell'editor — che ha un tetto bloccante. Mettere qui la voce
 * «Analytics» lo ha sforato di 191 byte per un'icona che nell'editor non
 * serve. Passandola da fuori, la paga solo chi la usa.
 */
export const UserButton = ({ extra }: { extra?: React.ReactNode }) => {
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
  // Marco, 17/8: «157 entrambi» — admin E superuser vedono la voce del
  // pannello, come prima della voce 157.
  // ⚠️ La regola che DECIDE davvero è server-side, in
  // `lib/server/admin-auth.ts` (`ruoloApreIlPannello`): questa riga governa
  // solo la visibilità di una voce di menu, e non può importare quel modulo
  // perché si tirerebbe dietro il database dentro un componente client.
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
      <DropdownMenuTrigger className="outline-none relative" data-testid="menu-avatar">
        {!shouldBlock && !isLoading && (
          <div className="absolute -top-1 -left-1 z-10 flex items-center justify-center">
            <div className="rounded-full bg-card flex items-center justify-center p-1 drop-shadow-sm">
              <SegnoPro taglia="s" />
            </div>
          </div>
        )}
        <Avatar className="size-10 transition">
          <AvatarImage alt={name} src={imageUrl || ""} />
          <AvatarFallback className="bg-blue-500 font-medium text-primary-foreground flex items-center justify-center">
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
          <UserRound className="size-4 mr-2 text-marchio-testo" />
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
          <History className="size-4 mr-2 text-marchio-testo" />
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

            ⚠️⚠️ E NON VIVE QUI DENTRO, MA ARRIVA DA FUORI — perché il budget
            mi ha corretto. La prima stesura metteva la voce in questo file, e
            dichiaravo la scelta di lasciarla comparire anche nella testata
            dell'editor, dove `UserButton` è pure montato. Il tetto sul peso
            dell'editor è diventato rosso: **1.694.191 byte su 1.694.000**, cioè
            191 byte di troppo, perché l'icona `BarChart3` entrava nel pacchetto
            iniziale dell'editor per una voce che nell'editor non serve.

            È la stessa lezione del Brand Kit (rel. 40), che sforò di 115 byte e
            fu risolta spedendo i soli colori invece del kit intero: **una
            funzione paga il suo posto, non fa alzare il tetto**. Quindi la voce
            si passa da fuori con `extra`, e la montano solo le due testate
            della Dashboard. L'editor non importa più niente di tutto questo.

            Il difetto vero della prima versione non era il peso: era che avevo
            chiamato «decisione» una cosa di cui non avevo misurato il costo. */}
        {extra}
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
              <ShieldCheck className="size-4 mr-2 text-marchio-testo" />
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
