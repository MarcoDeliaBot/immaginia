// Prove del blog (29/7).
//
// Il blog e' una superficie PUBBLICA: quello che va storto qui lo vede chi
// arriva da una ricerca, non noi. Quindi si controllano le cose che rompono la
// pagina o la rendono invisibile ai motori, non lo stile.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { ARTICOLI, articoliOrdinati, articoloDaSlug, testoSemplice } from "../src/lib/blog";
import { RETI_SOCIAL } from "../src/lib/social-formats";

test("ogni articolo ha uno slug utilizzabile in un indirizzo", () => {
  for (const a of ARTICOLI) {
    assert.match(a.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, `slug non valido: ${a.slug}`);
  }
});

test("nessuno slug doppio: due articelli allo stesso indirizzo ne farebbero sparire uno", () => {
  const slug = ARTICOLI.map((a) => a.slug);
  assert.equal(new Set(slug).size, slug.length);
});

test("la descrizione sta sotto i 160 caratteri", () => {
  // Oltre, Google la tronca a meta' frase — e una descrizione troncata e'
  // peggio di una corta. L'audit SEO lo misura sulle pagine: qui si impedisce
  // che il problema nasca.
  for (const a of ARTICOLI) {
    assert.ok(
      a.descrizione.length <= 160,
      `«${a.slug}»: descrizione di ${a.descrizione.length} caratteri`,
    );
    assert.ok(a.descrizione.length >= 50, `«${a.slug}»: descrizione troppo corta`);
  }
});

test("nessun articolo e' vuoto", () => {
  for (const a of ARTICOLI) {
    assert.ok(a.corpo.length > 0, `«${a.slug}» non ha corpo`);
    assert.ok(
      testoSemplice(a).length > 300,
      `«${a.slug}» ha meno di 300 caratteri: e' un annuncio, non un articolo`,
    );
  }
});

test("ogni articolo risponde a una domanda vera", () => {
  // Non e' una formalita': un articolo che non risponde a niente e' un
  // comunicato stampa, e il blog non serve a quello.
  for (const a of ARTICOLI) {
    assert.ok(a.domanda.trim().length > 10, `«${a.slug}» non dichiara a cosa risponde`);
  }
});

test("la data e' scritta in modo che ordinarla funzioni", () => {
  for (const a of ARTICOLI) {
    assert.match(a.data, /^\d{4}-\d{2}-\d{2}$/, `«${a.slug}»: data ${a.data}`);
    assert.ok(!Number.isNaN(new Date(`${a.data}T12:00:00Z`).getTime()));
  }
});

test("la lingua e' dichiarata, e non e' obbligata a essere una delle 32", () => {
  // L'interfaccia oggi parla 32 lingue, TUTTE europee. Il blog non deve
  // ereditare quel limite: manca il cinese, l'arabo, l'hindi, lo swahili.
  for (const a of ARTICOLI) {
    assert.match(a.lang, /^[a-z]{2}(-[A-Za-z0-9]+)*$/, `«${a.slug}»: lingua ${a.lang}`);
  }
});

test("gli articoli escono dal piu' recente", () => {
  const date = articoliOrdinati().map((a) => a.data);
  assert.deepEqual(date, [...date].sort((x, y) => y.localeCompare(x)));
});

test("si trova un articolo dal suo slug, e uno inventato non esiste", () => {
  assert.ok(articoloDaSlug(ARTICOLI[0].slug));
  assert.equal(articoloDaSlug("non-esiste-questo"), undefined);
});

test("le tabelle hanno righe coerenti con le intestazioni", () => {
  // Una riga con una cella in meno non da' errore: rende una tabella storta,
  // e lo si scopre guardando la pagina pubblicata.
  for (const a of ARTICOLI) {
    for (const b of a.corpo) {
      if (b.tipo !== "tabella") continue;
      for (const riga of b.righe) {
        assert.equal(
          riga.length,
          b.intestazioni.length,
          `«${a.slug}»: riga «${riga.join("|")}» ha ${riga.length} celle su ${b.intestazioni.length}`,
        );
      }
    }
  }
});

test("le misure dei social nell'articolo coincidono con quelle del prodotto", () => {
  // ── QUESTA PROVA SI CHIAMAVA GIA' COSI', E NON GUARDAVA IL PRODOTTO (29/7) ──
  // Cercava sei stringhe scritte a mano dentro il testo dell'articolo. Cambiando
  // una misura in `social-formats.ts` restava VERDE, e l'articolo — pubblico,
  // indicizzato, con la nostra firma sopra — avrebbe continuato a mandare la
  // gente a pubblicare con la misura sbagliata. Esattamente il difetto pagato il
  // 27/7 sul proxy immagini: «una verifica che passa per il motivo sbagliato e'
  // peggio di una che manca», perche' quella che manca si vede e quella che
  // mente no.
  //
  // Adesso i numeri stanno in UN posto solo — `RETI_SOCIAL` — e questa prova
  // legge quelli scritti nell'articolo e li cerca li'. Non nasce una terza
  // copia da tenere allineata: se il prodotto cambia una misura, l'articolo
  // diventa rosso finche' non lo si aggiorna, ed e' cio' che deve succedere.
  const a = articoloDaSlug("misure-immagini-social-2026");
  assert.ok(a, "l'articolo delle misure esiste");

  const rete = (nome: string) =>
    RETI_SOCIAL.find((r) => r.nome.toLowerCase() === nome.trim().toLowerCase());

  // «1080 × 1350»: il separatore e' il segno di moltiplicazione, non una x.
  const misura = (cella: string) => {
    const m = cella.match(/(\d+)\s*[×x]\s*(\d+)/);
    return m ? { w: Number(m[1]), h: Number(m[2]) } : null;
  };

  let confrontate = 0;
  let sezione = "";
  for (const b of a.corpo) {
    if (b.tipo === "titolo") sezione = b.testo;
    if (b.tipo !== "tabella") continue;
    for (const riga of b.righe) {
      const etichetta = riga[0] ?? "";
      const dim = misura(riga[1] ?? "");
      if (!dim) continue;
      // Il nome della rete sta nel titolo della sezione, oppure davanti alla
      // riga («X · copertina») quando una tabella ne raccoglie piu' d'una.
      const nome = etichetta.includes("·") ? etichetta.split("·")[0] : sezione;
      const r = rete(nome);
      assert.ok(r, `«${etichetta}»: nessuna rete chiamata «${nome.trim()}» nel prodotto`);
      assert.ok(
        r.formati.some((f) => f.w === dim.w && f.h === dim.h),
        `«${r.nome} — ${etichetta.trim()}»: l'articolo dice ${dim.w}×${dim.h}, il prodotto no`,
      );
      confrontate += 1;
    }
  }

  // Senza questa riga la prova sarebbe verde anche se le tabelle sparissero:
  // zero righe confrontate significa zero asserzioni fallite.
  assert.ok(confrontate >= 20, `confrontate solo ${confrontate} misure: l'articolo si e' svuotato?`);

  // L'altra direzione: una rete aggiunta al prodotto e dimenticata
  // nell'articolo. Il titolo promette «ogni social», quindi lasciarne fuori una
  // e' un difetto, non una scelta editoriale.
  const testo = testoSemplice(a);
  for (const r of RETI_SOCIAL) {
    assert.ok(testo.includes(r.nome), `l'articolo non nomina ${r.nome}`);
  }

  assert.ok(!testo.includes("820 × 312"), "la copertina Facebook vecchia non deve comparire");
});

// ─────────────────────────────────────────────────────────────────────────────
// LA COPERTINA (13/8, voce 74)
//
// Il campo esiste dal 4/8 e per nove giorni NESSUN articolo lo ha usato: la
// roadmap diceva «fatto», il codice era pronto, e la pagina pubblica non aveva
// mai mostrato un'immagine. Queste prove esistono perche' il modo di rompere
// una copertina e' uno solo ed e' silenzioso — un percorso che non corrisponde
// a nessun file. Il tipo non lo vede, `tsc` nemmeno, e la pagina rende un
// <img> vuoto: identico a uno buono, nel DOM.
// ─────────────────────────────────────────────────────────────────────────────
test("almeno un articolo pubblicato ha una copertina", () => {
  assert.ok(
    ARTICOLI.some((a) => a.copertina),
    "nessun articolo usa il campo `copertina`: la voce 74 sarebbe di nuovo aperta",
  );
});

test("ogni copertina punta a un file che esiste davvero", () => {
  for (const a of ARTICOLI) {
    if (!a.copertina) continue;
    const { src, alt } = a.copertina;
    // `//host` NO: in un browser e' un indirizzo assoluto verso un altro
    // dominio, scritto in modo da sembrare interno.
    assert.ok(
      src.startsWith("/") && !src.startsWith("//"),
      `«${a.slug}»: la copertina non e' un percorso interno (${src})`,
    );
    assert.ok(
      existsSync(join(process.cwd(), "public", src)),
      `«${a.slug}»: manca il file public${src}`,
    );
    // Un alt di due parole non serve a nessuno: chi non vede l'immagine deve
    // sapere cosa c'era, non che «c'era un'immagine».
    assert.ok(alt.trim().length >= 20, `«${a.slug}»: alt troppo corto («${alt}»)`);
  }
});

test("la copertina dei formati pesa quanto l'articolo dice", () => {
  // L'articolo scrive «pesa 66 kB» e su quel numero costruisce il confronto con
  // WebP e JPG. Se un giorno venisse rigenerata molto piu' pesante la pagina
  // pubblica direbbe una cosa falsa senza che nessuno se ne accorga. Il tetto
  // e' largo quanto il rumore di una ricodifica, non quanto un ridisegno.
  const a = articoloDaSlug("png-jpg-webp-svg-quale-formato-usare");
  assert.ok(a, "l'articolo dei formati esiste");
  const copertina = a.copertina;
  assert.ok(copertina, "e ha una copertina");
  const file = join(process.cwd(), "public", copertina.src);
  const peso = statSync(file).size;
  assert.ok(peso <= 85_000, `la copertina pesa ${peso} B, mentre l'articolo dice 66 kB`);

  // ⚠️ E CHE SIA DAVVERO UN PNG, il che qui non e' pignoleria di forma.
  // La prima stesura consegnava un WebP: la pagina lo mostrava benissimo e
  // l'anteprima social usciva NERA, perche' Satori non sa caricare un WebP di
  // sfondo — con stato 200 e nessun rosso. Finche' quel limite c'e', il
  // formato di questo file e' un requisito, non una preferenza.
  // L'intestazione di un PNG e' \x89 P N G \r \n \x1a \n.
  const testa = readFileSync(file).subarray(0, 8);
  assert.deepEqual([...testa], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
});
