import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// «ELIMINA DEFINITIVAMENTE» DISTRUGGE DAVVERO (9/8)
//
// ⚠️ Il difetto: la rotta faceva `DELETE FROM project` e basta. Era l'unico
// pulsante di cancellazione definitiva che un utente puo' premere, e non
// liberava niente — gli oggetti restavano su R2 pagati per sempre, le righe di
// `user_file` continuavano a togliere quota a quella persona, e la corsa
// notturna non li avrebbe mai raggiunti perche' parte da `project` e quella
// riga era appena sparita.
//
// Adesso le due porte — il pulsante e la corsa notturna — passano dalla stessa
// funzione. Queste prove verificano che ci passino DAVVERO, perche' il modo in
// cui questo difetto e' nato e' che qualcuno ha scritto la seconda porta senza
// guardare la prima.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

/** Ogni sorgente sotto `src/`: una scansione che non salta nessuna cartella. */
const tuttiISorgentiDelRepo = (): { percorso: string; testo: string }[] => {
  const radice = fileURLToPath(new URL("../src", import.meta.url));
  const out: { percorso: string; testo: string }[] = [];
  const scendi = (dir: string) => {
    for (const voce of readdirSync(dir)) {
      const pieno = join(dir, voce);
      if (statSync(pieno).isDirectory()) scendi(pieno);
      else if (/\.tsx?$/.test(voce)) {
        out.push({
          percorso: pieno.slice(radice.length + 1).split("\\").join("/"),
          testo: readFileSync(pieno, "utf8"),
        });
      }
    }
  };
  scendi(radice);
  return out;
};
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const POTA = leggi("../src/lib/server/cestino-pota.ts");
const ROTTE = leggi("../src/app/api/[[...route]]/projects.ts");
const GUARDIA = leggi("../src/lib/server/storage-guard.ts");
const PROVIDER = leggi("../src/lib/storage/s3-provider.ts");

/** Il corpo della rotta che cancella definitivamente. */
const rottaDelete = () => {
  const i = ROTTE.indexOf("// eliminazione DEFINITIVA (dal cestino)");
  assert.ok(i > 0, "la rotta che cancella definitivamente non esiste piu'");
  return ROTTE.slice(i, ROTTE.indexOf('.post(\n    "/:id/duplicate"', i));
};

// ── LE DUE PORTE PASSANO DALLA STESSA FUNZIONE ─────────────────────────────

test("esiste UNA sola funzione che distrugge un progetto", () => {
  assert.match(POTA, /export const distruggiProgetto = async \(/);
});

test("il pulsante «Elimina definitivamente» la usa", () => {
  const corpo = rottaDelete();
  assert.match(corpo, /distruggiProgetto\(id\)/,
    "la rotta cancella per conto suo invece di passare dalla porta");
});

test("la corsa notturna usa la STESSA funzione", () => {
  // Due copie prima o poi divergono, e il giorno in cui succede una delle due
  // porte lascia gli orfani.
  const i = POTA.indexOf("for (const id of daFare)");
  assert.ok(i > 0, "il ciclo della corsa notturna non esiste");
  // ⚠️ La finestra e' larga 900 e non 300 (10/8): dal 10/8 la chiamata porta
  // `{ pretendiScaduto: true }` e sopra c'e' il commento che spiega perche'.
  // Una finestra troppo stretta non trova piu' l'asserzione e diventa rossa
  // senza che ci sia un difetto.
  assert.match(POTA.slice(i, i + 900), /await distruggiProgetto\(id, \{ pretendiScaduto: true \}\)/);
});

test("la rotta NON cancella piu' la riga per conto suo", () => {
  // ⚠️ E' la prova che vale piu' di tutte: se qualcuno rimettesse qui una
  // `db.delete(projects)`, il difetto tornerebbe identico e in silenzio.
  const corpo = senzaCommenti(rottaDelete());
  assert.doesNotMatch(corpo, /db\s*\n?\s*\.delete\(projects\)/,
    "la rotta e' tornata a cancellare solo la riga");
});

test("la proprieta' si controlla PRIMA di distruggere", () => {
  // Senza, chiunque conosca un id cancellerebbe il progetto di un altro.
  const corpo = rottaDelete();
  const controllo = corpo.indexOf("eq(projects.userId, auth.token.id)");
  const distruzione = corpo.indexOf("distruggiProgetto(id)");
  assert.ok(controllo > 0, "la rotta non controlla piu' di chi e' il progetto");
  assert.ok(controllo < distruzione, "distrugge prima di sapere di chi e'");
});

// ── LA DISTRUZIONE TOGLIE TUTTO ────────────────────────────────────────────

test("distruggiProgetto toglie i file, le righe collegate e la riga del progetto", () => {
  const i = POTA.indexOf("export const distruggiProgetto");
  const corpo = POTA.slice(i, POTA.indexOf("\n};", i));
  assert.match(corpo, /await cancellaFile\(id\)/, "non tocca i file su R2");
  assert.match(corpo, /LIVELLO_2\.map/, "non tocca le tabelle collegate");
  assert.match(corpo, /DELETE FROM "user_file"/, "non toglie le righe del registro");
  assert.match(corpo, /DELETE FROM "project"/, "non toglie la riga del progetto");
  assert.match(corpo, /await db\.batch\(istruzioni\)/, "non e' una transazione sola");
});

test("i file si tolgono PRIMA del database, anche nella funzione estratta", () => {
  // Al contrario, una riga cancellata seguita da uno spazio che fallisce
  // lascia file pagati per sempre e irraggiungibili.
  const i = POTA.indexOf("export const distruggiProgetto");
  const corpo = POTA.slice(i, POTA.indexOf("\n};", i));
  assert.ok(
    corpo.indexOf("cancellaFile(id)") < corpo.indexOf("db.batch("),
    "il database viene svuotato prima dei file",
  );
});

// ── IL REGISTRO NON E' PIU' L'UNICA FONTE ──────────────────────────────────

test("i file si cercano ANCHE su R2, non solo nel registro", () => {
  // ⚠️ Il 9/8 il registro conteneva ZERO righe mentre nel bucket c'erano 82
  // oggetti: cercarli solo nel registro voleva dire cancellare la riga del
  // progetto e lasciare i suoi file pagati per sempre.
  const i = POTA.indexOf("const cancellaFile = async");
  const corpo = POTA.slice(i, POTA.indexOf("\n};", i));
  assert.match(corpo, /storage\.elenca\(/, "non guarda il bucket");
  assert.match(corpo, /thumbs\/\$\{progettoId\}/);
  assert.match(corpo, /assets\/\$\{progettoId\}\//);
});

test("un registro vuoto non fa uscire prima di aver guardato il bucket", () => {
  const i = POTA.indexOf("const cancellaFile = async");
  const corpo = senzaCommenti(POTA.slice(i, POTA.indexOf("\n};", i)));
  const primaUscita = corpo.indexOf("if (!righe.length) return");
  const elenco = corpo.indexOf("storage.elenca(");
  assert.ok(elenco > 0 && elenco < primaUscita,
    "si esce quando il registro e' vuoto, senza aver guardato R2");
});

test("un bucket irraggiungibile lascia traccia invece di dire «niente da fare»", () => {
  const i = POTA.indexOf("const cancellaFile = async");
  const corpo = POTA.slice(i, POTA.indexOf("\n};", i));
  assert.match(corpo, /console\.error\("\[cestino\] elenco R2 fallito/);
});

// ─────────────────────────────────────────────────────────────────────────────
// IL RITENTATIVO CHE RESTAVA BLOCCATO PER VENTIQUATTRO ORE (9/8)
//
// Se un caricamento si rompeva dopo la prenotazione, la riga restava viva.
// Riprovare con la STESSA foto produceva la stessa chiave — sono derivate dal
// contenuto — e l'indice unico faceva fallire l'INSERT con un errore che la
// rotta non sapeva leggere: 502 muto. Lo sbloccava solo il raccoglitore, che
// gira una volta al giorno.
// ─────────────────────────────────────────────────────────────────────────────

const riusa = () => {
  const i = GUARDIA.indexOf("const prenotaOppureRiusa = async");
  assert.ok(i > 0, "la funzione che riusa la prenotazione non esiste");
  return GUARDIA.slice(i, GUARDIA.indexOf("\n};", i));
};

test("la porta cerca una prenotazione viva PRIMA di crearne una nuova", () => {
  const corpo = riusa();
  assert.match(corpo, /FROM "storage_reservation"/);
  assert.match(corpo, /"stato" IN \('prenotato','ambiguo'\)/,
    "guarda solo le prenotate: anche le ambigue bloccano la chiave");
  assert.ok(
    corpo.indexOf('FROM "storage_reservation"') < corpo.indexOf("await prenota(opts)"),
    "crea la prenotazione prima di aver guardato se ce n'e' gia' una",
  );
});

test("riusare la prenotazione NON riprenota i byte", () => {
  // ⚠️ E' il motivo per cui il riuso e' sicuro: la prenotazione e' la stessa,
  // quindi i byte restano contati una volta sola.
  const corpo = riusa();
  const ritorno = corpo.slice(corpo.indexOf("if (viva)"), corpo.indexOf("await prenota(opts)"));
  assert.match(ritorno, /delta: Number\(viva\.delta_prenotato\)/);
  assert.doesNotMatch(ritorno, /prenota\(/, "riprenota invece di riusare");
});

test("non si riusa la prenotazione di un ALTRO, ne' un contenuto diverso", () => {
  const corpo = riusa();
  assert.match(corpo, /String\(viva\.user_id\) !== opts\.userId/);
  assert.match(corpo, /String\(viva\.sha256_atteso\) !== opts\.sha256/);
  // Tutti e due i rifiuti sono `StorageBloccato`, cioe' arrivano all'utente
  // come messaggio e non come 502.
  const rifiuti = corpo.match(/throw new StorageBloccato/g) ?? [];
  assert.ok(rifiuti.length >= 2, "i rifiuti non sono leggibili dalla rotta");
});

test("la corsa che resta produce un messaggio, non un 502 muto", () => {
  // Fra la lettura e l'INSERT un'altra richiesta puo' creare la prenotazione:
  // l'indice unico la ferma ed e' giusto, ma il messaggio dev'essere leggibile.
  const corpo = riusa();
  assert.match(corpo, /una_prenotazione_viva_per_chiave/);
  assert.match(corpo, /duplicate key/);
  assert.match(corpo, /riprova fra qualche secondo/);
});

// ─────────────────────────────────────────────────────────────────────────────
// UNA CHIAMATA E' UNA RICHIESTA FATTURATA (9/8)
//
// Il client S3 riprovava da solo fino a 3 volte - il valore predefinito
// dell'SDK, verificato in `@smithy/core`: `DEFAULT_MAX_ATTEMPTS = 3`, con la
// condizione `attempts < maxAttempts`. Il nostro contatore ne segnava una.
// Tutta l'aritmetica del tetto aveva dentro un moltiplicatore nascosto fino a
// 3, quindi «zero addebiti dimostrabile nel caso peggiore» era FALSO.
// ─────────────────────────────────────────────────────────────────────────────

test("il client S3 non riprova da solo: un tentativo, una richiesta fatturata", () => {
  const i = PROVIDER.indexOf("new S3Client({");
  assert.ok(i > 0, "il client S3 non si costruisce piu' qui");
  const corpo = PROVIDER.slice(i, PROVIDER.indexOf("});", i));
  assert.match(corpo, /maxAttempts: 1,/,
    "senza questa riga vale il predefinito dell'SDK, che e' 3");
});

test("il motivo e' scritto accanto, non solo nel diario", () => {
  // ⚠️ Chi un giorno vorra' rialzarlo deve trovare li' il conto che ci sta
  // sotto, non doverlo ricostruire.
  const i = PROVIDER.indexOf("maxAttempts: 1,");
  assert.ok(i > 0, "la riga non c'e' piu'");
  // ⚠️ Il commento va SRAMMATO prima di cercarci dentro: le frasi si spezzano
  // a capo con il prefisso `//` in mezzo, quindi «il tetto non limitava la
  // bolletta» nel file non esiste come stringa contigua. Cercarla cosi' com'e'
  // dava rosso mentre la spiegazione era al posto giusto — e una prova che
  // descrive male fa correggere il codice sano.
  const sopra = PROVIDER.slice(Math.max(0, i - 2600), i)
    .replace(/^\s*\/\/\s?/gm, "")
    .replace(/\s+/g, " ");
  assert.match(sopra, /DEFAULT_MAX_ATTEMPTS = 3/);
  assert.match(sopra, /il tetto non limitava la bolletta/i);
});

test("la rotta delle letture dice che il tetto dipende da quella riga", () => {
  const files = leggi("../src/app/api/files/[...chiave]/route.ts");
  assert.match(files, /maxAttempts: 1/);
  assert.match(files, /s3-provider/);
});

// ─────────────────────────────────────────────────────────────────────────────
// I COMANDI CHE FANNO SCENDERE I CONTATORI (9/8)
//
// ⚠️ Prima non c'erano: se i byte impegnati o i contatori delle operazioni si
// gonfiavano, l'unica uscita era una riga di SQL a mano sul database di
// produzione. Il pannello mostrava il numero e non offriva niente accanto.
// ─────────────────────────────────────────────────────────────────────────────

const COMANDO = leggi("../src/lib/server/storage-tetto-comando.ts");
const PANNELLO2 = leggi("../src/app/admin/admin-storage-panel.tsx");

test("liberare tocca SOLO le prenotazioni mai partite", () => {
  // ⚠️ Il permesso non e' l'eta': e' `inviata_il IS NULL`, la prova scritta nel
  // nostro database che nessuna richiesta e' mai uscita verso R2.
  const i = COMANDO.indexOf("export const liberaMaiPartite");
  const corpo = COMANDO.slice(i, COMANDO.indexOf("\n};", i));
  // ⚠️ Le query qui dentro sono DUE — quella che sceglie le candidate e quella
  // che ricontа quante ne restano — e il filtro deve stare in TUTTE E DUE.
  // La prima stesura di questa prova cercava una occorrenza sola: togliendo il
  // filtro dalla selezione restava verde, perche' lo trovava nell'altra. Una
  // verifica che passa per il motivo sbagliato e' peggio di una che manca.
  assert.equal(
    (corpo.match(/"inviata_il" IS NULL/g) ?? []).length,
    2,
    "il filtro «mai partita» manca in una delle due query",
  );
  assert.equal(
    (corpo.match(/"created_at" < now\(\)/g) ?? []).length,
    2,
    "il filtro sull'eta' manca in una delle due query",
  );
  assert.match(corpo, /await annulla\(/, "non passa da annulla, che ricontrolla sotto lock");
});

test("annulla accetta anche «ambiguo», purche' mai inviata", () => {
  // ⚠️ Prima accettava solo 'prenotato': se l'istruzione che scrive inviata_il
  // falliva, la riga finiva 'ambiguo' con inviata_il vuoto ed era
  // IRRAGGIUNGIBILE per sempre. Cio' che autorizza l'annullamento non e'
  // l'etichetta dello stato, e' la prova che nessuna richiesta e' uscita.
  const i = GUARDIA.indexOf("export const annulla = async");
  const corpo = GUARDIA.slice(i, GUARDIA.indexOf("if (!r) return;", i));
  assert.match(corpo, /"stato" IN \('prenotato','ambiguo'\)/);
  assert.match(corpo, /"inviata_il" IS NULL/);
});

test("liberare non tocca prenotazioni appena nate", () => {
  // Sotto un'ora una scrittura puo' essere ancora in volo.
  assert.match(COMANDO, /const ORE_MINIME = 1;/);
  const i = COMANDO.indexOf("export const liberaMaiPartite");
  assert.match(COMANDO.slice(i, i + 600), /ore < ORE_MINIME \|\| ore > ORE_MASSIME/);
});

test("liberare RILEGGE quante ne restano, non le deduce", () => {
  // `annulla` esce in silenzio se la riga e' cambiata sotto: contare i successi
  // non basta a sapere quante ne restano.
  const i = COMANDO.indexOf("export const liberaMaiPartite");
  const corpo = COMANDO.slice(i, COMANDO.indexOf("\n};", i));
  assert.match(corpo, /SELECT count\(\*\)::int AS n FROM "storage_reservation"/);
});

test("riscrivere i contatori si rifiuta oltre le soglie ufficiali di R2", () => {
  // Un numero piu' grande della franchigia intera non e' un consumo: e' un
  // dito storto sulla tastiera.
  assert.match(COMANDO, /const CLASS_A_UFFICIALE = 1_000_000;/);
  assert.match(COMANDO, /const CLASS_B_UFFICIALE = 10_000_000;/);
  const i = COMANDO.indexOf("export const ridichiaraOperazioni");
  const corpo = COMANDO.slice(i, COMANDO.indexOf("\n};", i));
  assert.match(corpo, /classA > CLASS_A_UFFICIALE \|\| classB > CLASS_B_UFFICIALE/);
  assert.match(corpo, /classA < 0 \|\| classB < 0/);
});

test("i due comandi hanno una rotta sola, in POST e da superuser", () => {
  const rotte = leggi("../src/app/api/[[...route]]/maintenance.ts");
  assert.match(rotte, /\.post\("\/storage-contatori", contatoriStorage\)/);
  const i = rotte.indexOf("const contatoriStorage = async (c: Ctx)");
  const corpo = rotte.slice(i, rotte.indexOf("\n};", i));
  assert.match(corpo, /allowAdminSuper\(c\)/);
  // ⚠️ Ognuno pretende la sua affermazione, non un clic.
  assert.match(corpo, /typeof corpo\.ore !== "number"/);
  assert.match(corpo, /typeof corpo\.classA !== "number"/);
});

test("il pannello offre i due comandi accanto ai numeri che riguardano", () => {
  assert.match(PANNELLO2, /I contatori si sono gonfiati\?/);
  assert.match(PANNELLO2, /Libera le prenotazioni mai partite/);
  assert.match(PANNELLO2, /Riscrivi i contatori delle operazioni/);
  // I campi restano a 16px: sotto, Safari su iPhone ingrandisce la pagina.
  const campi = PANNELLO2.match(/text-\[16px\]/g) ?? [];
  assert.ok(campi.length >= 4, "un campo e' sotto i 16px");
});

// ─────────────────────────────────────────────────────────────────────────────
// LE MINIATURE VECCHIE (9/8)
//
// Dall'8/8 la chiave della miniatura e' derivata dal contenuto: contenuto
// nuovo, chiave nuova. Ottimo per la cache, pessimo per lo spazio — perche'
// nessuno toglieva la precedente. L'editor salva con mezzo secondo di ritardo e
// la rigenera ogni volta: cento salvataggi in un'ora sono ~3 MB per progetto,
// per sempre. E non produceva nessun allarme: sono byte veri, scritti da noi e
// contati da noi, quindi R2 e il contatore restavano allineati.
// ─────────────────────────────────────────────────────────────────────────────

const soloUltima = () => {
  const i = GUARDIA.indexOf("export const tieniSoloUltima");
  assert.ok(i > 0, "la pulizia delle vecchie non esiste");
  return GUARDIA.slice(i, GUARDIA.indexOf("\n};", i));
};

test("salvare una miniatura toglie le precedenti dello stesso progetto", () => {
  const p = leggi("../src/app/api/[[...route]]/projects.ts");
  const i = p.indexOf("const chiave = chiaveMiniatura(");
  const corpo = p.slice(i, i + 1400);
  assert.match(corpo, /tieniSoloUltima\(\{ prefisso: `thumbs\/\$\{id\}\/`/);
  assert.ok(
    corpo.indexOf("scriviConTetto(") < corpo.indexOf("tieniSoloUltima("),
    "pulisce PRIMA di aver scritto la nuova: si resterebbe senza nessuna miniatura",
  );
});

test("l'elenco delle vecchie viene da Postgres, NON da R2", () => {
  // ⚠️ E' cio' che rende la pulizia gratuita: un elenco su R2 costerebbe una
  // operazione Class A per salvataggio, e Class A e' la classe scarsa.
  const corpo = soloUltima();
  assert.match(corpo, /FROM "user_file"/);
  assert.doesNotMatch(senzaCommenti(corpo), /\.elenca\(|\.list\(/,
    "elenca su R2: un'operazione Class A a ogni salvataggio");
});

test("la pulizia tocca solo le chiavi di CHI sta salvando", () => {
  // Senza, un prefisso costruito male toccherebbe i file di un altro.
  const corpo = soloUltima();
  assert.match(corpo, /"userId" = \$\{opts\.userId\}/);
  assert.match(corpo, /"chiave" <> \$\{opts\.chiaveDaTenere\}/,
    "puo' cancellare anche quella appena scritta");
});

test("prima l'oggetto su R2, poi la riga", () => {
  // Al contrario, un oggetto che non si cancella resterebbe senza piu' nessuna
  // riga che lo nomina: pagato per sempre e irraggiungibile.
  const corpo = soloUltima();
  assert.ok(
    corpo.indexOf("storage.delete(chiave)") < corpo.indexOf("dimenticaConTetto(chiave)"),
    "toglie la riga prima dell'oggetto",
  );
});

test("la pulizia NON puo' far fallire il salvataggio", () => {
  // Un progetto non salvato e' un lavoro perso; una miniatura vecchia rimasta
  // indietro e' qualche kilobyte che la scansione ritrova.
  const corpo = soloUltima();
  assert.match(corpo, /catch \(e\) \{[\s\S]{0,200}return 0;/,
    "la pulizia puo' lanciare e portarsi dietro il salvataggio");
  assert.match(corpo, /return tolte;/);
});

// ─────────────────────────────────────────────────────────────────────────────
// GLI OGGETTI «ADATTA IL RIQUADRO» (9/8)
//
// La chiave veniva da `randomUUID()`, con un commento che spiegava: «il
// contenuto ritagliato e' sempre diverso, quindi un hash non deduplicherebbe
// niente». ERA FALSO: il ritaglio e' deterministico — stessa immagine, stessa
// cornice, stessi byte — e in quel percorso non c'era nessuna sorgente di
// casualita' a parte l'UUID stesso. Due clic sullo stesso ritaglio producevano
// due oggetti da mezzo megabyte, dentro la quota di quella persona, per sempre.
// ─────────────────────────────────────────────────────────────────────────────

const FITBOX = leggi("../src/app/api/fit-box/route.ts");
const LOGICA = leggi("../src/features/storage/prenotazione-logica.ts");

test("la chiave del ritaglio viene dal CONTENUTO, non da un numero a caso", () => {
  assert.match(FITBOX, /chiaveFitBox\(session\.user\.id, sha256Di\(dati\)\)/);
  assert.doesNotMatch(senzaCommenti(FITBOX), /randomUUID/,
    "torna a produrre una chiave nuova a ogni clic");
});

test("il ritaglio non ha altre sorgenti di casualita'", () => {
  // ⚠️ E' cio' che rende la deduplica possibile: se ci fosse un timestamp o un
  // numero a caso, byte identici darebbero chiavi diverse e il difetto
  // tornerebbe senza che nessuno lo veda.
  const corpo = senzaCommenti(FITBOX);
  assert.doesNotMatch(corpo, /Date\.now\(\)/, "c'e' un orario dentro il percorso");
  assert.doesNotMatch(corpo, /Math\.random/, "c'e' un numero a caso dentro il percorso");
});

test("la funzione della chiave dichiara che il secondo argomento e' un checksum", () => {
  assert.match(LOGICA, /export const chiaveFitBox = \(userId: string, sha256: string\)/);
});

// ─────────────────────────────────────────────────────────────────────────────
// IL CHECKSUM TRONCATO (9/8)
//
// La bonifica calcolava lo sha256 e ne teneva i primi 32 caratteri; il
// salvataggio ne usa 64. Stessa immagine, stessa funzione di chiave, DUE NOMI
// DIVERSI — quindi un progetto bonificato e poi ritoccato teneva due copie di
// ogni foto. ⚠️ E le due copie erano invisibili agli strumenti: stanno
// entrambe in `user_file`, quindi la scansione non le chiama orfane e il
// pannello scrive «registro e bucket coincidono».
// ─────────────────────────────────────────────────────────────────────────────

test("nessuno tronca il checksum prima di costruire una chiave", () => {
  // ⚠️ Scansione dell'albero intero, non del solo file colpevole: il difetto e'
  // nato perche' la correzione era stata scritta in UNO dei due percorsi.
  // ⚠️ SOLO nei file che costruiscono una CHIAVE. La prima stesura cercava
  // qualunque checksum troncato e pescava `lib/ambiente-esecuzione.ts`, che
  // riduce un nome host a otto caratteri per farne un identificativo: un
  // troncamento legittimo, che non c'entra niente con lo spazio. Una prova che
  // urla su codice sano insegna a ignorarla — ed e' il modo in cui muoiono i
  // controlli.
  const colpevoli = tuttiISorgentiDelRepo()
    .filter((f) => /chiave(Asset|Miniatura|Caricamento|FitBox|Generata)\(/.test(f.testo))
    .filter((f) => /digest\("hex"\)\s*\.?\s*\n?\s*\.slice\(/.test(senzaCommenti(f.testo)))
    .map((f) => f.percorso);
  assert.deepEqual(colpevoli, [],
    `qui il checksum viene troncato: ${colpevoli.join(", ")}`);
});

test("i due percorsi usano la STESSA funzione per il checksum", () => {
  // Non «lo stesso numero di caratteri»: la stessa funzione, cosi' non possono
  // piu' divergere.
  const sweep = leggi("../src/lib/server/offload-sweep.ts");
  const progetti = leggi("../src/app/api/[[...route]]/projects.ts");
  assert.match(sweep, /chiaveAsset\(riga\.id, sha256Di\(bytes\), ext\)/);
  assert.match(progetti, /chiaveAsset\(id, sha256Di\(bytes\), ext\)/);
  assert.doesNotMatch(senzaCommenti(sweep), /createHash/,
    "la bonifica calcola il checksum per conto suo invece di usare la funzione comune");
});

// ─────────────────────────────────────────────────────────────────────────────
// LE QUATTRO CHIAMATE CHE NON CONTAVA NESSUNO (9/8)
//
// Due elenchi della manutenzione — su R2 sono Class A, la classe scarsa: un
// milione al mese contro dieci — e le due riletture delle sonde. La scrittura
// delle sonde passava gia' da `scriviSonda`, la rilettura no: meta' operazione
// contata e meta' no.
// ─────────────────────────────────────────────────────────────────────────────

test("ogni elenco su R2 passa dal contatore Class A", () => {
  const rotte = leggi("../src/app/api/[[...route]]/maintenance.ts");
  const elenchi = (rotte.match(/storage\.list\(/g) ?? []).length;
  const prenotazioni = (rotte.match(/prenotaElenco\("sistema"\)/g) ?? []).length;
  assert.ok(elenchi > 0, "gli elenchi non ci sono piu'");
  assert.equal(prenotazioni, elenchi,
    "ci sono piu' elenchi che prenotazioni: qualcuno non e' contato");
});

test("la prenotazione dell'elenco viene PRIMA della chiamata", () => {
  const rotte = leggi("../src/app/api/[[...route]]/maintenance.ts");
  for (const m of rotte.matchAll(/storage\.list\(/g)) {
    const prima = rotte.slice(Math.max(0, (m.index ?? 0) - 300), m.index);
    assert.match(prima, /prenotaElenco\("sistema"\)/,
      "un elenco parte senza essere stato prenotato");
  }
});

test("il rifiuto dell'elenco e' della classe giusta", () => {
  // ⚠️ Class A, non Class B: sono due budget diversi e confonderli renderebbe
  // il messaggio inutile per chi lo legge nel pannello.
  const i = GUARDIA.indexOf("export const prenotaElenco");
  const corpo = GUARDIA.slice(i, GUARDIA.indexOf("\n};", i));
  assert.match(corpo, /"class_a_periodo" \+ 1 <= \$\{tettoClassA\(chi\)\}/);
  assert.match(corpo, /new StorageBloccato\("classA"/);
});

test("anche le RILETTURE delle sonde si contano", () => {
  // La scrittura passava gia' da `scriviSonda`: meta' operazione contata e
  // meta' no e' peggio di niente, perche' il numero sembra completo.
  for (const f of ["../src/lib/server/storage-health.ts", "../src/lib/storage/selftest.ts"]) {
    const testo = leggi(f);
    const i = testo.indexOf("storage.get(");
    const prima = testo.slice(Math.max(0, i - 400), i);
    assert.match(prima, /prenotaLettura\("sistema"\)/, `${f}: rilettura non contata`);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// I DUE «SPAZIO USATO» DIVERGENTI (9/8)
//
// La rotta sommava SOLO i file confermati; `controllaTetti` decide su
// confermati PIU' impegnati. Si poteva leggere «0 MB usati su 500» e vedersi
// rifiutare il caricamento con «hai finito lo spazio» — senza niente da
// cancellare per fare posto, perche' cio' che occupava non era un file ma una
// prenotazione.
// ─────────────────────────────────────────────────────────────────────────────

const SPAZIO_LIB = leggi("../src/lib/server/spazio.ts");

test("lo spazio usato somma confermati E impegnati, come fa il tetto", () => {
  assert.match(SPAZIO_LIB, /usato: confermati \+ impegnati/);
  assert.match(SPAZIO_LIB, /FROM "user_file" WHERE "userId"/, "manca la fonte dei confermati");
  assert.match(SPAZIO_LIB, /"byte_prenotati" FROM "storage_utente"/, "manca la fonte degli impegnati");
});

test("la stessa somma la fa il tetto quando decide", () => {
  // ⚠️ Due numeri diversi per la stessa domanda sono peggio di un numero
  // sbagliato: quello sbagliato lo si corregge, questi si danno ragione a
  // vicenda e chi guarda non capisce chi credere.
  const logica = leggi("../src/features/storage/prenotazione-logica.ts");
  assert.match(logica, /opts\.utente\.byteConfermati \+ opts\.utente\.bytePrenotati/);
});

test("una riga di contatore assente vale ZERO impegnati, non un errore", () => {
  // E' normale per chi non ha mai scritto da quando c'e' il tetto.
  // ⚠️ Niente bandiera `s`: il typecheck la rifiuta con il bersaglio
  // configurato qui, e le prove girerebbero verdi lo stesso. Ci sono ricascato.
  assert.match(SPAZIO_LIB, /byte_prenotati \?\? 0\)/);
});

test("la rotta e il riquadro espongono la parte impegnata", () => {
  const rotta = leggi("../src/app/api/[[...route]]/spazio.ts");
  assert.match(rotta, /impegnati: d\.impegnati/);
  assert.match(rotta, /statoSpazio\(d\.usato/, "la barra usa ancora il numero vecchio");
  const card = leggi("../src/app/(dashboard)/account/spazio-card.tsx");
  assert.match(card, /data-testid="spazio-impegnati"/);
  assert.match(card, /non si possono\s*\n?\s*cancellare/,
    "non spiega che quei byte non si cancellano");
});

// ─────────────────────────────────────────────────────────────────────────────
// CHIUDERE LE SCRITTURE ACCENDEVA UN ROSSO (9/8)
//
// La sonda di salute chiama `scriviSonda`, che con le scritture chiuse lancia.
// L'eccezione finiva nel catch generico e il bollino diceva «storage guasto»
// mentre lo storage stava benissimo ed era chiuso apposta.
// ⚠️ Un rosso che compare quando fai la cosa giusta insegna a ignorare i rossi.
// ─────────────────────────────────────────────────────────────────────────────

const SALUTE2 = leggi("../src/lib/server/storage-health.ts");

test("un rifiuto del tetto NON diventa un guasto", () => {
  assert.match(SALUTE2, /bloccato\?\.name === "StorageBloccato"/);
  const i = SALUTE2.indexOf('bloccato?.name === "StorageBloccato"');
  const rametto = SALUTE2.slice(i, i + 900);
  assert.match(rametto, /ok: true/, "un rifiuto voluto resta rosso");
  assert.match(rametto, /sospesa: true/, "un verde senza «sospesa» si legge come round-trip riuscito");
});

test("il rifiuto si riconosce PRIMA del catch generico", () => {
  const i = SALUTE2.indexOf('bloccato?.name === "StorageBloccato"');
  const generico = SALUTE2.indexOf("error: e instanceof Error");
  assert.ok(i > 0 && generico > i, "il catch generico intercetta prima");
});

test("il motivo del rifiuto arriva a chi legge", () => {
  // «Chiuse dal pannello» e «tetto delle letture pieno» sono due cose diverse:
  // un messaggio unico farebbe cercare il difetto nel posto sbagliato.
  assert.match(SALUTE2, /Le scritture sono chiuse dal pannello/);
  assert.match(SALUTE2, /Il tetto ha sospeso l'operazione/);
});

// ─────────────────────────────────────────────────────────────────────────────
// RIAPRIRE CON PRENOTAZIONI VIVE (9/8)
//
// La misura del bucket comprende gli oggetti che ci sono ADESSO, compresi
// quelli di una prenotazione gia' atterrata. Ma quella prenotazione occupa
// anche `byte_prenotati`, che il comando non tocca: gli stessi byte contati
// DUE VOLTE. E quando il raccoglitore conferma la riga, il doppione si
// SEDIMENTA dentro `byte_confermati`, dove solo un'altra dichiarazione puo'
// toglierlo. Un errore che si consolida e' peggio di uno che si vede.
// ─────────────────────────────────────────────────────────────────────────────

const COMANDO2 = leggi("../src/lib/server/storage-tetto-comando.ts");

test("non si apre con prenotazioni vive", () => {
  const i = COMANDO2.indexOf("export const apriLeScritture");
  const corpo = COMANDO2.slice(i, COMANDO2.indexOf("\n};", i));
  assert.match(corpo, /"stato" IN \('prenotato','ambiguo'\)/);
  assert.match(corpo, /if \(quante > 0\)/);
  // ⚠️ Il controllo deve venire PRIMA della scrittura, o non serve a niente.
  assert.ok(
    corpo.indexOf("if (quante > 0)") < corpo.indexOf('"byte_confermati" = ${occupati}'),
    "conta le prenotazioni dopo aver gia' riscritto il contatore",
  );
});

test("il rifiuto dice quante sono e come uscirne", () => {
  const i = COMANDO2.indexOf("export const apriLeScritture");
  const corpo = COMANDO2.slice(i, COMANDO2.indexOf("\n};", i));
  assert.match(corpo, /prenotazioni ancora vive/);
  assert.match(corpo, /Libera prima le prenotazioni mai partite/);
});

test("se non si riesce a contarle, NON si apre", () => {
  // Aprire senza sapere e' esattamente cio' che questo comando esiste per
  // impedire: un catch che lasciasse passare sarebbe peggio del difetto.
  const i = COMANDO2.indexOf("export const apriLeScritture");
  const corpo = COMANDO2.slice(i, COMANDO2.indexOf("\n};", i));
  assert.match(corpo, /Non riesco a contare le prenotazioni vive/);
});
