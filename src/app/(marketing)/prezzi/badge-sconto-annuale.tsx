import type { ReactElement } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// IL CONTRASSEGNO «2 MESI GRATIS» — NEL DOM SOLO SULL'ANNUALE (#147).
//
// Prima viveva inline nella riga del selettore e si rendeva SEMPRE: sul mensile
// restava acceso un vantaggio che vale solo pagando a anno, cioè un'informazione
// smentita dal comando che le sta accanto. Qui il badge esiste soltanto quando
// `annuale` è vero: sul mensile la funzione torna `null`, quindi non resta né
// testo, né spazio nella riga flex, né la coda per chi ascolta.
//
// ⚠️ IL NUMERO ARRIVA DA FUORI, e non si scrive qui: `mesiGratis` è il
// `mesiRegalati(...)` già calcolato dalla pagina sulla fonte unica `listino.ts`.
// Un secondo posto dove scrivere «2» sarebbe un secondo posto dove sbagliarlo.
//
// ⚠️ LA CODA `sr-only` NON È UN ORNAMENTO: staccato dal link «Annuale», il testo
// «2 mesi gratis» da solo non direbbe più a quale periodo si riferisce. Perciò
// vive e sparisce INSIEME al badge — sul mensile non deve annunciare nulla.
// ─────────────────────────────────────────────────────────────────────────────
export const BadgeScontoAnnuale = ({
  annuale,
  mesiGratis,
}: {
  annuale: boolean;
  mesiGratis: number;
}): ReactElement | null =>
  annuale ? (
    <p className="pz-sconto" data-testid="prezzi-sconto-annuale">
      {mesiGratis} mesi gratis
      <span className="sr-only"> scegliendo il pagamento annuale</span>
    </p>
  ) : null;
