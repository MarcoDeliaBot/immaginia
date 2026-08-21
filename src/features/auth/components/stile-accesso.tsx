"use client";

import Link from "next/link";

import { useI18n } from "@/lib/i18n";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

// ==========================================================================
// LA LINGUA VISIVA DELLE CINQUE SCHERMATE D'INGRESSO (blocco A)
// ==========================================================================
// Sta in un posto solo perche' le schermate sono CINQUE - ingresso,
// registrazione, password dimenticata, reimposta, verifica email - e una
// card che si scrive cinque volte a mano diventa cinque card diverse al
// primo ritocco. Qui non c'e' nessuna decisione nuova: c'e' la stessa
// decisione, scritta una volta.
//
// IL DOSAGGIO, CHE SI CONTA, per schermata:
//   pieno sfumato ... 1  -> il pulsante principale (`Button` variante
//                           `default`, che porta gia' la sfumatura e
//                           l'alone: qui non si aggiunge niente)
//   bordo sfumato ... 2  -> il bordo della card e il divisore. NON sono
//                           accostati: uno sta sul perimetro, l'altro in
//                           mezzo al contenuto.
//   testo sfumato ... 1  -> il titolo, in cima. Non e' sulla stessa fila
//                           del pulsante pieno, che sta a meta' card.
//
// I COLORI SONO TOKEN, MAI SCRITTI A MANO. `hsl(var(--primary))` e
// `hsl(var(--fucsia))`, come fa gia' `button.tsx`: cosi' reggono il tema
// chiaro e quello scuro, e il cancello della grafica non conta un colore
// in piu': lui cerca gli esadecimali e la notazione rosso/verde/blu di
// CSS, non le tinte prese da un token.
//
// ATTENZIONE, QUI SOTTO NON SI SCRIVONO COLORI NEMMENO NEI COMMENTI: il
// cancello legge il file intero, commenti compresi, e una notazione
// citata per spiegare gli sembra un difetto vero. E' la trappola gia'
// pagata in `button.tsx`.
// ==========================================================================

// -- LA CARD ---------------------------------------------------------------
// Il bordo sfumato e' il trucco delle DUE sfondi sovrapposti: il primo, di
// tinta unita, ritagliato sulla scatola INTERNA (`padding-box`); il secondo,
// la sfumatura, ritagliato sulla scatola col bordo (`border-box`). Dove c'e'
// il bordo il primo non arriva, e si vede il secondo. Per questo il bordo
// dev'essere `transparent`: se avesse un colore, coprirebbe la sfumatura.
//
// LE DUE OMBRE stanno in UN token solo (`finestra-marchio`) e non in due
// classi: due `shadow-*` di Tailwind scrivono la stessa proprieta', e la
// seconda cancella la prima. Il token le somma - la scura di profondita' e
// quella colorata del marchio - ed evita un'ombra arbitraria scritta a
// mano nel sorgente, che il cancello conterebbe come un difetto in piu'.
export const CLASSI_CARD_ACCESSO = cn(
  "rounded-22 border border-transparent shadow-finestra-marchio",
  "[background-image:linear-gradient(hsl(var(--card)),hsl(var(--card))),linear-gradient(135deg,hsl(var(--primary)),hsl(var(--fucsia)))]",
  "[background-origin:border-box] [background-clip:padding-box,border-box]",
);

// -- IL TITOLO -------------------------------------------------------------
// Solo CLASSI, non un componente col suo tag: quattro schermate su cinque
// usano `CardTitle` (che rende un h3) e la registrazione usa un h1 vero,
// deciso il 25/7 per l'audit SEO. Un componente qui imporrebbe un tag solo
// e cambierebbe la struttura delle intestazioni di quattro pagine - che non
// e' una cosa di grafica.
export const CLASSI_TITOLO_SFUMATO = cn(
  "bg-clip-text text-transparent",
  "[background-image:linear-gradient(100deg,hsl(var(--primary)),hsl(var(--fucsia)))]",
);

// -- IL DIVISORE -----------------------------------------------------------
// Resta il `Separator` di Radix, con dentro `decorative`: cambia il colore,
// non il componente. La riga si spegne ai due capi invece di finire di
// netto contro il bordo della card.
//
// ATTENZIONE: `bg-transparent` PRIMA serve. `Separator` porta `bg-border`,
// e un fondo pieno sotto la sfumatura la renderebbe una riga piatta.
export const DivisoreAccesso = () => (
  <Separator
    className={cn(
      "bg-transparent",
      "[background-image:linear-gradient(90deg,transparent,hsl(var(--primary)/0.55),hsl(var(--fucsia)/0.55),transparent)]",
    )}
  />
);

// -- I COLLEGAMENTI LEGALI -------------------------------------------------
// Privacy . Termini, in fondo a ogni schermata d'ingresso.
//
// ⛔ INTERNI, `/privacy` e `/termini`, mai l'indirizzo assoluto: con quello
// si esce dall'applicazione e la lingua scelta si perde. Il cancello
// `test-legal.mjs` cerca esattamente `a[href="/termini"]`.
//
// Le due stringhe ESISTONO GIA' in tutti i dizionari (`footer.privacy` e
// `footer.terms`, usate dal fondo pagina della vetrina): nessuna chiave
// nuova, nessun dizionario toccato.
//
// La misura e' `min` (14px), il pavimento del progetto: era `text-xs`,
// cioe' 12px.
export const PiedeLegale = ({ className }: { className?: string }) => {
  const { t } = useI18n();
  return (
    <p className={cn("text-min text-muted-foreground", className)}>
      <Link href="/privacy" className="text-marchio-testo hover:underline">
        {t("footer.privacy")}
      </Link>
      {" · "}
      <Link href="/termini" className="text-marchio-testo hover:underline">
        {t("footer.terms")}
      </Link>
    </p>
  );
};
