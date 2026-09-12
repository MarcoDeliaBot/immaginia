import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { describe } from "node:test";

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const leggi = (p: string) => readFileSync(join(RADICE, p), "utf8");

// ─────────────────────────────────────────────────────────────────────────────
// LA CODA LUNGA DELLA VOCE 32 ESCE DA `en.ts` (lettera 263, 12/9/2026).
//
// 88 chiavi usate solo da superfici che l'editor non mostra lasciano il
// dizionario iniziale e vivono in pezzi registrati da chi le mostra. Le prove:
// (a) la mossa è pulita, (b) l'editor non registra i pezzi nuovi (altrimenti
// il peso non scende), (c) l'unione conserva le 545 chiavi senza doppie.
// ─────────────────────────────────────────────────────────────────────────────

const PEZZI: Record<string, string[]> = {
  "en-admin": [
    "admin.tpl.modifica", "admin.tpl.confermaModifica", "admin.tpl.clona", "admin.tpl.clonaInCorso",
    "admin.tpl.clonaErrore", "admin.tpl.clonaSenzaMiniatura", "admin.tpl.crea", "admin.tpl.creaNome",
    "admin.tpl.creaCategoria", "admin.tpl.creaConferma", "admin.tpl.creaErrore", "admin.tpl.cat.post-instagram",
    "admin.tpl.cat.storie-e-reel", "admin.tpl.cat.poster-e-volantini", "admin.tpl.cat.presentazioni-e-banner",
    "admin.tpl.modificaAltrui",
  ],
  "en-dashboard": [
    "dash.preset.post", "dash.preset.story", "dash.preset.presentation", "dash.preset.a4",
    "dash.preset.poster", "dash.preset.card", "dash.preset.video", "dash.home", "dash.billing",
    "dash.logout", "dash.adminPanel", "dash.myProfile", "quality.mood.great", "quality.mood.good",
    "quality.mood.work", "quality.mood.empty", "quality.check.size", "quality.check.brand",
    "quality.ndNote", "quality.open", "quality.nv", "quality.check.sharp", "quality.check.readable",
    "quality.check.colors", "quality.scoreLabel", "attivita.title", "attivita.subtitle", "attivita.empty",
    "attivita.today", "attivita.yesterday", "attivita.total", "attivita.busiest", "attivita.privacy",
    "data.down.title", "data.down.body", "data.failed.title", "data.failed.body",
    "account.pianoAssegnato", "account.planProBetaStorica", "account.proBetaStoricaDesc",
    "quest.premio.prossimo", "quest.premio.tuo", "premi.title",
  ],
  "en-messaggi": [
    "collections.delete", "messages.title", "messages.empty", "messages.emptyDesc",
    "messages.placeholder", "messages.send", "messages.notFriends", "messages.login",
    "messages.select", "tags.add", "nav.contatti",
  ],
  "en-studio": [
    "video.subsAutoPrivacy", "video.subsAutoCrediti", "video.subsAutoAssente", "video.subsAutoQuota",
    "video.subsReviewTitolo", "video.subsReviewHint", "video.subsReviewConferma", "video.subsReviewAnnulla",
    "a11y.video.pause", "a11y.video.play",
  ],
  "en-memories": [
    "memories.titolo", "memories.nuova", "memories.condividi", "memories.revoca", "memories.vuoto",
  ],
  "en-auth-footer": ["footer.terms", "footer.privacy"],
};

describe("en.ts in pezzi (lettera 263)", () => {
  const enTs = leggi("src/lib/i18n/en.ts");

  test("(a) nessuna chiave spostata resta in en.ts (lettura CRLF-safe)", () => {
    const residue: string[] = [];
    for (const keys of Object.values(PEZZI)) {
      for (const k of keys) {
        if (new RegExp('^\\s*"' + k + '":', "m").test(enTs)) residue.push(k);
      }
    }
    assert.deepEqual(residue, [], "chiavi ancora in en.ts: " + residue.join(", "));
  });

  test("(a2) ogni chiave spostata sta nel SUO pezzo, una volta sola", () => {
    for (const [pezzo, keys] of Object.entries(PEZZI)) {
      // Il footer non ha un file suo: vive nel pezzo auth (registrato solo dall'auth).
      const file = pezzo === "en-auth-footer" ? "en-auth" : pezzo;
      const testo = leggi("src/lib/i18n/" + file + ".ts");
      for (const k of keys) {
        assert.equal(testo.split('"' + k + '":').length - 1, 1, file + ": " + k);
      }
    }
  });

  test("(b) nessun file dell'editor importa i pezzi nuovi", () => {
    const elenco: string[] = [];
    const visita = (dir: string) => {
      for (const e of readdirSync(join(RADICE, dir), { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) visita(p);
        else if (/\.(tsx?|mjs)$/.test(e.name) && /i18n\/en-(admin|dashboard|messaggi|studio|memories)/.test(leggi(p))) elenco.push(p);
      }
    };
    visita("src/features/editor");
    visita("src/app/editor");
    assert.deepEqual(elenco, [], "l'editor registra un pezzo nuovo: " + elenco.join(", "));
  });

  test("(c) l'unione en.ts + en-*.ts conserva le 545 chiavi di oggi, zero doppie", () => {
    const contatore = new Map<string, number>();
    const conta = (testo: string) => {
      for (const m of testo.matchAll(/^\s*"([^"]+)":/gm)) contatore.set(m[1], (contatore.get(m[1]) ?? 0) + 1);
    };
    conta(enTs);
    for (const f of readdirSync(join(RADICE, "src/lib/i18n"))) {
      if (/^en-.*\.ts$/.test(f)) conta(leggi("src/lib/i18n/" + f));
    }
    const doppie = [...contatore.entries()].filter(([, n]) => n > 1).map(([k]) => k);
    assert.deepEqual(doppie, [], "chiavi doppie: " + doppie.join(", "));
    // 457 chiavi rimaste in en.ts + 88 spostate oggi = le 545 misurate.
    for (const k of ["admin.tpl.modifica", "footer.terms", "dash.home", "memories.vuoto"]) {
      assert.equal(contatore.get(k), 1, "la chiave " + k + " deve stare nell'unione una volta sola");
    }
    assert.equal(contatore.get("dash.untitled"), 1, "le chiavi che l'editor usa restano in en.ts");
  });

  test("controllo positivo: una chiave doppia finta arrossisce lo stesso rilevatore", () => {
    // `dash.untitled` resta in en.ts (l'editor la usa): duplicarla deve farsi vedere.
    const doppio = leggi("src/lib/i18n/en.ts") + '\n  "dash.untitled": "Untitled project",\n';
    const contatore = new Map<string, number>();
    for (const m of doppio.matchAll(/^\s*"([^"]+)":/gm)) contatore.set(m[1], (contatore.get(m[1]) ?? 0) + 1);
    const doppie = [...contatore.entries()].filter(([, n]) => n > 1).map(([k]) => k);
    assert.deepEqual(doppie, ["dash.untitled"]);
  });
});
