// ─────────────────────────────────────────────────────────────────────────────
// ACCENDERE IL TEMA NOTTE IN UNA PROVA, E DIMOSTRARE CHE E' ARRIVATO (23/8)
//
// ── DA DOVE NASCE QUESTO FILE ──
// Il 22/8 si e' scoperto che `test-contrasto-marketing.mjs` e
// `test-accessibility.mjs` misuravano **3.528 elementi di giorno e zero di
// notte**: nessuna riga accendeva il tema scuro, e la cosa non era dichiarata
// da nessuna parte. I punti ciechi noti — gradienti, immagini, opacita',
// pseudo-elementi — stavano scritti in testa a quei file; questo taceva.
// Le due sonde sono state riparate la notte stessa, ognuna con la sua copia
// del meccanismo.
//
// Il 23/8 il censimento ha trovato che le sonde cieche di notte erano **nove**,
// non due. A quel punto una decima copia dello stesso codice sarebbe stata il
// modo sicuro di farlo divergere: qui c'e' una definizione sola di «il tema e'
// arrivato», e chi scrive una sonda nuova la prende da qui invece di
// reinventarla a meta'.
//
// ── IL MECCANISMO HA DUE BRACCIA, E SERVONO TUTTE E DUE ──
//
//  1. SUL DOCUMENTO — `data-tema`, `data-scelta-tema`, la classe `dark`,
//     `color-scheme`. Sono i quattro segnali che scrive
//     `applicaTemaAllaRadice` in `src/lib/tema/nucleo.ts`, e dicono che lo
//     script d'avvio ha fatto il suo lavoro.
//
//  2. SUL CSS — il token `--background` risolto dev'essere **diverso** da
//     quello letto di giorno sulla stessa pagina. E' la direzione negativa, ed
//     e' la meta' che nessuno scrive spontaneamente: se il blocco `.dark` di
//     `globals.css` smettesse di essere applicato, i quattro segnali del primo
//     braccio resterebbero tutti verdi e i colori misurati sarebbero quelli
//     del giorno. Una sonda con il solo primo braccio stamperebbe «di notte e'
//     tutto verde», che e' la peggiore delle bugie perche' somiglia a una
//     buona notizia.
//
// ── IL TEMA SI SCRIVE DOVE LO SCRIVE IL PRODOTTO. NON SI SIMULA ──
// ⚠️ Questo non e' pignoleria, e il 23/8 e' costato tre sonde. Tre prove
// credevano di misurare due temi scrivendo un attributo a mano:
//
//   · `smoke-admin-aree.mjs` scriveva `data-adm-tema`, che la voce 132 (13/8)
//     ha sostituito col `data-tema` globale. Misurato: quell'attributo oggi
//     **non cambia un solo pixel** — `--adm-bg` resta `oklch(0.975 …)` in
//     tutti e tre gli stati. La sonda misurava la console di giorno due volte
//     e stampava «tema scuro: OK» e «tema chiaro: OK».
//   · `smoke-admin-ui.mjs` e `smoke-migrate-contrasto.mjs` scrivono
//     `data-tema`, che e' l'attributo giusto ma **da solo**: fa girare i token
//     `--adm-*` della console e lascia `--background` sul valore del giorno e
//     la classe `dark` assente, quindi ogni `dark:` di Tailwind resta muto.
//     Una notte a meta', che si dichiara intera.
//
// La via giusta e' quella di una persona vera: `localStorage` (che lo script in
// cima al `<body>` legge per primo) **piu'** il cookie `immaginia.tema`, che e'
// l'unica copia che vede il SERVER — cosi' l'HTML esce gia' del colore giusto e
// non esiste un fotogramma chiaro da cui sbagliare la misura. I due posti sono
// quelli che legge `src/lib/tema/nucleo.ts`, e non ce ne sono altri.
//
// ⚠️ E il tema si scrive PRIMA della navigazione, mai dopo. Scriverlo a pagina
// aperta non fa niente: lo script d'avvio ha gia' girato.
//
// ── LA CHIAVE DEL GIORNO NON PRENDE SUFFISSO, ED E' UNA SCELTA ──
// Le sonde con un cricchetto (`DEBITO_NOTO`) firmano ogni voce con
// `pagina · elemento · colori`. Aggiungere « [giorno]» a quella firma
// staccherebbe di colpo tutte le registrazioni gia' in elenco, che tornerebbero
// a segnalarsi come novita'. Il giorno resta la chiave nuda; la notte prende un
// suffisso suo, perche' lo stesso elemento nei due temi ha due colori diversi
// ed e' quindi due difetti diversi.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * I due temi del sito. `schema` e' il sistema operativo finto da dare al
 * contesto: una scelta esplicita comanda comunque (`risolviTema` in
 * `lib/tema/nucleo.ts`), ma se un giorno il cookie non arrivasse la pagina
 * finirebbe lo stesso nel tema atteso invece di scivolare nell'altro in
 * silenzio.
 */
export const TEMI = [
  { nome: "giorno", suffisso: "", schema: "light" },
  { nome: "notte", suffisso: " [notte]", schema: "dark" },
];

/** Il suffisso della firma: vuoto di giorno, ` [notte]` di notte. */
export const suffissoTema = (tema) => (tema === "notte" ? " [notte]" : "");

/** Come si nomina un tema nelle etichette stampate: di giorno non si nomina. */
export const etichettaTema = (tema) => (tema === "notte" ? " · notte" : "");

/** Il sistema operativo finto che va d'accordo con la scelta. */
export const schemaDi = (tema) => (tema === "notte" ? "dark" : "light");

/**
 * I segnali del tema come li vede il documento, piu' il token `--background`
 * risolto dal CSS. Si passa a `page.evaluate(STATO_TEMA)`.
 *
 * I primi quattro dicono che lo script d'avvio ha fatto il suo lavoro;
 * l'ultimo dice che la tavolozza e' arrivata davvero ai colori — e sono due
 * cose che si rompono separatamente.
 */
export const STATO_TEMA = () => ({
  tema: document.documentElement.dataset.tema,
  scelta: document.documentElement.dataset.sceltaTema,
  dark: document.documentElement.classList.contains("dark"),
  schema: document.documentElement.style.colorScheme,
  fondoToken: getComputedStyle(document.documentElement)
    .getPropertyValue("--background")
    .trim(),
});

/**
 * Scrive la scelta del tema dove la scriverebbe una persona, sul CONTESTO —
 * quindi vale per ogni pagina che nascera' da li' in poi.
 *
 * ⚠️ Si chiama PRIMA della prima `goto`. `addInitScript` gira su ogni documento
 * nuovo, ma su una pagina gia' aperta non torna indietro nel tempo.
 *
 * `contesto` puo' essere un BrowserContext o una Page: con una Page si prende
 * il suo contesto, cosi' funziona anche con `browser.newPage()`, che ne crea
 * uno tutto suo.
 */
export const preparaTema = async (contesto, tema, baseUrl, { lingua = "it" } = {}) => {
  const ctx = typeof contesto.context === "function" ? contesto.context() : contesto;
  await ctx.addInitScript(
    ([lang, scelta]) => {
      try {
        localStorage.setItem("immaginia.lang", lang);
        localStorage.setItem("immaginia.tema", scelta);
      } catch {}
    },
    [lingua, tema],
  );
  await ctx.addCookies([{ name: "immaginia.tema", value: tema, url: baseUrl }]);
};

/**
 * Il cookie da solo, per cambiare tema a meta' scenario senza rifare il
 * contesto: si chiama, poi si RICARICA la pagina.
 *
 * ⚠️ `addInitScript` non si puo' togliere una volta messo, quindi qui si scrive
 * anche `localStorage` alla ricarica successiva passando dal cookie: lo script
 * d'avvio legge prima `localStorage`, e se ci fosse rimasta la scelta vecchia
 * vincerebbe lei. Per questo si cancella la voce e si lascia parlare il cookie.
 */
export const cambiaTema = async (pagina, tema, baseUrl) => {
  const ctx = pagina.context();
  await ctx.clearCookies({ name: "immaginia.tema" });
  await ctx.addCookies([{ name: "immaginia.tema", value: tema, url: baseUrl }]);
  await pagina.evaluate((t) => {
    try {
      localStorage.setItem("immaginia.tema", t);
    } catch {}
  }, tema);
};

/**
 * La controprova, e torna l'elenco di CIO' CHE NON TORNA — vuoto se il tema e'
 * arrivato. Chi chiama decide se fallire o registrare: qui non si stampa nulla.
 *
 * `fondiDiGiorno` e' una Map che il chiamante tiene fra un tema e l'altro. Di
 * giorno ci si scrive il token letto; di notte lo si rilegge e si pretende che
 * sia CAMBIATO. Per questo il giorno va misurato per primo — non e' un ordine
 * estetico: senza la misura del giorno la notte non ha niente con cui
 * confrontarsi, e questa funzione lo dice invece di lasciar correre.
 *
 * ⚠️ NON si pretende che la pagina sia scura, ed e' voluto: il 22/8 si e'
 * misurato che `immaginia-landing.css` tiene la carta chiara anche in tema
 * notte. Pretendere un fondo scuro farebbe fallire proprio le pagine piu'
 * rotte, nascondendone la misura. Qui si verifica che il SEGNALE sia arrivato;
 * che cosa il prodotto ne faccia lo dicono i numeri, che e' il loro mestiere.
 */
export const controllaTema = async (pagina, tema, fondiDiGiorno, chiave) => {
  const stato = await pagina.evaluate(STATO_TEMA);
  const schema = schemaDi(tema);
  const sbagliati = [];
  if (stato.tema !== tema) sbagliati.push(`data-tema=${stato.tema} invece di ${tema}`);
  if (stato.scelta !== tema) sbagliati.push(`data-scelta-tema=${stato.scelta} invece di ${tema}`);
  if (stato.dark !== (tema === "notte")) {
    sbagliati.push(`classe dark=${stato.dark} (di ${tema} deve essere ${tema === "notte"})`);
  }
  if (stato.schema !== schema) sbagliati.push(`color-scheme=${stato.schema} invece di ${schema}`);
  if (!stato.fondoToken) sbagliati.push("il token --background non e' risolto: il CSS del tema non c'e'");

  if (tema === "giorno") {
    fondiDiGiorno.set(chiave, stato.fondoToken);
  } else {
    const diGiorno = fondiDiGiorno.get(chiave);
    if (diGiorno === undefined) {
      sbagliati.push("manca la misura del giorno con cui confrontare (la pagina di giorno e' fallita?)");
    } else if (diGiorno === stato.fondoToken) {
      sbagliati.push(
        `--background identico al giorno (${stato.fondoToken}): la classe c'e' ma la tavolozza notturna non e' arrivata al CSS`,
      );
    }
  }
  return { stato, sbagliati };
};
