// ─────────────────────────────────────────────────────────────────────────────
// HERO: I CAMPI SEO DELL'ESPORTAZIONE (2/8, voce 16).
//
// ── IL CONFINE, che nella richiesta viene prima della funzione ──
//   «Il nome del file e il testo alternativo si **propongono**, non si
//    impongono: una sequenza innaturale di parole chiave fa danno, non SEO.»
//
// Quindi qui dentro non c'è nessuna funzione che *decide*. Ci sono:
// · una **proposta**, che il campo mostra già scritta e che si può cancellare;
// · un **controllo**, che osserva quello che la persona ha scritto e lo dice.
//
// E il controllo guarda anche il caso che la richiesta nomina esplicitamente:
// la sequenza innaturale di parole chiave. Proporre un nome file e poi tacere
// mentre qualcuno lo trasforma in «scarpe-scarpe-online-scarpe-economiche»
// sarebbe stato più comodo e meno utile.
//
// ── PERCHÉ IL TESTO ALTERNATIVO NON SI GENERA DAL NULLA ──
// Un alt inventato descrive un'immagine che non abbiamo guardato. La proposta
// si costruisce con i **testi che stanno davvero nel disegno**, che sono l'unica
// cosa di cui possiamo dire qualcosa di vero. Se non ce ne sono, la proposta è
// vuota — e un campo vuoto è più onesto di una frase generica che finisce
// identica su trenta immagini diverse.
//
// Modulo puro. Nessun DOM, nessun fabric.
// ─────────────────────────────────────────────────────────────────────────────

import type { MisuraHero } from "@/features/hero/formati-hero";

/** Oltre, un nome file viene troncato dai sistemi e perde la coda utile. */
export const NOME_MAX = 80;
/** Le linee guida di accessibilità: oltre, gli screen reader tagliano. */
export const ALT_MAX = 125;
/** Sotto, «foto» non descrive niente. */
export const ALT_MIN = 10;

/**
 * Da una frase a un nome file: minuscole, senza accenti, parole unite da `-`.
 *
 * Le misure **non** si aggiungono da qui. `hero-1600x500` sembra utile e non lo
 * è: il nome del file lo legge una persona nei risultati di ricerca, e due
 * numeri in coda non le dicono niente. Chi le vuole se le scrive.
 */
export const inSlug = (testo: string): string =>
  testo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, NOME_MAX)
    // Il taglio a 80 può lasciare un trattino appeso in fondo.
    .replace(/-+$/g, "");

/**
 * La proposta per il nome del file. Torna stringa vuota quando non c'è niente
 * da cui costruirla: meglio un campo vuoto che `immagine-senza-titolo`, che
 * finirebbe uguale su ogni esportazione e non aiuterebbe nessuno.
 */
export const proponiNomeFile = (titolo: string): string => inSlug(titolo ?? "");

/**
 * La proposta per il testo alternativo: il titolo, e se c'è anche la riga
 * successiva del disegno. Nient'altro.
 *
 * Non si aggiungono «immagine di», «foto raffigurante» e simili: gli screen
 * reader annunciano già che si tratta di un'immagine, quindi ripeterlo fa
 * ascoltare due volte la stessa parola a chi non può saltarla.
 */
export const proponiTestoAlternativo = (testi: string[]): string => {
  const puliti = testi
    .map((t) => t.replace(/\s+/g, " ").trim())
    .filter((t) => t.length > 1);
  if (!puliti.length) return "";
  const proposta = puliti.slice(0, 2).join(" — ");
  return proposta.length > ALT_MAX ? proposta.slice(0, ALT_MAX).trim() : proposta;
};

export type MotivoSeo =
  | "nome-vuoto"
  | "nome-lungo"
  | "nome-ripetitivo"
  | "alt-vuoto"
  | "alt-corto"
  | "alt-lungo"
  | "alt-ripetitivo";

export interface OsservazioneSeo {
  motivo: MotivoSeo;
  valore?: number;
  /** La parola che si ripete, quando il motivo è la ripetizione. */
  parola?: string;
}

/**
 * La parola che si ripete troppo, se c'è.
 *
 * Tre volte è la soglia: due ripetizioni capitano in una frase normale
 * («scarpe da corsa per corsa su strada» è brutto, non sospetto); tre volte
 * la stessa parola in un nome file o in un alt non succede scrivendo, succede
 * **impilando parole chiave**. Le parole di una o due lettere non contano:
 * «di», «e», «la» si ripetono per costruzione in italiano.
 */
const parolaRipetuta = (testo: string): { parola: string; volte: number } | null => {
  const parole = inSlug(testo).split("-").filter((p) => p.length > 2);
  const conteggio = new Map<string, number>();
  for (const parola of parole) {
    conteggio.set(parola, (conteggio.get(parola) ?? 0) + 1);
  }
  let peggiore: { parola: string; volte: number } | null = null;
  for (const [parola, volte] of conteggio) {
    if (volte >= 3 && (!peggiore || volte > peggiore.volte)) {
      peggiore = { parola, volte };
    }
  }
  return peggiore;
};

/**
 * Osserva quello che la persona ha scritto. **Non lo cambia.**
 *
 * Il campo vuoto è un'osservazione, non un errore: si può esportare lo stesso.
 * Un'esportazione bloccata perché manca un testo alternativo sarebbe un editor
 * che dà lezioni invece di aiutare.
 */
export const osservazioniSeo = (
  nome: string,
  alt: string,
): OsservazioneSeo[] => {
  const osservazioni: OsservazioneSeo[] = [];
  const nomePulito = nome.trim();
  const altPulito = alt.trim();

  if (!nomePulito) osservazioni.push({ motivo: "nome-vuoto" });
  else {
    if (nomePulito.length > NOME_MAX) {
      osservazioni.push({ motivo: "nome-lungo", valore: nomePulito.length });
    }
    const ripetuta = parolaRipetuta(nomePulito);
    if (ripetuta) {
      osservazioni.push({
        motivo: "nome-ripetitivo",
        parola: ripetuta.parola,
        valore: ripetuta.volte,
      });
    }
  }

  if (!altPulito) osservazioni.push({ motivo: "alt-vuoto" });
  else {
    if (altPulito.length < ALT_MIN) {
      osservazioni.push({ motivo: "alt-corto", valore: altPulito.length });
    }
    if (altPulito.length > ALT_MAX) {
      osservazioni.push({ motivo: "alt-lungo", valore: altPulito.length });
    }
    const ripetuta = parolaRipetuta(altPulito);
    if (ripetuta) {
      osservazioni.push({
        motivo: "alt-ripetitivo",
        parola: ripetuta.parola,
        valore: ripetuta.volte,
      });
    }
  }
  return osservazioni;
};

/**
 * Il foglietto che accompagna le immagini nello ZIP.
 *
 * Serve a una cosa sola e concreta: chi apre lo zip due settimane dopo per
 * caricare l'immagine sul sito **non si ricorda** il testo alternativo che
 * aveva scritto qui. Metterlo dentro lo zip è l'unico modo perché arrivi fin
 * là insieme al file a cui appartiene.
 */
export const foglioSeo = ({
  nome,
  alt,
  misura,
  formati,
}: {
  nome: string;
  alt: string;
  misura: MisuraHero;
  formati: string[];
}): string =>
  [
    "# Campi da copiare quando carichi l'immagine",
    "",
    `Nome del file: ${nome || "(vuoto)"}`,
    `Testo alternativo (alt): ${alt || "(vuoto)"}`,
    `Misura: ${misura.w} × ${misura.h} px`,
    `Formati nello zip: ${formati.join(", ")}`,
    "",
    "Il testo alternativo va nell'attributo alt dell'immagine: e' quello che",
    "leggono gli screen reader e quello che compare se l'immagine non carica.",
    "",
    "Generato da Immaginia.",
  ].join("\n");
