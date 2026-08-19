// ─────────────────────────────────────────────────────────────────────────────
// LA SEZIONE CREATORS NON PROMETTE COMPENSI (3/8, voce 0c).
//
// ── PERCHE' ESISTE, E PERCHE' NON E' UNA PROVA DI FACCIATA ──
// Questa sezione e' arrivata su `/roadmap` il 2/8 sera da tre commit che non
// hanno toccato nessuna coda, nessun documento e nessuna prova — pur avendo
// messo nel componente un `data-testid` pronto per averne una. Ha pubblicato su
// www.immaginia.com «brief pagati» e «Durante la beta si pagano compensi
// reali», con dietro un documento che stimava 14.000-18.000 euro, e ha lasciato
// `main` rosso dodici ore per una violazione di contrasto.
//
// Marco, il 3/8: «Prima la strada gratuita, comunita' e reputazione; quando ci
// saranno ricavi, riprenderemo questo discorso.» La sezione resta online,
// riscritta senza cifre.
//
// ── LA DIREZIONE CHE CONTA E' QUELLA NEGATIVA ──
// Che la sezione si veda e' il controllo facile. Quello che protegge davvero
// e' il contrario: **che non torni a promettere denaro**. Una promessa di
// compenso su una pagina pubblica non e' un difetto di stile — un creator che
// la legge e scrive ha in mano un impegno, e riaprirla per sbaglio costerebbe
// una trattativa, non un commit. Quindi qui si pretende l'ASSENZA di certe
// frasi, e la presenza dell'unica che dichiara lo stato vero.
//
// ── E IL CONTRASTO, CHE E' DOVE SI E' ROTTO ──
// Il difetto che ha tenuto il ramo rosso era `text-slate-500` (#64748b) sul
// fondo #0f1115: 3,97:1 contro i 4,5 richiesti. L'audit di accessibilita' lo
// prende gia' (`test-accessibility.mjs` guarda `/roadmap`), ma quello e' un
// controllo generico su tutta la pagina: qui si guarda il nodo NOMINATO, cosi'
// che chi tocca questo componente veda il motivo accanto al codice.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
await page.goto(`${BASE_URL}/roadmap`, { waitUntil: "domcontentloaded", timeout: 60_000 });

const sezione = page.locator('[data-testid="roadmap-creators-program"]');
check(await sezione.count() === 1, "la sezione Creators e' sulla pagina, una volta sola");

const testo = (await sezione.textContent()) ?? "";

// ── 1. NESSUNA PROMESSA DI COMPENSO ────────────────────────────────────────
// Le prime due sono le frasi esatte che erano live. Le altre due sono le forme
// in cui la promessa potrebbe rientrare senza ricopiare le stesse parole.
for (const [frase, perche] of [
  ["brief pagati", "era la promessa in cima alla sezione, nel titolo"],
  ["compensi reali", "«Durante la beta si pagano compensi reali» era un'offerta, non un'ipotesi"],
  ["pagamenti di prova", "prometteva un pagamento come passo di programma"],
  ["compenso garantito", "e' la forma piu' impegnativa di tutte"],
]) {
  check(!testo.toLowerCase().includes(frase), `non promette «${frase}» — ${perche}`);
}

// Nessuna cifra in euro: il documento interno ne ha (250/mese, 30-100 a
// template, 14-18k di totale) e nessuna di quelle e' stata approvata.
check(
  !/\d\s*(€|euro)/i.test(testo),
  "nessuna cifra in euro: niente e' stato deciso, quindi niente e' scritto",
);

// ── 2. DICHIARA LO STATO VERO ──────────────────────────────────────────────
check(
  testo.includes("non un programma aperto"),
  "porta il contrassegno «una direzione, non un programma aperto»",
);
// 19/8, Marco: al pubblico si racconta la FILOSOFIA, non il denaro — il
// denaro e' privato e vive nella roadmap interna. Quindi il controllo non
// chiede piu' la frase «nessun compenso oggi»: chiede che NESSUNA parola
// di denaro compaia. E' piu' forte di prima, non piu' debole.
check(
  !/compenso|compensi|retribuit|ricavi|incassa|percentuale|pagament|denaro|guadagn/i.test(testo),
  "nemmeno una parola di denaro nella sezione pubblica (compenso, ricavi, percentuale…)",
);

// ── 3. IL CONTRASTO DEL NODO CHE HA ROTTO IL RAMO ──────────────────────────
// Si misura il colore calcolato, non la classe: un giorno le classi possono
// cambiare nome, il rapporto di contrasto no. La soglia e' 4,5 per un testo
// sotto i 18px.
const contrasto = await sezione.locator("p").last().evaluate((el) => {
  const luminanza = (colore) => {
    const [r, g, b] = colore.match(/\d+/g).slice(0, 3).map(Number);
    const c = [r, g, b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  // Lo sfondo del paragrafo e' trasparente: quello vero e' della sezione.
  let sfondo = el;
  let coloreSfondo = getComputedStyle(sfondo).backgroundColor;
  while (coloreSfondo === "rgba(0, 0, 0, 0)" && sfondo.parentElement) {
    sfondo = sfondo.parentElement;
    coloreSfondo = getComputedStyle(sfondo).backgroundColor;
  }
  const a = luminanza(getComputedStyle(el).color);
  const b = luminanza(coloreSfondo);
  const [chiaro, scuro] = a > b ? [a, b] : [b, a];
  return Math.round(((chiaro + 0.05) / (scuro + 0.05)) * 100) / 100;
});
check(
  contrasto >= 4.5,
  `l'ultimo paragrafo sta sopra la soglia di contrasto (${contrasto}:1, serve 4,5) — era 3,97 e ha tenuto main rosso dodici ore`,
);

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:\n - " + ko.join("\n - "));
  process.exitCode = 1;
}
await browser.close();
