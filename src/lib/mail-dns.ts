// ─────────────────────────────────────────────────────────────────────────────
// «HO PREMUTO INVIA E NON È ARRIVATA NIENTE» — la diagnosi mancante (26/7).
//
// Il pannello diceva «Email inviata», e l'email non arrivava. Non era una
// bugia del codice: il server di posta l'aveva davvero **accettata**. È che
// accettare e consegnare sono due cose diverse, e in mezzo c'è Gmail.
//
// Dal 2024 Gmail (e Outlook a ruota) **scarta** la posta che arriva da un
// dominio senza SPF né DKIM. Non la mette nello spam: la butta, spesso senza
// nemmeno un rimbalzo visibile. Chi manda vede «accettata» e non capisce.
//
// Questo modulo guarda i record DNS del dominio del mittente e dice, in
// italiano, che cosa manca e che cosa scriverci. È **puro**: entra ciò che il
// DNS ha risposto, esce il giudizio. Le interrogazioni vere le fa la rotta,
// così questa parte si può verificare per intero senza rete.
// ─────────────────────────────────────────────────────────────────────────────

export type MailAuthState = "ok" | "assente" | "sospetto";

export interface MailAuthCheck {
  id: "spf" | "dkim" | "dmarc";
  label: string;
  stato: MailAuthState;
  /** Che cosa significa, per chi non sa cosa sia un record TXT. */
  spiegazione: string;
  /** Il valore da incollare, quando possiamo suggerirlo noi. */
  daScrivere?: string;
  /** Quello che c'è adesso, se c'è. */
  trovato?: string;
}

/** Ciò che la rotta ha letto dal DNS. Stringhe grezze, nessuna magia. */
export interface MailDnsFacts {
  /** Tutti i TXT del dominio. */
  txt: string[];
  /** I TXT di `_dmarc.<dominio>`. */
  dmarc: string[];
  /** I selettori DKIM trovati fra quelli tentati. */
  dkimSelettori: string[];
  /** L'IP del server di posta, se risolto: entra nell'SPF suggerito. */
  ip?: string | null;
  /**
   * I TXT come li vede il **server di posta stesso**, interrogato direttamente.
   *
   * Serve a riconoscere la trappola più insidiosa di tutte (26/7): il pannello
   * di controllo del server — Plesk, cPanel — tiene una *sua* copia della zona
   * DNS e ci scrive dentro l'SPF, spesso da solo. Quella copia però non è
   * autoritativa: il mondo interroga i nameserver del registrar, e lì il
   * record non c'è. Il risultato è un SPF che esiste, si vede nel pannello, e
   * non protegge niente — mentre chi lo ha scritto lo dà per fatto.
   *
   * Marco ci ha perso un pomeriggio: l'SPF era in Plesk dalle 13, e Gmail
   * continuava a rifiutare perché la zona vera stava su `dns4userver.com`.
   */
  txtServerPosta?: string[];
}

const spfOf = (txt: string[]): string | undefined =>
  txt.find((row) => row.trim().toLowerCase().startsWith("v=spf1"));

/**
 * SPF: dice quali server possono spedire per il dominio.
 *
 * `~all` e non `-all`: con `-all` un solo dimenticanza — un servizio che manda
 * newsletter, un modulo di contatto su un altro host — fa sparire la posta
 * senza appello. `~all` la fa passare marcata come sospetta, che è
 * recuperabile. Si stringe dopo, quando si è sicuri dell'elenco.
 */
const checkSpf = (facts: MailDnsFacts): MailAuthCheck => {
  const found = spfOf(facts.txt);
  const suggerito = `v=spf1 a mx${facts.ip ? ` ip4:${facts.ip}` : ""} ~all`;

  if (!found) {
    // Il caso che sembra impossibile e succede sempre: il record c'è nel
    // pannello del server, e il mondo non lo vede. Vale la pena distinguerlo
    // con un messaggio suo, perché la reazione giusta è opposta a quella
    // istintiva — non «scrivilo», ma «spostalo».
    const nelPannello = spfOf(facts.txtServerPosta ?? []);
    if (nelPannello) {
      return {
        id: "spf",
        label: "SPF",
        stato: "assente",
        trovato: nelPannello,
        spiegazione:
          "Il record SPF esiste **sul server di posta** ma non nella zona DNS che il mondo interroga: l'hai scritto (o Plesk l'ha creato) nel pannello del server, che non è autoritativo. Da lì non lo legge nessuno, e Gmail continua a rifiutare come se non ci fosse. Va copiato nella zona vera, quella del registrar.",
        daScrivere: nelPannello.replace(/-all\s*$/i, "~all"),
      };
    }
    return {
      id: "spf",
      label: "SPF",
      stato: "assente",
      spiegazione:
        "Nessun record SPF: nessuno ha dichiarato quali server possono spedire per questo dominio. È la ragione più comune per cui Gmail scarta le email senza nemmeno metterle nello spam.",
      daScrivere: suggerito,
    };
  }
  if (/-all\s*$/i.test(found)) {
    return {
      id: "spf",
      label: "SPF",
      stato: "sospetto",
      trovato: found,
      spiegazione:
        "L'SPF c'è ma finisce con «-all», che è la forma dura: qualunque servizio non elencato vedrà la propria posta sparire senza appello. Meglio «~all» finché non sei certo dell'elenco completo.",
      daScrivere: suggerito,
    };
  }
  return {
    id: "spf",
    label: "SPF",
    stato: "ok",
    trovato: found,
    spiegazione: "C'è, ed è nella forma tollerante: va bene.",
  };
};

/**
 * DKIM: firma ogni email con una chiave, e il destinatario la verifica.
 *
 * Il valore **non lo possiamo suggerire noi**: la chiave la genera il server
 * di posta. Si può solo dire dove trovarla.
 */
const checkDkim = (facts: MailDnsFacts): MailAuthCheck =>
  facts.dkimSelettori.length
    ? {
        id: "dkim",
        label: "DKIM",
        stato: "ok",
        trovato: facts.dkimSelettori.map((s) => `${s}._domainkey`).join(", "),
        spiegazione: "La firma è pubblicata: i destinatari possono verificarla.",
      }
    : {
        id: "dkim",
        label: "DKIM",
        stato: "assente",
        spiegazione:
          "Nessuna firma DKIM pubblicata. La chiave la genera il server di posta — in Plesk si attiva da «Impostazioni posta → protezione DKIM per la posta in uscita», e poi il record va copiato nella zona DNS autoritativa. Senza SPF né DKIM, Gmail non accetta nulla.",
      };

/** DMARC: dice al destinatario che cosa fare quando i controlli falliscono. */
const checkDmarc = (facts: MailDnsFacts): MailAuthCheck =>
  facts.dmarc.some((row) => row.trim().toLowerCase().startsWith("v=dmarc1"))
    ? {
        id: "dmarc",
        label: "DMARC",
        stato: "ok",
        trovato: facts.dmarc.find((r) => /^v=dmarc1/i.test(r.trim())),
        spiegazione: "C'è: il dominio dichiara come trattare la posta non autenticata.",
      }
    : {
        id: "dmarc",
        label: "DMARC",
        stato: "assente",
        spiegazione:
          "Nessun DMARC. Non è la causa dei messaggi persi, ma serve a farsi prendere sul serio dai grandi provider — e con «p=none» non rischia nulla: chiede solo dei rapporti.",
        daScrivere: "v=DMARC1; p=none; rua=mailto:postmaster@immaginia.com",
      };

export const checkMailDns = (facts: MailDnsFacts): MailAuthCheck[] => [
  checkSpf(facts),
  checkDkim(facts),
  checkDmarc(facts),
];

/**
 * Il verdetto in una frase, quello che si legge per primo.
 *
 * La distinzione che conta: **senza né SPF né DKIM la posta non arriva
 * affatto**, mentre con uno dei due presente il problema si riduce allo spam.
 * Sono due situazioni diverse e vanno dette con parole diverse, altrimenti si
 * cerca il guasto nel posto sbagliato — che è esattamente ciò che è successo.
 */
export const mailDnsVerdict = (
  checks: MailAuthCheck[],
): { grave: boolean; testo: string } => {
  const spf = checks.find((c) => c.id === "spf");
  const dkim = checks.find((c) => c.id === "dkim");

  // Se l'SPF esiste ma nel posto sbagliato, il verdetto deve dirlo per primo:
  // «manca» manderebbe a riscrivere un record che è già scritto.
  if (spf?.stato === "assente" && spf.trovato) {
    return {
      grave: true,
      testo:
        "L'SPF è scritto nel pannello del server di posta, ma non nella zona DNS autoritativa: da lì non lo legge nessuno. Non va riscritto — va spostato. Copialo qui sotto nella zona del registrar e le email cominciano ad arrivare.",
    };
  }

  if (spf?.stato === "assente" && dkim?.stato === "assente") {
    return {
      grave: true,
      testo:
        "Mancano sia SPF sia DKIM. Il tuo server accetta le email e le spedisce, ma Gmail e Outlook le scartano prima della consegna — non finiscono nemmeno nello spam. È quasi certamente il motivo per cui la prova non è arrivata.",
    };
  }
  if (spf?.stato === "assente" || dkim?.stato === "assente") {
    return {
      grave: true,
      testo:
        "Uno fra SPF e DKIM manca. Le email partono e in parte arrivano, ma finiscono spesso nello spam e alcuni provider le rifiutano.",
    };
  }
  if (checks.some((c) => c.stato === "sospetto")) {
    return {
      grave: false,
      testo:
        "L'autenticazione c'è, ma un record è impostato in modo rischioso: leggi la nota qui sotto.",
    };
  }
  return {
    grave: false,
    testo:
      "SPF, DKIM e DMARC sono a posto. Se un'email non arriva, la causa è altrove: guarda la risposta del server nella prova di invio.",
  };
};

/** I selettori DKIM che vale la pena tentare: coprono Plesk, cPanel e Google. */
export const DKIM_SELECTORS = [
  "default",
  "plesk",
  "mail",
  "dkim",
  "s1",
  "s2",
  "google",
  "selector1",
  "selector2",
] as const;
