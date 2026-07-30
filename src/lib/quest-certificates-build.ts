// ─────────────────────────────────────────────────────────────────────────────
// QUALI ATTESTATI HA UNA PERSONA, IN UN POSTO SOLO (30/7).
//
// ── PERCHÉ ESISTE QUESTO FILE ──
// La regola («uno per il livello raggiunto, uno per ogni percorso completato,
// e nessuno senza @handle») stava scritta **dentro la rotta** `/api/quest`. Da
// oggi la stessa regola serve anche al profilo pubblico: due copie di una regola
// vogliono dire che il giorno che si aggiunge un tipo di attestato una delle due
// resta indietro — e le due superfici cominciano a dire cose diverse dello
// stesso traguardo.
//
// ── NIENTE @HANDLE, NIENTE ATTESTATI ──
// Un attestato è **pubblico** e non deve mai portare l'email. L'unico
// identificatore che si può mostrare è l'@handle: chi non l'ha scelto non ne
// riceve, e non è una limitazione da aggirare — è la ragione per cui
// l'attestato si può mandare a chiunque.
// ─────────────────────────────────────────────────────────────────────────────
import { createQuestCertificate, type CertificateKind } from "@/lib/quest-certificate";

export interface AttestatoEmesso {
  kind: CertificateKind;
  subject: string;
  token: string;
  xp: number;
}

/** La forma minima di ciò che serve: quanto basta, non tutto `calculateQuest`. */
export interface QuestPerAttestati {
  xp: number;
  level: { name: string };
  paths: { path: string; xp: number; achieved: number; total: number }[];
}

/**
 * Gli attestati di una persona.
 *
 * `issuedAt` si passa da fuori — non si legge l'orologio qui — così due chiamate
 * con lo stesso istante producono gli **stessi token**. Serve a due cose: le
 * prove diventano riproducibili, e la lettura in cache del profilo pubblico non
 * cambia risposta a ogni richiesta.
 */
export const attestatiDaQuest = (
  quest: QuestPerAttestati,
  handle: string,
  issuedAt: number,
): AttestatoEmesso[] => {
  const pulito = handle.trim();
  if (!pulito) return [];

  const fuori: AttestatoEmesso[] = [];

  // Il livello: solo se ha guadagnato qualcosa. Un attestato «Livello
  // Scintilla, 0 XP» sarebbe un premio per essersi iscritti.
  if (quest.xp > 0) {
    fuori.push({
      kind: "level",
      subject: quest.level.name,
      xp: quest.xp,
      token: createQuestCertificate({
        kind: "level",
        subject: quest.level.name,
        handle: pulito,
        xp: quest.xp,
        issuedAt,
      }),
    });
  }

  // I percorsi: solo quelli COMPLETATI. `total > 0` esclude i percorsi vuoti,
  // che altrimenti risulterebbero completati per vacuità.
  for (const path of quest.paths) {
    if (path.total > 0 && path.achieved === path.total) {
      fuori.push({
        kind: "path",
        subject: path.path,
        xp: path.xp,
        token: createQuestCertificate({
          kind: "path",
          subject: path.path,
          handle: pulito,
          xp: path.xp,
          issuedAt,
        }),
      });
    }
  }

  return fuori;
};
