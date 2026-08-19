import { TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// IL MESSAGGIO D'ERRORE DELL'AUTENTICAZIONE (28/7, punto 1i della coda).
//
// ── IL DIFETTO ──
// Questo riquadro era ripetuto **cinque volte** — accesso, registrazione,
// password dimenticata, reimposta password, verifica email — sempre con
// `text-destructive` su `bg-destructive/15`. Misurato dal browser: testo
// #c81e5f su #f7dde7, cioè **contrasto 4,32** contro i 4,5 richiesti da WCAG AA.
//
// Non è pedanteria da spunta: è l'unico testo che una persona legge **proprio
// quando è bloccata fuori**, e chi ha una vista ridotta o uno schermo al sole è
// esattamente chi in quel momento non deve faticare. Cinque copie dello stesso
// riquadro volevano dire cinque occasioni di sbagliarlo di nuovo: adesso ce n'è
// una, e il colore giusto sta scritto in un posto solo.
//
// ── PERCHÉ 41% (E POI IL TOKEN AL 40%) ──
// Il calcolo dà 44% di luminosità come primo valore che raggiunge 4,50 — cioè
// **esattamente** la soglia. Un margine di zero significa che il prossimo
// ritocco al colore del marchio la riporta sotto senza che nessuno se ne
// accorga. Il 19/8 (X13) Marco ha approvato il TOKEN globale al 40%: da quel
// giorno questo riquadro usa `text-destructive` e il colore giusto sta di
// nuovo in un posto solo, con tutte le altre superfici tinta allineate.
//
// ── COME È SALTATO FUORI ──
// La suite di accessibilità diceva di controllare `/support`. Ma `/support` sta
// dentro `(dashboard)`, quindi un ospite viene rimandato al login: l'audit
// stampava «PASS · /support» **senza aver mai visto /support**, e misurava la
// schermata d'accesso. Quando il rimando portava con sé `?error=`, il riquadro
// c'era e la violazione compariva; quando non lo portava, spariva. Ecco i «tre
// esiti diversi sulla stessa build» del punto 1i: non un test ballerino, un
// test che guardava una pagina diversa da quella che dichiarava.
// ─────────────────────────────────────────────────────────────────────────────

interface AuthErrorProps {
  children: React.ReactNode;
  className?: string;
  /** Alcune schermate hanno già un aggancio di prova proprio: si conserva. */
  testId?: string;
}

export const AuthError = ({ children, className, testId }: AuthErrorProps) => (
  <div
    // `role="alert"` non c'era: il messaggio compare DOPO l'invio del modulo,
    // quindi chi usa un lettore di schermo non lo sentiva — restava fermo sul
    // pulsante senza sapere perché non era entrato.
    role="alert"
    data-testid={testId ?? "auth-error"}
    className={cn(
      "flex items-center gap-x-2 rounded-md bg-destructive/15 p-3 text-sm text-destructive",
      className,
    )}
  >
    <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
    <p>{children}</p>
  </div>
);
