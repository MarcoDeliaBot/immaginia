#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// L'ASSAGGIO — il controllo veloce PRIMA di infornare (19/8, chiesto da Marco).
//
// PERCHE' ESISTE. Il 19/8 sono stati tentati VENTI cicli di pubblicazione:
// undici si sono fermati, per 377 minuti totali. Dieci degli undici stop sono
// arrivati allo STESSO punto — lo staging — dopo venti minuti di attesa.
//
// La causa non era la memoria, ne' una virgola, ne' il server: quelli erano i
// sintomi. La causa e' che **l'unico modo di sapere se una modifica reggeva
// costava ventuno minuti**, e diceva soltanto si' o no alla fine. Con un ciclo
// cosi' lungo si smette di provare e si comincia a indovinare — e indovinare
// produce errori nuovi, che si scoprono dopo altri ventuno minuti.
//
// Parole di Marco: «il forno ti dice se la torta e' buona solo dopo 21 minuti,
// e solo assaggiandola tutta». Questo comando e' il cucchiaino: assaggia
// l'impasto in un minuto e mezzo, prima di infornare.
//
// NON sostituisce `npm run check` ne' `npm run staging`. Serve a NON arrivarci
// con un errore che si vedeva prima.
//
// USO
//   npm run assaggio                      controlli a secco (~90 secondi)
//   npm run assaggio -- --vivo <indirizzo> anche le pagine vive (~20 secondi)
//
// CHE COSA CONTROLLA, e perche' proprio queste cose: ognuna corrisponde a uno
// stop vero del 19/8. Quando un nuovo stop passa di qui senza essere visto, si
// aggiunge una voce — questo file e' il quaderno degli incidenti che diventa
// eseguibile.
// ─────────────────────────────────────────────────────────────────────────────
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const vivoIdx = process.argv.indexOf("--vivo");
const BASE = vivoIdx > 0 ? process.argv[vivoIdx + 1] : null;

const esiti = [];
const inizio = Date.now();

function prova(nome, perche, fn) {
  const t = Date.now();
  try {
    const dettaglio = fn();
    esiti.push({ nome, ok: true, dettaglio, ms: Date.now() - t, perche });
  } catch (e) {
    esiti.push({ nome, ok: false, dettaglio: String(e.message).slice(0, 300), ms: Date.now() - t, perche });
  }
}

const sh = (cmd, args) =>
  execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

// ── 1 · le prove sono scritte in un linguaggio valido ────────────────────────
// Stop del 19/8 h15:41: un blocco incollato due volte in test-roadmap.mjs.
// Costo di quello stop: ventuno minuti. Costo di questo controllo: due secondi.
prova(
  "le prove del browser si aprono senza errori di scrittura",
  "il 19/8 un blocco incollato due volte ha fermato la pubblicazione per 21 minuti",
  () => {
    const file = readdirSync("e2e").filter((f) => f.endsWith(".mjs"));
    const rotti = [];
    for (const f of file) {
      try { execFileSync(process.execPath, ["--check", `e2e/${f}`], { stdio: "ignore" }); }
      catch { rotti.push(f); }
    }
    if (rotti.length) throw new Error(`file rotti: ${rotti.join(", ")}`);
    return `${file.length} file, tutti a posto`;
  },
);

// ── 2 · le liste non dicono il falso ─────────────────────────────────────────
prova(
  "le liste e la roadmap dicono la stessa cosa",
  "una lista che descrive un file cancellato manda a cercare cose che non ci sono",
  () => {
    const out = sh(process.execPath, ["scripts/check-roadmap-consistency.mjs"]);
    const m = out.match(/roadmap consistency: (\d+)\/(\d+)/);
    return m ? `${m[1]} controlli su ${m[2]}` : "verde";
  },
);

// ── 3 · i tipi tornano ───────────────────────────────────────────────────────
prova(
  "il codice si compila",
  "e' il controllo piu' lento dei tre a secco, ma prende gli errori piu' banali",
  () => { sh("npx", ["tsc", "--noEmit"]); return "nessun errore di tipo"; },
);

// ── I CONTROLLI SUL VIVO ─────────────────────────────────────────────────────
// Questi hanno bisogno di un sito acceso: la produzione, oppure un server
// locale. Sono quelli che il 19/8 hanno trovato i difetti che nessuna prova
// vedeva — perche' guardavano il CODICE invece di guardare le PAGINE.
if (BASE) {
  const prendi = async (percorso, opzioni = {}) => {
    const r = await fetch(BASE + percorso, { redirect: "manual", ...opzioni });
    return { stato: r.status, dove: r.headers.get("location") || "", testo: r.status < 300 ? await r.text() : "" };
  };

  // 4 · ogni lingua riceve la sua lingua
  // Stop del 19/8: la roadmap doveva parlare inglese e appoggiare l'inglese
  // dove non e' tradotta. Contare le stringhe nel codice non lo dimostra:
  // bisogna aprire la pagina e leggere che cosa c'e' scritto.
  await (async () => {
    const t = Date.now();
    try {
      const casi = [
        ["/roadmap", "Available now", "Disponibile adesso"],
        ["/it_it/roadmap", "Disponibile adesso", "Available now"],
        ["/pt_pt/roadmap", "Available now", "Disponibile adesso"],
      ];
      for (const [p, deve, nonDeve] of casi) {
        const { stato, testo } = await prendi(p);
        if (stato !== 200) throw new Error(`${p} risponde ${stato}`);
        if (!testo.includes(deve)) throw new Error(`${p} non contiene "${deve}"`);
        if (testo.includes(nonDeve)) throw new Error(`${p} contiene "${nonDeve}", che e' la lingua sbagliata`);
      }
      esiti.push({ nome: "ogni lingua riceve la sua lingua", ok: true, dettaglio: "3 percorsi giusti", ms: Date.now() - t,
        perche: "il ripiego dev'essere l'inglese, mai l'italiano" });
    } catch (e) {
      esiti.push({ nome: "ogni lingua riceve la sua lingua", ok: false, dettaglio: e.message, ms: Date.now() - t,
        perche: "il ripiego dev'essere l'inglese, mai l'italiano" });
    }
  })();

  // 5 · gli hreflang sono tanti quanti la pagina dichiara, e scritti bene
  // Stop del 19/8: erano scritti `en_us` con l'underscore. Non validi, ignorati
  // dai motori. La prova li CONTAVA soltanto, quindi era verde.
  await (async () => {
    const t = Date.now();
    try {
      const { testo } = await prendi("/roadmap");
      const attesi = Number((testo.match(/data-alternate-attesi="(\d+)"/) || [])[1] || 0);
      const trovati = [...testo.matchAll(/hrefLang="([^"]+)"/gi)].map((m) => m[1]);
      if (!attesi) throw new Error("la pagina non dichiara quante alternative emette");
      if (trovati.length !== attesi) throw new Error(`ne dichiara ${attesi} e ne emette ${trovati.length}`);
      const male = trovati.filter((x) => !/^([a-z]{2}(-[A-Za-z0-9]{2,8})?|x-default)$/.test(x));
      if (male.length) throw new Error(`scritti male: ${male.slice(0, 4).join(", ")}`);
      if (!trovati.includes("x-default")) throw new Error("manca x-default");
      esiti.push({ nome: "gli hreflang sono completi e scritti bene", ok: true, dettaglio: `${trovati.length}, con x-default`, ms: Date.now() - t,
        perche: "il 19/8 erano 37 con l'underscore: non validi, e la prova li contava soltanto" });
    } catch (e) {
      esiti.push({ nome: "gli hreflang sono completi e scritti bene", ok: false, dettaglio: e.message, ms: Date.now() - t,
        perche: "il 19/8 erano 37 con l'underscore: non validi, e la prova li contava soltanto" });
    }
  })();

  // 6 · i percorsi vecchi non muoiono
  // Stop del 19/8: tredici su ventisei davano 404. Erano stati CONTATI in una
  // tabella e provati a campione — solo quelli ASCII, cioe' i casi facili.
  await (async () => {
    const t = Date.now();
    try {
      const src = readFileSync("src/middleware.ts", "utf8");
      const blocco = (src.match(/REDIRECT_PERCORSI[^=]*=\s*\{([\s\S]*?)\n\}/) || [])[1];
      if (!blocco) throw new Error("tabella dei redirect non trovata");
      const vie = [...blocco.matchAll(/"([^"]+)":\s*"([^"]+)"/g)];
      if (!vie.length) throw new Error("la tabella dei redirect e' vuota");
      const rotti = [];
      for (const [, da, a] of vie) {
        const { stato, dove } = await prendi(encodeURI(da));
        if (stato !== 308 || !decodeURI(dove).endsWith(a)) rotti.push(`${da} (${stato})`);
      }
      if (rotti.length) throw new Error(`${rotti.length} su ${vie.length} non funzionano: ${rotti.slice(0, 3).join(", ")}`);
      esiti.push({ nome: "i percorsi vecchi portano ancora da qualche parte", ok: true, dettaglio: `${vie.length} su ${vie.length}`, ms: Date.now() - t,
        perche: "il 19/8 tredici su ventisei davano 404: provati a campione, e il campione erano i casi facili" });
    } catch (e) {
      esiti.push({ nome: "i percorsi vecchi portano ancora da qualche parte", ok: false, dettaglio: e.message, ms: Date.now() - t,
        perche: "il 19/8 tredici su ventisei davano 404: provati a campione, e il campione erano i casi facili" });
    }
  })();

  // 7 · i link della home portano nella stessa lingua della home
  // Difetto del 19/8 sera, visto da Marco guardando il sito: dalla home
  // italiana il link alla roadmap portava alla pagina inglese. Nessuna prova
  // guardava i LINK: guardavano le pagine, una per una, mai il percorso che una
  // persona fa davvero.
  await (async () => {
    const t = Date.now();
    try {
      const guai = [];
      for (const loc of ["it_it", "pt_pt", "ru_ru"]) {
        const { stato, testo } = await prendi(`/${loc}`);
        if (stato !== 200) throw new Error(`/${loc} risponde ${stato}`);
        if (testo.includes('href="/roadmap"')) guai.push(`/${loc} manda alla roadmap senza lingua`);
      }
      if (guai.length) throw new Error(guai.join(" · "));
      esiti.push({ nome: "dalla home di una lingua si resta in quella lingua", ok: true, dettaglio: "3 home controllate", ms: Date.now() - t,
        perche: "il 19/8 dalla home italiana il link portava alla roadmap inglese" });
    } catch (e) {
      esiti.push({ nome: "dalla home di una lingua si resta in quella lingua", ok: false, dettaglio: e.message, ms: Date.now() - t,
        perche: "il 19/8 dalla home italiana il link portava alla roadmap inglese" });
    }
  })();

  // 8 · la home semina la lingua (voce 40, tranche 3 — lettera 233)
  // La home `/ja_jp` parla giapponese ma non passava la lingua
  // all'applicazione: chi entrava da lì veniva servito nella lingua del
  // browser. Il middleware ora semina il cookie, e si misura sulle
  // intestazioni, non sulla fiducia.
  await (async () => {
    const t = Date.now();
    try {
      const home = await fetch(BASE + "/ja_jp", { redirect: "manual" });
      const cookie = home.headers.get("set-cookie") || "";
      if (!cookie.includes("immaginia.lang=ja")) {
        throw new Error(`/ja_jp non semina la lingua (set-cookie: "${cookie.slice(0, 60)}")`);
      }
      const dentro = await fetch(BASE + "/sign-in", {
        headers: { cookie: "immaginia.lang=ja" },
      });
      const testo = await dentro.text();
      if (!testo.includes('<html lang="ja"')) {
        throw new Error('/sign-in col cookie ja non serve <html lang="ja">');
      }
      // CONTROLLO POSITIVO: una pagina senza prefisso non semina niente
      const pulita = await fetch(BASE + "/prezzi", { redirect: "manual" });
      const cookiePrezzi = (pulita.headers.get("set-cookie") || "").includes("immaginia.lang=");
      if (cookiePrezzi) throw new Error("/prezzi semina una lingua che non ha chiesto nessuno");
      esiti.push({ nome: "la home semina la lingua", ok: true, dettaglio: "/ja_jp → cookie ja, /sign-in → lang ja", ms: Date.now() - t,
        perche: "la lingua promessa dalla home deve entrare nell'applicazione" });
    } catch (e) {
      esiti.push({ nome: "la home semina la lingua", ok: false, dettaglio: e.message, ms: Date.now() - t,
        perche: "la lingua promessa dalla home deve entrare nell'applicazione" });
    }
  })();

// ── IL VERDETTO, scritto per essere letto in cinque secondi ──────────────────
const secondi = ((Date.now() - inizio) / 1000).toFixed(0);
const rotti = esiti.filter((e) => !e.ok);

console.log("");
console.log("  ASSAGGIO — il controllo prima di infornare");
console.log("  " + "─".repeat(58));
for (const e of esiti) {
  const segno = e.ok ? "  OK  " : "  NO  ";
  console.log(`${segno}${e.nome}`);
  console.log(`        ${e.dettaglio}   ${(e.ms / 1000).toFixed(1)}s`);
  if (!e.ok) console.log(`        perche' conta: ${e.perche}`);
}
console.log("  " + "─".repeat(58));

if (!BASE) {
  console.log("  Controlli sulle pagine vive: SALTATI.");
  console.log("  Per farli:  npm run assaggio -- --vivo https://www.immaginia.com");
  console.log("  " + "─".repeat(58));
}

if (rotti.length === 0) {
  console.log(`  ✓ TUTTO A POSTO in ${secondi} secondi. Si puo' infornare.`);
  console.log("    Il prossimo passo e' npm run check, poi la pubblicazione.");
  console.log("");
  process.exit(0);
}

console.log(`  ✗ ${rotti.length} ${rotti.length === 1 ? "COSA NON VA" : "COSE NON VANNO"}. Trovate in ${secondi} secondi`);
console.log("    invece che in ventuno minuti, che e' tutto il punto.");
console.log("");
console.log("    Da sistemare prima di lanciare la pubblicazione:");
for (const e of rotti) console.log(`      · ${e.nome} — ${e.dettaglio}`);
console.log("");
process.exit(1);
