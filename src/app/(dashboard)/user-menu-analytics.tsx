"use client";

import { BarChart3, Gift, Settings, Users } from "lucide-react";
import Link from "next/link";

import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n";
import { enDash } from "@/lib/i18n/en-dash";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enDashboard } from "@/lib/i18n/en-dashboard";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enDash);

// ─────────────────────────────────────────────────────────────────────────────
// LA VOCE «ANALYTICS» DEL MENU AVATAR (3/8, chiesta da Marco).
//
// ── PERCHÉ STA IN UN FILE SUO, E NON DENTRO `UserButton` ──
// Non è organizzazione del codice: è **peso misurato**. `UserButton` è montato
// anche nella testata dell'editor, quindi ogni import fatto là dentro entra nel
// pacchetto iniziale dell'editor — che ha un tetto bloccante. Mettendo qui
// l'icona si sforava di **191 byte** (1.694.191 su 1.694.000) per una voce che
// nell'editor non serve.
//
// È la stessa lezione del Brand Kit (rel. 40): sforò di 115 byte e fu risolta
// spedendo i soli colori invece del kit intero. **Una funzione paga il suo
// posto, non fa alzare il tetto.** Vivendo sotto `(dashboard)`, questo file
// entra solo nei pacchetti che lo importano davvero.
//
// ── PERCHÉ È UN LINK VERO ──
// Le altre voci di quel menu navigano con `window.location.href`, quindi non
// sono collegamenti: non si aprono in una scheda nuova, il tasto centrale non
// fa niente, e un lettore di schermo le annuncia come pulsanti. Con `asChild`
// questa resta una voce di menu **ed è** un `<a href>`.
// ─────────────────────────────────────────────────────────────────────────────
export const VoceMenuAnalytics = () => {
  const { t } = useI18n();
  return (
    <DropdownMenuItem className="h-10" data-testid="menu-analytics" asChild>
      <Link href="/analytics">
        <BarChart3 className="size-4 mr-2 text-marchio-testo" />
        {t("dash.nav.analytics")}
      </Link>
    </DropdownMenuItem>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// «PREMI» E «IMPOSTAZIONI» (5/8, chieste da Marco) — E PERCHÉ STANNO IN QUESTO
// FILE E NON IN UNO LORO.
//
// Stesso criterio della voce qui sopra: **la barra laterale serve a CREARE,
// questo menu serve alle cose TUE.** Un premio vinto e le proprie impostazioni
// sono le seconde, quindi escono da `sidebar-routes.tsx` ed entrano qui.
//
// ⚠️ LA PRIMA STESURA LE AVEVA MESSE IN UN FILE NUOVO, ED È COSTATA 335 BYTE.
// Misurato, non temuto: `user-menu-account.tsx` faceva salire il pacchetto
// iniziale dell'editor da 423.360 a **423.695 su 423.500** — 195 byte oltre il
// tetto, con la build rossa. Il motivo non è il codice (poche righe): è che
// **ogni file con `"use client"` è un confine di modulo**, e i confini si pagano
// nei chunk condivisi che l'editor scarica pur non mostrando mai la Dashboard.
// È lo stesso fenomeno già scritto per la voce 32 e per il «+» della testata:
// il costo non passa da dove lo si scrive, passa da come webpack raggruppa.
//
// Unendole al modulo che già esisteva il confine sparisce. **La regola resta
// quella della release 40: una funzione paga il suo posto, non fa alzare il
// tetto.** Il tetto non è stato toccato.
//
// ⚠️ Nessuna chiave di traduzione nuova: `dash.nav.settings` e `premi.title`
// esistono già — le usava la barra laterale. Spostare una voce non deve costare
// trentadue dizionari.
//
// ── PERCHÉ UN COMPONENTE SOLO E NON TRE PROP ──
// `UserButton` accetta UN nodo (`extra`). Passare un frammento da entrambe le
// testate vorrebbe dire scrivere lo stesso elenco in due posti — il difetto che
// il 5/8 ha fatto rifare la navigazione mobile, dove cinque destinazioni erano
// duplicate e una era rimasta indietro. L'elenco vive qui; le testate ne
// nominano uno solo.
// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ «COMMUNITY» SI È AGGIUNTA L'8/8, chiesta da Marco, e il criterio non
// cambia: `/reputazione` è il TUO profilo professionale — portfolio, critiche
// ricevute, disponibilità, richieste aperte — non uno strumento con cui si crea
// qualcosa. Sta accanto ad Analytics perché rispondono alla stessa domanda:
// «come sto andando io».
//
// ⚠️ Nessuna chiave nuova: `dash.nav.community` esiste già in `en-dash.ts` (la
// usava la barra laterale) e questo file registra già quel dizionario. Spostare
// una voce non deve costare trentadue traduzioni.
export const VociMenuDashboard = () => {
  const { t } = useI18n();
  return (
    <>
      <VoceMenuAnalytics />
      <DropdownMenuItem className="h-10" data-testid="menu-comunita" asChild>
        <Link href="/reputazione">
          <Users className="size-4 mr-2 text-marchio-testo" />
          {t("dash.nav.community")}
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem className="h-10" data-testid="menu-premi" asChild>
        <Link href="/premi">
          <Gift className="size-4 mr-2 text-marchio-testo" />
          {t("premi.title")}
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem className="h-10" data-testid="menu-impostazioni" asChild>
        <Link href="/account">
          <Settings className="size-4 mr-2 text-marchio-testo" />
          {t("dash.nav.settings")}
        </Link>
      </DropdownMenuItem>
    </>
  );
};
