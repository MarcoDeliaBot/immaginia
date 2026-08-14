"use client";

import { CloudOff, LogIn, Sparkles } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enEditorExit } from "@/lib/i18n/en-editor-exit";
import type { AzioneDemo } from "@/lib/demo";

registraDizionarioExtra(enEditorExit);

// ─────────────────────────────────────────────────────────────────────────────
// IL DIVIETO DELLA DEMO, SPIEGATO (voce 105)
//
// ── COSA SOSTITUISCE ──
// Prima di oggi le quattro azioni vietate non erano vietate: erano **finte**.
// «Salvato» compariva senza che niente fosse salvato, «Condividi» copiava
// l'indirizzo di una demo vuota, «Scarica» produceva davvero un file. Tre
// bugie e una porta aperta. Adesso ognuna delle quattro dice la stessa cosa
// con parole sue: qui non si conserva niente, e per conservarlo serve un
// account.
//
// ── ⚠️ PERCHÉ NON PORTA VIA DA SOLA ──
// La tentazione era mandare dritti a `/sign-up`. Ma chi sta provando il
// prodotto ha appena disegnato qualcosa, e una navigazione non chiesta gliela
// porta via dallo schermo: si registrerebbe per ritrovare un foglio vuoto. Qui
// si sceglie — «Registrati» oppure «Continua a provare» — e la seconda riporta
// esattamente al disegno di prima, che non è mai stato toccato.
//
// ── ⚠️ E PERCHÉ DICE ANCHE COSA **NON** SUCCEDE ──
// La riga sotto le due scelte («il tuo disegno resta qui») è la parte che
// impedisce l'unico malinteso serio: una finestra che parla di salvataggio,
// vista di sfuggita, si legge come «hai perso il lavoro». Non è così, e va
// scritto — la persona sta guardando il proprio disegno mentre lo legge.
//
// ── ARRIVA A CARICAMENTO DIFFERITO ──
// La vede solo chi tocca una delle quattro azioni in demo, cioè nessuno degli
// utenti registrati. Stessa regola della finestra «Crea nuovo» e di quella
// dell'uscita: il posto giusto è «più tardi», non «più grande».
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Una frase per azione: quello che quel pulsante avrebbe fatto, e perché qui
 * non lo fa. Il testo cambia perché il malinteso cambia — chi preme «Salva»
 * teme di perdere il lavoro, chi preme «Condividi» sta per mandare a qualcuno
 * un indirizzo che non mostra niente.
 */
// ⚠️ UNA SOLA DEFINIZIONE, E STA QUI. Non in `lib/demo.ts`, che lo importa
// anche il server: chi mostra queste chiavi registra `en-editor-exit.ts`, e
// il server non deve trascinarsi dietro quel dizionario. Qui invece
// siamo dentro l'unico componente che quelle quattro frasi le mostra.
// ⚠️ TIPIZZATA SU `TranslationKey`, NON SU `string`. Con `string` un refuso
// («demo.blocco.exporta») compilava benissimo e si vedeva soltanto a
// schermo, come chiave grezza dentro la finestra — cioè nel punto in cui
// stiamo chiedendo a qualcuno di fidarsi e registrarsi. Così invece non
// compila, e in più il tipo pretende che le quattro azioni ci siano tutte:
// aggiungerne una quinta a `AZIONI_VIETATE_IN_DEMO` senza la sua frase
// diventa un errore qui.
const MOTIVO_DEMO: Record<AzioneDemo, TranslationKey> = {
  salva: "demo.blocco.salva",
  condividi: "demo.blocco.condividi",
  pubblica: "demo.blocco.pubblica",
  esporta: "demo.blocco.esporta",
};

interface RegistrazioneDemoDialogProps {
  /** L'azione che è stata rifiutata, o `null` se la finestra è chiusa. */
  azione: AzioneDemo | null;
  onRegistrati: () => void;
  onChiudi: () => void;
}

export const RegistrazioneDemoDialog = ({
  azione,
  onRegistrati,
  onChiudi,
}: RegistrazioneDemoDialogProps) => {
  const { t } = useI18n();

  return (
    <Dialog
      open={azione !== null}
      onOpenChange={(aperto) => {
        if (!aperto) onChiudi();
      }}
    >
      <DialogContent
        data-testid="demo-registrazione-dialog"
        data-azione={azione ?? ""}
        className="max-w-md"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-x-2">
            <CloudOff className="size-5 text-muted-foreground" />
            {t("demo.blocco.titolo")}
          </DialogTitle>
          <DialogDescription>
            {azione ? t(MOTIVO_DEMO[azione]) : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-y-2">
          <Button
            data-testid="demo-registrati"
            autoFocus
            className="gap-x-2"
            onClick={onRegistrati}
          >
            <Sparkles className="size-4" />
            {t("demo.blocco.registrati")}
          </Button>
          <Button
            variant="outline"
            data-testid="demo-continua"
            className="gap-x-2"
            onClick={onChiudi}
          >
            <LogIn className="size-4 rotate-180" />
            {t("demo.blocco.continua")}
          </Button>
        </div>

        {/* ⚠️ Sotto le scelte, non sopra: è una rassicurazione, e una
            rassicurazione letta prima del problema non rassicura nessuno. */}
        <p className="text-center text-[13px] leading-snug text-muted-foreground">
          {t("demo.blocco.resta")}
        </p>
      </DialogContent>
    </Dialog>
  );
};
