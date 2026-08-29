// ─────────────────────────────────────────────────────────────────────────────
// IL TEMA UNICO DEL SITO — IL NUCLEO (voce 132, chiesta da Marco il 13/8)
//
// ── IL DIFETTO DI PARTENZA ──
// Prima di questo file il sito non aveva un tema: aveva un'ISOLA. La console
// Admin si ricordava una sua scelta chiaro/scuro in `imm.admin.tema`; `/roadmap`
// era scura a prescindere, con i colori scritti a mano nella pagina; tutto il
// resto era chiaro a prescindere. Il blocco `.dark` in `globals.css` esisteva
// dal primo giorno e non veniva applicato da nessuno: nessuna riga di codice
// metteva mai la classe `dark` sulla radice del documento.
//
// ── LE TRE DECISIONI DI QUESTO FILE ──
//
//  1. SCELTA e TEMA sono due tipi diversi. «Sistema» è una scelta, non un
//     colore: nessuna pagina è mai «di colore sistema». Tenerli insieme è il
//     modo esatto in cui nasce il difetto «ho scelto Sistema e la pagina è
//     rimasta chiara al buio» — qualcuno scrive `data-tema="sistema"` e il CSS
//     non trova nessuna regola corrispondente. Qui la radice porta due
//     attributi distinti: `data-tema` (il colore, sempre giorno o notte) e
//     `data-scelta-tema` (che cosa ha chiesto la persona).
//
//  2. QUATTRO SEGNALI, non uno. `data-tema` per il CSS nostro; la classe `dark`
//     perché `tailwind.config.ts` ha `darkMode: ["class"]` e senza di lei ogni
//     `dark:` già scritto nel progetto resterebbe muto; `data-scelta-tema`
//     perché l'interfaccia deve poter dire quale voce è attiva; e
//     `color-scheme`, che è ciò che colora le barre di scorrimento e i controlli
//     nativi del browser — senza, in tema notte restano lastre bianche.
//
//  3. LO SCRIPT E LA FUNZIONE SONO DUE, E DEVONO RESTARE D'ACCORDO. Lo script
//     è compresso perché viaggia dentro l'HTML di OGNI pagina; la funzione è
//     leggibile e la usa React. È la condizione classica in cui due copie
//     divergono in silenzio, quindi `tema-primo-disegno.test.ts` esercita tutte
//     e sei le combinazioni e pretende che lascino il documento identico.
// ─────────────────────────────────────────────────────────────────────────────

/** Le tre scelte che una persona può fare. Non ce ne sono altre. */
export const SCELTE_TEMA = ["giorno", "notte", "sistema"] as const;

export type SceltaTema = (typeof SCELTE_TEMA)[number];

/** Il colore effettivo della pagina. «Sistema» non compare, ed è il punto. */
export type TemaRisolto = "giorno" | "notte";

/**
 * Che cosa vale per chi non ha mai scelto.
 *
 * ⚠️ «Sistema» e non «giorno»: chi tiene il computer in modalità notte si
 * aspetta un sito scuro senza doverlo chiedere, ed è anche la scelta che
 * rispetta un'impostazione di accessibilità già espressa altrove.
 */
export const SCELTA_PREDEFINITA: SceltaTema = "sistema";

/**
 * Dove la scelta viene ricordata — nel browser, sia in `localStorage` sia nel
 * cookie omonimo.
 *
 * ⚠️ Cambiare questa stringa significa dimenticare la scelta di ogni persona
 * che l'aveva già fatta. `tema-nucleo.test.ts` la ripete a mano apposta: così
 * la modifica è una decisione, non una distrazione.
 */
export const CHIAVE_TEMA = "immaginia.tema";

/** La domanda che si fa al sistema operativo. */
export const QUERY_SCURO = "(prefers-color-scheme: dark)";

/**
 * La scelta che viene dopo, nell'ordine in cui le mostra l'interruttore
 * della console: un solo pulsante che cicla chiaro → scuro → automatico →
 * chiaro (Marco, 29/8: «il pulsante è solo uno, non tre pulsanti»).
 * Pura e qui nel nucleo perché il giro è una regola del tema, non un dettaglio
 * del foglio di stile — e si prova senza browser.
 */
export const sceltaSuccessiva = (scelta: SceltaTema): SceltaTema => {
  const indice = SCELTE_TEMA.indexOf(scelta);
  return SCELTE_TEMA[(indice + 1) % SCELTE_TEMA.length];
};

export const eScelta = (valore: unknown): valore is SceltaTema =>
  typeof valore === "string" && (SCELTE_TEMA as readonly string[]).includes(valore);

/**
 * Quello che arriva da fuori, ridotto a una scelta valida.
 *
 * ⚠️ «Fuori» è tutt'altro che teorico: `localStorage` si modifica a mano, il
 * cookie arriva dalla rete, e il valore dell'account può essere stato scritto
 * da una versione futura dell'applicazione. Nessuno di questi casi deve poter
 * lasciare la pagina senza tema.
 */
export const sceltaSicura = (valore: unknown): SceltaTema =>
  eScelta(valore) ? valore : SCELTA_PREDEFINITA;

export const risolviTema = (scelta: SceltaTema, sistemaScuro: boolean): TemaRisolto =>
  scelta === "sistema" ? (sistemaScuro ? "notte" : "giorno") : scelta;

/**
 * Scrive i quattro segnali sulla radice del documento e torna il tema applicato.
 *
 * ⚠️ `classList.toggle` e non `className = ...`: la radice porta già classi che
 * non sono nostre (i caratteri, qualche estensione), e sostituirle in blocco le
 * cancellerebbe senza un errore da nessuna parte.
 */
export const applicaTemaAllaRadice = (
  radice: HTMLElement,
  scelta: SceltaTema,
  sistemaScuro: boolean,
): TemaRisolto => {
  const tema = risolviTema(scelta, sistemaScuro);
  const notte = tema === "notte";
  radice.setAttribute("data-tema", tema);
  radice.setAttribute("data-scelta-tema", scelta);
  radice.classList.toggle("dark", notte);
  radice.style.colorScheme = notte ? "dark" : "light";
  return tema;
};

/** Gli attributi che il SERVER può già mettere su `<html>`, leggendo il cookie. */
export type AttributiTema = {
  "data-scelta-tema": SceltaTema;
  "data-tema"?: TemaRisolto;
  className?: "dark";
  style?: { colorScheme: "dark" | "light" };
};

/**
 * Quello che il server sa dire senza JavaScript.
 *
 * ⚠️ CON «SISTEMA» IL SERVER NON INVENTA NIENTE. Dal cookie non c'è modo di
 * sapere se il sistema operativo di chi legge è al buio: scrivere «giorno» per
 * difetto sarebbe una bugia su metà delle visite, e sarebbe esattamente il
 * lampo che questa voce toglie. Con una scelta esplicita, invece, la pagina
 * esce dal server già del colore giusto — e resta giusta anche a JavaScript
 * disattivato, il che rende lo script d'avvio una conferma invece di una
 * correzione.
 */
export const attributiPerIlServer = (sceltaGrezza: unknown): AttributiTema => {
  const scelta = sceltaSicura(sceltaGrezza);
  if (scelta === "sistema") return { "data-scelta-tema": "sistema" };
  const notte = scelta === "notte";
  return {
    "data-scelta-tema": scelta,
    "data-tema": scelta,
    ...(notte ? { className: "dark" as const } : {}),
    style: { colorScheme: notte ? "dark" : "light" },
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// LO SCRIPT CHE GIRA PRIMA DEL PRIMO DISEGNO
//
// Sta in cima al `<body>` del layout radice, in linea, senza aspettare nessuna
// rete. `next/script` con `beforeInteractive` non serve e non basterebbe: è
// pensato per i tag esterni, mentre qui servono poche righe eseguite subito.
//
// È scritto a mano e compatto perché viaggia in ogni risposta HTML del sito.
// Le costanti vengono da qui sopra via `JSON.stringify`, così non esiste una
// seconda copia della chiave o della query da tenere allineata.
//
// ⚠️ IL `try` NON È DECORATIVO. In una finestra anonima con i cookie di terze
// parti bloccati, il solo fatto di NOMINARE `localStorage` può lanciare invece
// di tornare `null`. E `decodeURIComponent` lancia su un cookie mal formato.
// Senza rete di sicurezza il ripiego non sarebbe «tema predefinito», sarebbe
// «pagina senza tema».
// ─────────────────────────────────────────────────────────────────────────────
const VALIDA = `v!=="giorno"&&v!=="notte"&&v!=="sistema"`;

export const SCRIPT_TEMA = `(function(){try{var D=document.documentElement,v=null;try{v=localStorage.getItem(${JSON.stringify(
  CHIAVE_TEMA,
)})}catch(e){}if(${VALIDA}){try{var m=document.cookie.match(${JSON.stringify(
  `(?:^|; )${CHIAVE_TEMA.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`,
)});v=m?decodeURIComponent(m[1]):null}catch(e){v=null}}if(${VALIDA})v=${JSON.stringify(
  SCELTA_PREDEFINITA,
)};var s=v==="notte";if(v==="sistema"){try{s=!!(window.matchMedia&&window.matchMedia(${JSON.stringify(
  QUERY_SCURO,
)}).matches)}catch(e){s=false}}D.dataset.tema=s?"notte":"giorno";D.dataset.sceltaTema=v;D.classList.toggle("dark",s);D.style.colorScheme=s?"dark":"light"}catch(e){}})()`;
