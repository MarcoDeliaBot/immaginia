// ─────────────────────────────────────────────────────────────────────────────
// CHANGELOG — la storia delle versioni, in un posto solo (26/7).
//
// Marco ha chiesto: «dove trovo la changelog?». Non c'era: le release erano
// scritte in ROADMAP.md e in CONTINUA.md, cioè in due documenti di lavoro che
// nessun utente aprirà mai.
//
// Questo è l'elenco pubblico, e sta qui — in un modulo dati — per due motivi:
// · viene reso su `/changelog`, ma è anche leggibile dalla documentazione e
//   dai test senza duplicarlo;
// · è **scritto per chi usa Immaginia**, non per chi la sviluppa: niente nomi
//   di file, niente sigle. Le note tecniche restano in ROADMAP.md.
// ─────────────────────────────────────────────────────────────────────────────

export type ChangeKind = "nuovo" | "migliorato" | "corretto";

export interface ChangeEntry {
  kind: ChangeKind;
  text: string;
}

export interface Release {
  /** Versione della roadmap: la stessa che compare su /roadmap. */
  version: string;
  /** `YYYY-MM-DD`: si formatta al momento, senza dipendere dalla lingua. */
  date: string;
  title: string;
  changes: ChangeEntry[];
}

export const KIND_LABELS: Record<ChangeKind, string> = {
  nuovo: "Nuovo",
  migliorato: "Migliorato",
  corretto: "Corretto",
};

/** Dalla più recente. L'ordine è quello dell'elenco: non si riordina a runtime. */
export const RELEASES: Release[] = [
  {
    version: "2026.07.26-17",
    date: "2026-07-26",
    title: "Generatore di immagini con pagina sua, critica sotto ai lavori, email che partono davvero",
    changes: [
      {
        kind: "nuovo",
        text: "Il generatore di immagini ha una pagina tutta sua: descrivi quello che vuoi, scegli stile e proporzioni, scarichi. Prima esisteva solo dentro l'editor, e per provarlo bisognava creare un progetto.",
      },
      {
        kind: "nuovo",
        text: "Le proporzioni del generatore (quadrato, 16:9, verticale, ritratto, cartolina) arrivano al modello: un'immagine orizzontale nasce orizzontale, non è un quadrato ritagliato dopo.",
      },
      {
        kind: "nuovo",
        text: "«Chiedo una critica» è sotto ogni lavoro pubblicato: si vota su quattro assi e si scrivono un pregio e un suggerimento. I voti senza spiegazione non vengono accettati.",
      },
      {
        kind: "nuovo",
        text: "Gli inviti nel team e i passaggi di stato di un progetto arrivano per email a chi è coinvolto — tranne a chi ha appena fatto la mossa.",
      },
      {
        kind: "nuovo",
        text: "Le sezioni già esistenti della homepage si riscrivono dal pannello di controllo: prima si potevano solo aggiungere sezioni nuove in fondo.",
      },
      {
        kind: "nuovo",
        text: "Collage: riempi tutte le celle vuote con un colpo solo, e scambi due foto trascinandole fra celle.",
      },
      {
        kind: "nuovo",
        text: "Diagrammi: i connettori portano un'etichetta, posizionata sul punto di mezzo della linea anche quando la linea gira.",
      },
      {
        kind: "migliorato",
        text: "La trascrizione dei sottotitoli non passa più da un sito esterno alla prima esecuzione: il modello viene servito da noi.",
      },
      {
        kind: "migliorato",
        text: "I limiti del generatore gratuito sono scritti nella pagina — attesa, quota, punti deboli del modello — invece di essere scoperti al terzo tentativo.",
      },
    ],
  },
  {
    version: "2026.07.26-16",
    date: "2026-07-26",
    title: "Attività, collage, trascrizione e diagrammi che si sistemano da soli",
    changes: [
      {
        kind: "nuovo",
        text: "«La tua attività» ha una pagina sua, raggiungibile dal menu del profilo: la cronologia raggruppata per giorno, invece di venti righe in fondo alla schermata iniziale.",
      },
      {
        kind: "nuovo",
        text: "Collage fotografico: otto disposizioni, formato e spazio fra le foto a scelta. Ogni cella è una cornice vera, quindi ci trascini dentro una foto come in qualunque altra cornice.",
      },
      {
        kind: "nuovo",
        text: "Trascrizione automatica dei sottotitoli: l'audio viene riconosciuto sul tuo computer e non esce mai dal browser. La prima volta scarica il modello, poi resta pronto.",
      },
      {
        kind: "nuovo",
        text: "Diagrammi: «Sistema il diagramma» dispone le caselle a livelli seguendo le frecce, e le linee che attraversano una casella la scavalcano.",
      },
      {
        kind: "nuovo",
        text: "Le sezioni pubblicate dal pannello di controllo compaiono davvero sulla homepage: prima si potevano salvare e non le leggeva nessuno.",
      },
      {
        kind: "migliorato",
        text: "Esc deseleziona, nell'editor: la scorciatoia che chiunque arrivi da un altro programma prova per prima.",
      },
      {
        kind: "migliorato",
        text: "Anche gli Effetti immagine hanno il loro suggerimento la prima volta, come le altre magie.",
      },
      {
        kind: "migliorato",
        text: "Questa pagina: prima la storia delle versioni non esisteva da nessuna parte visibile.",
      },
    ],
  },
  {
    version: "2026.07.25-15",
    date: "2026-07-25",
    title: "Bacheca, sottotitoli, app, reputazione, diagrammi",
    changes: [
      {
        kind: "nuovo",
        text: "Bacheca dei progetti: bozza, lavorazione, revisione e approvato, con ruoli veri. Chi approva non è chi esegue, e da una bozza non si salta all'approvazione saltando la revisione.",
      },
      {
        kind: "nuovo",
        text: "Team di progetto: si invita per email chi ha già un account, si assegna un ruolo e lo si toglie. La proprietà non si regala dal menu dei ruoli.",
      },
      {
        kind: "nuovo",
        text: "Sottotitoli video temporizzati, con import ed export SRT e VTT, e la possibilità di imprimerli nel filmato per i social.",
      },
      {
        kind: "nuovo",
        text: "Diagrammi di flusso con connettori che restano attaccati: sposti una casella e la linea la segue, la elimini e la freccia orfana sparisce.",
      },
      {
        kind: "nuovo",
        text: "Reputazione e opportunità: si costruisce su fatti che qualcun altro ha confermato — mai sui like — e ogni punto è accompagnato dalla riga che spiega da dove viene.",
      },
      {
        kind: "nuovo",
        text: "Critica strutturata: cinque aspetti da valutare e l'obbligo di scrivere che cosa funziona e che cosa cambieresti.",
      },
      {
        kind: "migliorato",
        text: "App mobile: preparata tutta la parte che non dipende dagli account degli store. Un link a immaginia.com aprirà la schermata giusta dentro l'app; qualunque indirizzo estraneo si apre nel browser, dove l'indirizzo si vede.",
      },
    ],
  },
  {
    version: "2026.07.25-14",
    date: "2026-07-25",
    title: "Il sito si racconta meglio, e le pagine si cambiano dal pannello",
    changes: [
      {
        kind: "migliorato",
        text: "Ogni pagina ha ora un titolo proprio e leggibile, una descrizione che non viene tagliata a metà e un'anteprima quando la condividi.",
      },
      {
        kind: "nuovo",
        text: "Le pagine del sito si modificano dal pannello di controllo: testi, immagini, ordine delle sezioni e tema, senza aspettare un aggiornamento.",
      },
      {
        kind: "corretto",
        text: "Le pagine tradotte dichiarano finalmente la propria lingua: prima ogni pagina si presentava come inglese, e chi usa uno screen reader si sentiva leggere l'italiano con la pronuncia sbagliata.",
      },
    ],
  },
  {
    version: "2026.07.24-13",
    date: "2026-07-24",
    title: "Notifica ticket nel pannello",
    changes: [
      {
        kind: "nuovo",
        text: "Il collegamento ai ticket mostra quanti aspettano una risposta, si aggiorna da solo e resta silenzioso quando non c'è nulla da leggere.",
      },
    ],
  },
  {
    version: "2026.07.24-12",
    date: "2026-07-24",
    title: "Sfide, attestati, antifrode e feed MUSA V2",
    changes: [
      {
        kind: "nuovo",
        text: "Sfide della settimana: tre obiettivi uguali per tutti, scelti in modo trasparente e ricalcolabili da chiunque.",
      },
      {
        kind: "nuovo",
        text: "Attestati verificabili: un link pubblico che chiunque può controllare senza account, senza mai mostrare la tua email.",
      },
      {
        kind: "nuovo",
        text: "Nuovo feed in prova accanto ai precedenti: legge la cura con cui un progetto è composto e tiene conto degli autori che segui.",
      },
      {
        kind: "migliorato",
        text: "Verifiche più severe prima di ogni pubblicazione, accessibilità compresa: hanno già fatto emergere tre problemi veri, corretti.",
      },
    ],
  },
];

/** L'ultima versione pubblicata: serve a /roadmap e ai controlli di coerenza. */
export const latestRelease = (): Release => RELEASES[0];

/** Quante voci in totale: un numero onesto da mostrare in cima alla pagina. */
export const countChanges = (): number =>
  RELEASES.reduce((sum, release) => sum + release.changes.length, 0);
