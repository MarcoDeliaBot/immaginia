import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  costruisciUrlRicerca,
  durataLeggibile,
  estensioneDaTipo,
  LICENZE_AMMESSE,
  contentTypeAudio,
  hostRispettabile,
  scaricaConSalti,
  SALTI_MAX,
  nomeFileSicuro,
  pulisciRisposta,
  rigaAttribuzione,
} from "../src/features/musica/musica-libera";

// ─────────────────────────────────────────────────────────────────────────────
// MUSICHE LIBERE (#238) — la collezione non può mentire sulla licenza.
//
// La promessa della voce sta in DUE gate qui verificati: (1) la ricerca
// upstream chiede SOLO cc0 e by — la lista delle licenze è nell'URL, non in
// un commento; (2) la risposta pulita butta tutto ciò che non è ammesso —
// una by-sa che Openverse restituisse per errore non arriverebbe all'utente.
// E l'attribuzione non è mai assente: è il prezzo della CC-BY.
// ─────────────────────────────────────────────────────────────────────────────

const firmaFinta = (url: string) => `sig(${url.length})`;

describe("musica libera (#238): il cancello delle licenze", () => {
  it("l'URL upstream chiede SOLO cc0 e by, a monte", () => {
    const url = new URL(costruisciUrlRicerca("piano calmo", 1));
    assert.equal(url.origin + url.pathname, "https://api.openverse.org/v1/audio/");
    assert.equal(url.searchParams.get("license"), "cc0,by");
    assert.equal(url.searchParams.get("q"), "piano calmo");
    assert.equal(url.searchParams.get("page_size"), "20");
  });

  it("query sporca e pagina fuori scala non passano", () => {
    const url = new URL(costruisciUrlRicerca("  " + "x".repeat(200) + "  ", 99));
    assert.equal(url.searchParams.get("q")!.length, 120, "query capata");
    assert.equal(url.searchParams.get("page"), "10", "pagina capata");
    assert.equal(new URL(costruisciUrlRicerca("x", 0)).searchParams.get("page"), "1");
  });

  it("la risposta pulita butta le licenze non ammesse e gli url non https", () => {
    const grezza = {
      results: [
        { id: "1", title: "Brano ammesso CC0", creator: "A", url: "https://cdn.example/1.mp3", license: "cc0", license_version: "1.0", foreign_landing_url: "https://example/1", duration: 61000, source: "wikimedia", filetype: "mp3" },
        { id: "2", title: "BY-SA NON ammessa", creator: "B", url: "https://cdn.example/2.mp3", license: "by-sa", license_version: "4.0" },
        { id: "3", title: "nc NON ammessa", creator: "C", url: "https://cdn.example/3.mp3", license: "by-nc", license_version: "4.0" },
        { id: "4", title: "http NON ammesso", creator: "D", url: "http://cdn.example/4.mp3", license: "by", license_version: "4.0" },
        { id: "5", title: "senza url", creator: "E", license: "by", license_version: "4.0" },
        { id: "6", title: "", creator: "F", url: "https://cdn.example/6.mp3", license: "by", license_version: "4.0" },
        { id: "7", title: "doppio", creator: "G", url: "https://cdn.example/1.mp3", license: "by", license_version: "4.0" },
        "spazzatura non-oggetto",
      ],
    };
    const pulite = pulisciRisposta(grezza, firmaFinta);
    assert.equal(pulite.length, 1, "sopravvive solo la cc0 https");
    assert.equal(pulite[0].titolo, "Brano ammesso CC0");
    assert.equal(pulite[0].licenzaMostrata, "CC0 1.0");
    assert.equal(pulite[0].sig, firmaFinta("https://cdn.example/1.mp3"));
  });

  it("le licenze ammesse sono esattamente quelle della voce: cc0 e by", () => {
    assert.deepEqual([...LICENZE_AMMESSE].sort(), ["by", "cc0"]);
  });

  it("l'attribuzione non è mai assente: quella di Openverse, o la costruiamo", () => {
    assert.equal(
      rigaAttribuzione("T", "Autore", "by", "4.0", "https://creativecommons.org/licenses/by/4.0/", "«T» by Autore is licensed under CC BY 4.0."),
      "«T» by Autore is licensed under CC BY 4.0.",
      "quella di Openverse arriva intatta",
    );
    assert.ok(
      rigaAttribuzione("T", "Autore", "by", "4.0", "https://creativecommons.org/licenses/by/4.0/", "").includes("Autore"),
      "costruita: porta l'autore",
    );
    assert.ok(rigaAttribuzione("T", "", "cc0", "", "", "").startsWith("«T»"), "costruita anche senza autore");
  });

  it("i nomi dei file sono sicuri per filesystem e ffmpeg", () => {
    assert.equal(nomeFileSicuro("Canzone / Del Cuore: «vol. 2»", "mp3"), "canzone-del-cuore-vol-2.mp3");
    assert.equal(nomeFileSicuro("???", "mp32"), "musica-libera.mp3", "titolo solo di simboli: nome di riserva");
    assert.equal(nomeFileSicuro("Café", "wav"), "cafe.wav", "accenti strappati");
    assert.equal(estensioneDaTipo("MP32"), ".mp3", "il flusso di Jamendo è un mp3");
    assert.equal(estensioneDaTipo(""), ".mp3", "tipo ignoto: mp3 per difetto");
  });

  it("la durata si legge in m:ss, e il silenzio della sorgente si rispetta", () => {
    assert.equal(durataLeggibile(61000), "1:01");
    assert.equal(durataLeggibile(0), "");
    assert.equal(durataLeggibile(-5), "");
  });

  it("il proxy accetta solo content-type che siano audio", () => {
    assert.ok(contentTypeAudio("audio/mpeg"));
    assert.ok(contentTypeAudio("application/ogg"));
    assert.ok(contentTypeAudio("application/octet-stream"));
    assert.equal(contentTypeAudio("text/html"), false);
    assert.equal(contentTypeAudio("image/png"), false);
  });

  it("le 13 chiavi della voce esistono in inglese e in tutte le 35 lingue", () => {
    const CHIAVI = [
      "video.musicaLiberaTitle",
      "video.musicaLiberaNota",
      "video.musicaLiberaCerca",
      "video.musicaLiberaVai",
      "video.musicaLiberaAltra",
      "video.musicaLiberaNessuna",
      "video.musicaLiberaUsa",
      "video.musicaLiberaScarico",
      "video.musicaLiberaScaricoKo",
      "video.musicaLiberaLimite",
      "video.musicaLiberaErrore",
      "video.musicaLiberaAscolta",
      "video.musicaLiberaFonte",
    ];
    const dir = join(process.cwd(), "src", "lib", "i18n");
    const dizionari = readdirSync(dir).filter(
      (f) => f === "en-video.ts" || (/^[a-z]{2}\.ts$/.test(f) && f !== "en.ts"),
    );
    assert.ok(dizionari.length >= 36, `attesi almeno 36 dizionari, trovati ${dizionari.length}`);
    for (const f of dizionari) {
      const testo = readFileSync(join(dir, f), "utf8");
      for (const k of CHIAVI) {
        const riga = testo.split("\n").find((r) => r.includes(`"${k}":`));
        assert.ok(riga, `${f}: chiave ${k} mancante`);
        const valore = /: "((?:[^"\\]|\\.)*)"/.exec(riga)?.[1] ?? "";
        assert.ok(valore.length > 0, `${f}: ${k} vuota`);
      }
    }
    // I segnaposto {query} e {title} non si perdono in traduzione: chi li ha
    // tradotti senza il segnaposto lascerebbe l'utente col titolo del brano
    // sparito dalla frase.
    for (const f of dizionari.filter((f) => f !== "en-video.ts")) {
      const testo = readFileSync(join(dir, f), "utf8");
      for (const k of ["video.musicaLiberaNessuna", "video.musicaLiberaAscolta"]) {
        const riga = testo.split("\n").find((r) => r.includes(`"${k}":`)) ?? "";
        const atteso = k === "video.musicaLiberaNessuna" ? "{query}" : "{title}";
        assert.ok(riga.includes(atteso), `${f}: ${k} ha perso ${atteso}`);
      }
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 272 (M2) — le 13 sonde della revisione sicurezza del 30/8, diventate
// prove. La revisione ha eseguito la vecchia `hostRispettabile` su 12
// indirizzi e ha misurato i buchi: passava tutto `172.16.0.0/12` (la rete
// interna di Docker), passava il loopback IPv6-mappato `[::ffff:127.0.0.1]`,
// e — sonda 13 — il ricontrollo dopo un redirect girava DOPO che la richiesta
// all'host interno era già partita. Prima della cura le quattro sonde dei
// buchi PASSAVANO (corsa rossa del 30/8); adesso devono essere TUTTE respinte.
// ─────────────────────────────────────────────────────────────────────────────

const sonda = (host: string) => hostRispettabile(new URL(`https://${host}/brano.mp3`));

describe("musica libera (#272 · M2): le 13 sonde della revisione sicurezza", () => {
  it("sonde 1–8: gli indirizzi che la vecchia lista già respingeva restano respinti", () => {
    for (const host of [
      "localhost",
      "127.0.0.1",
      "10.0.0.5",
      "192.168.1.1",
      "169.254.169.254", // i metadati del cloud
      "2130706433", // 127.0.0.1 in decimale: new URL lo normalizza
      "0177.0.0.1", // 127.0.0.1 in ottale: idem
    ]) {
      assert.equal(sonda(host), false, `${host} deve restare respinto`);
    }
    // sonda 8: lo schema — http non è mai rispettabile, nemmeno verso un host pubblico
    assert.equal(hostRispettabile(new URL("http://esempio.com/brano.mp3")), false);
  });

  it("sonde 9–11: TUTTO 172.16.0.0/12 è respinto — non solo 172.16.*", () => {
    assert.equal(sonda("172.16.0.1"), false, "l'inizio del blocco");
    assert.equal(sonda("172.17.0.1"), false, "la rete predefinita di Docker");
    assert.equal(sonda("172.31.255.1"), false, "la fine del blocco");
    // e il resto del /12, che un prefisso testuale «172.16.» avrebbe lasciato passare
    for (const host of ["172.18.0.1", "172.20.10.10", "172.24.0.1", "172.29.1.1", "172.30.0.1"]) {
      assert.equal(sonda(host), false, `${host} sta nel /12 e deve essere respinto`);
    }
  });

  it("i confini del /12 sono PUBBLICI e passano: 172.15.* e 172.32.*", () => {
    assert.equal(sonda("172.15.255.1"), true, "172.15 è fuori dal blocco privato");
    assert.equal(sonda("172.32.0.1"), true, "172.32 è fuori dal blocco privato");
    assert.equal(sonda("cdn.freesound.org"), true, "un host pubblico vero passa");
  });

  it("sonda 12: il loopback IPv6-mappato è respinto, in tutte le grafie", () => {
    // new URL normalizza [::ffff:127.0.0.1] in [::ffff:7f00:1]: si provano
    // tutte e due, così la prova non dipende dalla normalizzazione del runtime
    assert.equal(sonda("[::ffff:127.0.0.1]"), false, "la grafia col quad puntato");
    assert.equal(sonda("[::ffff:7f00:1]"), false, "la grafia esadecimale");
    assert.equal(sonda("[0:0:0:0:0:ffff:7f00:1]"), false, "la grafia distesa");
  });

  it("sonda 13: il redirect verso un host interno NON emette la richiesta interna", async () => {
    const richieste: string[] = [];
    const fintoFetch = (async (url: RequestInfo | URL) => {
      richieste.push(String(url));
      return new Response(null, {
        status: 302,
        headers: { location: "https://172.17.0.1/interno.mp3" },
      });
    }) as typeof fetch;

    const esito = await scaricaConSalti("https://cdn.esempio.org/brano.mp3", {}, fintoFetch);
    assert.deepEqual(esito, { ok: false, errore: "redirect-host" });
    // il punto della sonda: verso 172.17.0.1 non parte PROPRIO NIENTE —
    // prima della cura (`redirect: "follow"`) la richiesta interna partiva
    // e solo la risposta veniva scartata, a danno fatto
    assert.equal(richieste.length, 1, "una sola richiesta emessa: quella al CDN");
    assert.ok(
      richieste.every((r) => !r.includes("172.17.0.1")),
      "nessuna richiesta emessa verso l'host interno",
    );
  });

  it("controprova: un redirect verso un host rispettabile si segue e arriva in fondo", async () => {
    const richieste: string[] = [];
    const fintoFetch = (async (url: RequestInfo | URL) => {
      richieste.push(String(url));
      if (richieste.length === 1) {
        return new Response(null, {
          status: 302,
          // relativa: si risolve contro la URL corrente, come nel browser
          headers: { location: "/cdn/brano-vero.mp3" },
        });
      }
      return new Response("audio", { status: 200, headers: { "content-type": "audio/mpeg" } });
    }) as typeof fetch;

    const esito = await scaricaConSalti("https://cdn.esempio.org/brano.mp3", {}, fintoFetch);
    assert.equal(esito.ok, true);
    assert.deepEqual(richieste, [
      "https://cdn.esempio.org/brano.mp3",
      "https://cdn.esempio.org/cdn/brano-vero.mp3",
    ]);
  });

  it("un url iniziale interno non emette nessuna richiesta, nemmeno la prima", async () => {
    const richieste: string[] = [];
    const fintoFetch = (async (url: RequestInfo | URL) => {
      richieste.push(String(url));
      return new Response("x", { status: 200 });
    }) as typeof fetch;
    const esito = await scaricaConSalti("https://172.16.0.1/brano.mp3", {}, fintoFetch);
    assert.deepEqual(esito, { ok: false, errore: "host-not-allowed" });
    assert.equal(richieste.length, 0, "zero richieste emesse");
  });

  it("un giro di redirect senza fine si ferma al tetto dei salti", async () => {
    let contate = 0;
    const fintoFetch = (async () => {
      contate += 1;
      return new Response(null, {
        status: 302,
        headers: { location: `https://cdn.esempio.org/giro-${contate}.mp3` },
      });
    }) as typeof fetch;
    const esito = await scaricaConSalti("https://cdn.esempio.org/brano.mp3", {}, fintoFetch);
    assert.deepEqual(esito, { ok: false, errore: "troppi-salti" });
    assert.equal(contate, SALTI_MAX + 1, "la prima richiesta più i salti ammessi");
  });
});
