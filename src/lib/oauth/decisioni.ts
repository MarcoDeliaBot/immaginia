import { stessoDestinatario, verificaPkce } from "@/lib/oauth/protocollo";

// ─────────────────────────────────────────────────────────────────────────────
// LE DECISIONI, SEPARATE DA CHI LE ESEGUE (2/8)
//
// ⚠️ PERCHÉ NON STANNO DENTRO LE ROTTE, DOVE SAREBBERO PIÙ COMODE.
//
// «Questo codice si può spendere?» è una decisione con sei modi di dire di no:
// non esiste, è scaduto, è già stato speso, è di un altro client, la redirect
// non combacia, il PKCE non torna. Dentro una rotta, provarli tutti e sei
// richiede un database, sei righe fabbricate a mano e un giro HTTP per
// ciascuna — cioè, in pratica, non si provano: si prova quello facile e si
// guarda il codice per gli altri cinque.
//
// Qui sono funzioni pure che ricevono la riga già letta. Il database fa
// l'unica cosa che solo lui può fare — garantire che il consumo sia atomico,
// con un `UPDATE ... WHERE usedAt IS NULL` — e tutto il resto si esegue in un
// test unitario, compresi i casi che nella vita reale capitano una volta
// l'anno.
//
// ⚠️ E I MOTIVI ESCONO SOLO DA QUI. Verso il client diventano tutti
// `invalid_grant`: distinguerli sarebbe un oracolo che dice a chi prova quale
// pezzo ha già indovinato. Ma dentro servono, perché una prova che asserisce
// «ha rifiutato» senza sapere PERCHÉ è la prova che passa per il motivo
// sbagliato.
// ─────────────────────────────────────────────────────────────────────────────

export type MotivoCodice =
  | "gia-speso"
  | "scaduto"
  | "altro-client"
  | "redirect-diversa"
  | "pkce-fallito";

export interface RigaCodice {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export type Esito<M> = { ok: true } | { ok: false; motivo: M };

/**
 * Un codice di autorizzazione si spende se e solo se **tutte e cinque**
 * tornano. L'ordine non è casuale: prima le cose che non dipendono da segreti
 * (scadenza, proprietà), il PKCE per ultimo — è l'unico confronto costoso.
 */
export const esitoCodice = (
  riga: RigaCodice,
  richiesta: { clientId: string; redirectUri: string; verificatore: string },
  adesso: Date,
): Esito<MotivoCodice> => {
  // `usedAt` valorizzato qui significa che la riga è stata letta dopo il
  // consumo atomico, cioè che era già stata spesa.
  if (riga.usedAt) return { ok: false, motivo: "gia-speso" };
  if (riga.expiresAt.getTime() <= adesso.getTime()) {
    return { ok: false, motivo: "scaduto" };
  }
  if (riga.clientId !== richiesta.clientId) {
    return { ok: false, motivo: "altro-client" };
  }
  // ⚠️ RFC 6749 §4.1.3: identica a quella dell'autorizzazione, non «una di
  // quelle registrate». Un client con due redirect registrate potrebbe
  // altrimenti farsi autorizzare su una e ritirare il codice sull'altra.
  if (riga.redirectUri !== richiesta.redirectUri) {
    return { ok: false, motivo: "redirect-diversa" };
  }
  const pkce = verificaPkce(
    richiesta.verificatore,
    riga.codeChallenge,
    riga.codeChallengeMethod,
  );
  return pkce.ok ? { ok: true } : { ok: false, motivo: "pkce-fallito" };
};

export type MotivoToken =
  | "revocato"
  | "scaduto"
  | "altro-destinatario"
  | "tipo-sbagliato";

export interface RigaToken {
  kind: string;
  resource: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
}

/**
 * Un access token vale se non è revocato, non è scaduto, è davvero un access
 * token ed è nato per QUESTO server.
 *
 * ⚠️ `tipo-sbagliato` non è teoria. Access e refresh vivono nella stessa
 * tabella, hanno lo stesso formato e la stessa impronta: senza questo
 * controllo un refresh token — che dura trenta giorni — sarebbe spendibile
 * come access token, e tutto continuerebbe a funzionare. È il difetto che non
 * si vede perché non rompe niente.
 */
export const esitoAccesso = (
  riga: RigaToken,
  risorsaAttesa: string,
  adesso: Date,
): Esito<MotivoToken> => {
  if (riga.kind !== "access") return { ok: false, motivo: "tipo-sbagliato" };
  if (riga.revokedAt) return { ok: false, motivo: "revocato" };
  if (riga.expiresAt.getTime() <= adesso.getTime()) {
    return { ok: false, motivo: "scaduto" };
  }
  // Un token senza destinatario è un token nato prima che il campo esistesse:
  // vale, perché l'unico server è questo. Uno CON un destinatario diverso no.
  if (riga.resource && !stessoDestinatario(riga.resource, risorsaAttesa)) {
    return { ok: false, motivo: "altro-destinatario" };
  }
  return { ok: true };
};

export type MotivoRinnovo =
  | "tipo-sbagliato"
  | "gia-ruotato"
  | "revocato"
  | "scaduto"
  | "altro-client";

export interface RigaRinnovo {
  kind: string;
  clientId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedBy: string | null;
}

/**
 * ⚠️ `gia-ruotato` VIENE PRIMA DI `revocato`, e l'ordine è la contromisura.
 *
 * Quando un refresh token già sostituito ritorna, l'unica lettura onesta è che
 * ne esistano due copie: o l'ha usato il ladro, o l'ha usato il legittimo
 * mentre il ladro ha già il nuovo. In entrambi i casi si spegne tutta la
 * famiglia — e chi chiama deve poter distinguere questo caso da un banale
 * «scaduto», perché la reazione è diversa.
 */
export const esitoRinnovo = (
  riga: RigaRinnovo,
  clientId: string,
  adesso: Date,
): Esito<MotivoRinnovo> => {
  if (riga.kind !== "refresh") return { ok: false, motivo: "tipo-sbagliato" };
  if (riga.clientId !== clientId) return { ok: false, motivo: "altro-client" };
  if (riga.replacedBy) return { ok: false, motivo: "gia-ruotato" };
  if (riga.revokedAt) return { ok: false, motivo: "revocato" };
  if (riga.expiresAt.getTime() <= adesso.getTime()) {
    return { ok: false, motivo: "scaduto" };
  }
  return { ok: true };
};

/**
 * Al rinnovo il client può RESTRINGERE gli ambiti, mai allargarli
 * (RFC 6749 §6). Chiedere di più è un errore dichiarato, non un silenzioso
 * «ti do quello che avevi»: un client che crede di aver ottenuto di più
 * fallirà più tardi, in un punto che non somiglia alla causa.
 */
export const ambitiDelRinnovo = (
  avuti: readonly string[],
  chiesti: readonly string[] | null,
): { ok: true; ambiti: string[] } | { ok: false } => {
  if (!chiesti || !chiesti.length) return { ok: true, ambiti: [...avuti] };
  if (chiesti.some((a) => !avuti.includes(a))) return { ok: false };
  return { ok: true, ambiti: [...chiesti] };
};
