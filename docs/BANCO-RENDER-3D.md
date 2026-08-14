# Banco di prova del preset «Render 3D» (voce 110)

> A che serve: accorgersi **prima delle persone** se il preset Render 3D
> peggiora, e mettere alla prova una proposta di miglioramento **senza averla
> già applicata**. Non serve a dire che il preset è bello.

## Il problema, in una riga

La generazione non è riproducibile: lo stesso testo può dare due immagini
diverse, quindi «mi sembra peggiorato» non è una misura e «mi sembra a posto»
nemmeno. Senza scene fisse, semi fissi e criteri fissi, un cambio di modello, di
fornitore, di passi o del suggerimento di stile può abbassare la qualità senza
che nessuno se ne accorga finché non lo dice un cliente.

## ⚠️ Il preset in produzione NON è stato toccato

`src/lib/image-prompt.ts` è esattamente quello di sempre: stesso suggerimento
3D (`3d render, soft studio lighting, subtle depth of field`), stessa
`buildImagePrompt`, stessi altri sei stili. La proposta di miglioramento vive
**solo dentro il banco** (`src/lib/banco-render-3d-proposta.ts`) come
**variante**, e ci resta finché due corse complete e un occhio umano non dicono
che è meglio.

Il motivo è la ragione stessa di questo strumento: cambiare la cosa e misurarla
nello stesso momento vuol dire non avere più il «prima» con cui confrontarsi.
Una prova automatica (`tests/render-3d-qualita.test.ts`) verifica a ogni corsa
che la produzione sia ancora intatta — e sa accorgersi di una tabella manomessa.

## I pezzi

| Pezzo | Dove | Che cosa garantisce |
| --- | --- | --- |
| La strada del banco | `src/lib/banco-render-3d-strada.ts` | Identità, indirizzo e traduzione della misura **derivati dal contratto canonico** `src/lib/fornitori-immagine.ts` (`SPACE`). Non duplica niente: importa. |
| Le scene e gli assi | `src/lib/banco-render-3d.ts` | Dieci scene bilingui versionate, sette criteri, semi dichiarati, differenze con la produzione, impronta degli assi. |
| La proposta in prova | `src/lib/banco-render-3d-proposta.ts` | La variante `proposta` e la sua subordinazione al testo. **Solo il 3D**, e solo dentro il banco. |
| La guardia sugli indirizzi | `src/lib/banco-render-3d-rete.ts` | **Il token non esce dall'origine della ricetta.** Vedi qui sotto. |
| Il verdetto su disco | `src/lib/banco-render-3d-archivio.ts` | Legge il CSV compilato, lo valida e scrive **atomicamente** `verdetto.json`. È l'unico posto da cui quel file nasce. |
| Le regole | `src/lib/banco-render-3d-esito.ts` | Quando una corsa è completa, come si legge un verdetto, quando due corse si possono confrontare. |
| Lo strumento | `scripts/banco-render-3d.ts` | Genera, misura, conserva, confronta. Si lancia a mano. |
| Le controprove | `tests/render-3d-qualita.test.ts` | Prove pure, tutte senza rete: ognuna dà alla guardia una copia sana **e** una guasta. Il numero non si scrive qui: si legge lanciandole. |

## Che cos'è questo banco rispetto alla produzione

⚠️ **Non è la rotta.** È una **variante seeded**: la stessa ricetta, resa
ripetibile. Le differenze sono dichiarate una per una in
`DIFFERENZE_CON_LA_PRODUZIONE` e finiscono dentro ogni manifesto — chi legge una
corsa non deve dedurle:

- il banco manda un **seme**, la rotta no (è la differenza che dà il nome);
- il banco chiama una strada sola per volta e la scrive; la rotta prova il
  fornitore ufficiale e ripiega sullo Space;
- niente limiti a raffica, niente quota per piano, niente interruttore;
- niente conservazione nello spazio del Pro, nessun `data:` URL;
- la misura sbagliata viene **annotata e contata** — distinguendo forma diversa
  da taglia diversa — invece che risposta con 422.

## ⚠️ Il token non esce dall'origine della ricetta

Lo Space risponde con un flusso in cui c'è **un indirizzo scelto da lui**. La
prima stesura del banco ci faceva un `fetch` con dentro
`Authorization: Bearer <HF_TOKEN>`: bastava una risposta manomessa perché il
nostro token finisse su un host qualsiasi.

Adesso ogni indirizzo passa da `banco-render-3d-rete.ts`, che accetta **solo
l'origine esatta** della ricetta — protocollo, host e porta identici — rifiuta
gli indirizzi con le credenziali dentro, rifiuta gli schemi che non sono web,
codifica i percorsi pezzo per pezzo e ricontrolla l'indirizzo costruito. Fuori
da quell'origine non si omette il token: **non si scarica affatto**, perché un
file che arriva da un host sconosciuto non è nemmeno una misura utile. E i
redirect sono rifiutati (`redirect: "error"`): seguirli vorrebbe dire finire su
un'origine che nessuno ha controllato.

## Una corsa, una strada

⚠️ **La strada è una sola, ed è lo Space: non si sceglie.** Non esiste nessuna
opzione `--strada`, e non è una svista — è la verità dello strumento. Entra
comunque negli **assi** e nel manifesto, insieme al provider e alle revisioni,
perché due corse fatte su motori diversi non sono confrontabili.

E **niente ripiego per singola immagine**: se la strada cade, quell'immagine
manca e la corsa non è completa. Una corsa metà Space e metà fornitore
attribuirebbe al preset una differenza che è del motore.

## Completa, e baseline: due cose diverse

- **completa** = ha prodotto e misurato tutte le immagini attese, e ognuna ha
  **esattamente i pixel chiesti** (`confrontaMisure` → `esatta`);
- **baseline** = completa **e** ogni immagine ha il seme confermato dal
  fornitore.

Perché una corsa sia una baseline servono **tre** cose insieme: che sia
completa, che ogni immagine abbia il seme confermato, e che **le revisioni di
modello e Space siano state lette davvero**. Senza le revisioni non si sa nemmeno
che cosa si è misurato, e fra due mesi non lo saprà nessuno.

⚠️ Il conto si fa **quando si scrive**, non quando si rilegge: `esitoDaManifesto`
riceve righe e assi — gli stessi dati che finiscono nel manifesto — e decide che
cosa si stampa e dove va la cartella. Prima il conto guardava solo le righe: una
corsa senza revisioni veniva scritta `baseline: true` e spostata fra le corse
buone, e la smentita arrivava soltanto a chi la rileggeva. Alla rilettura il
conto **si rifà**, e un manifesto ritoccato a mano muore lì.

`--consenti-parziale` tocca soltanto il codice di uscita: `completa` e
`baseline` restano quello che sono. E `--varianti` rifiuta una corsa che non è
baseline: i numeri base/proposta non direbbero niente.

## ⚠️ Il banco usa il contratto canonico, e non ne tiene una copia

Una versione precedente di questo lavoro estraeva modello, passi e Space in un
modulo condiviso e lo faceva importare **anche alla rotta**. Sembrava la mossa
giusta — «un posto solo» — ed era la premessa di una sovrascrittura silenziosa:
il banco è nato su `9503c276`, la produzione è arrivata a `887e1797`, e in
mezzo c'è la voce 106. Su quel main la rotta **non chiede più** la misura con
`width`/`height` generici e non usa più il fornitore «auto»: nomina il
fornitore (`FAL.id`), usa il suo modello (`FAL.modello`) e scrive la misura
nella sua lingua (`FAL.misuraIn(size)`), con il registro e l'osservatore che ne
sono nati. Portare il file vecchio sopra quello nuovo li avrebbe cancellati.

Quindi il banco **importa** `SPACE` da `@/lib/fornitori-immagine` e ne deriva
tutto: l'identità con cui si presenta nel manifesto (`SPACE.id`), l'indirizzo di
base (costruito da `SPACE.modello`, che è l'host) e la traduzione della misura
(`SPACE.misuraIn(size)`, che se torna `null` ferma la corsa **prima** di
spendere). Non c'è nessuna copia di quei valori.

⚠️ **`src/lib/fornitori-immagine.ts` in questo ramo è un duplicato canonico da
omettere nel trapianto**: è byte identico a quello di `887e1797`, sta qui solo
perché il ramo è nato su una base che non ce l'aveva, e quando il lavoro andrà
sul main corrente **non si porta dietro** — c'è già, ed è lo stesso file. Lo
dice `ISOLAMENTO.duplicatoDaOmettere`, e una prova lo pretende.

Il file del contratto è arrivato in questo ramo **verbatim** da `887e1797` — non
riscritto: `ISOLAMENTO` in `banco-render-3d-strada.ts` dice il commit di base
del banco, il commit da cui viene il contratto e come si integra. Quando il ramo
sarà portato su quel main, quel file sparisce dal confronto perché è identico.

**`FAL` non compare**, ed è voluto: la strada del fornitore è stata eliminata dal
banco, quindi il suo contratto qui non serve e nominarlo darebbe l'idea che il
banco lo eserciti. La rotta di produzione **non è toccata**, e una prova verifica
che non nomini niente del banco.

## ⚠️ La strada del fornitore è spenta

Il banco gira **soltanto sullo Space**, e la strada del fornitore è stata
eliminata: quella di produzione passa da `FAL`, con `image_size` e non con
`width`/`height`, e riprodurla qui a metà vorrebbe dire misurare un prodotto
che non esiste. `validaAssi` la rifiuta, e una prova lo verifica. Tornerà
quando avrà senso esercitarla davvero, importando `FAL` dallo stesso
contratto — mai riscrivendone i parametri.

## Come si lancia

```bash
npx tsx scripts/banco-render-3d.ts
```

È la **corsa pilota**: italiano, un seme, base + proposta = **20 immagini**.

⚠️ Non c'è nessuna voce in `package.json`, ed è voluto: il banco non è un
cancello e non entra nei comandi del progetto. Si lancia a mano, quando si
tocca il preset, il modello, i passi o il fornitore.

```bash
npx tsx scripts/banco-render-3d.ts --semi 3
```

La corsa italiana vera: **60 immagini**.

```bash
npx tsx scripts/banco-render-3d.ts --lingue it,en --semi 3
```

Aggiunge la diagnosi inglese: **120 immagini**. Serve a rispondere a una domanda
diversa — «è venuta male perché il preset è debole o perché l'italiano non è
stato capito?» — che è la voce **107**, non questa.

Altri comandi: `--secco` (nessuna rete), `--scena <id>`, `--consenti-parziale`,
`--consolida <corsa>`, `--confronta <prima> <dopo>`, `--varianti <corsa>`.

## ⚠️ Quanto costa davvero la revisione umana

Il numero va detto prima, non scoperto dopo. Una persona guarda **sei criteri
per ogni immagine**:

| Corsa | Immagini | Decisioni umane |
| --- | --- | --- |
| Pilota (it, 1 seme, base + proposta) | 20 | **120** |
| Italiana (it, 3 semi, base + proposta) | 60 | **360** |
| Con la diagnosi inglese (it+en, 3 semi) | 120 | **720** |

Non sono «20 giudizi»: sono **20 immagini × 6 criteri = 120 decisioni**, e la
stessa moltiplicazione vale per le altre due righe. Per questo la fase
obbligatoria della voce 110 è **il pilota in italiano**, e le altre si fanno
solo se il pilota dice qualcosa.

## Che cosa esce, e che cosa entra nel repository

Una corsa scrive `manifesto.json`, `verdetto.csv`, `verdetto.json`,
`revisione.html` e le immagini.

⚠️ Del file scaricato il manifesto conserva **origine e percorso soltanto**:
niente query, niente frammento, niente credenziali. Un indirizzo di uno Space
può portarsi dietro una firma, e il manifesto è la parte che si committa e si
manda in giro a farsi rileggere.

⚠️ **Dove finisce, lo decide l'esito, non chi la lancia:**

| Corsa | Cartella | In git? |
| --- | --- | --- |
| a secco | `banco/secco/` | mai (ignorata per intero) |
| incompleta | `banco/parziali/` | mai (ignorata per intero) |
| completa | `banco/corse/` | sì, **senza le immagini** |

La corsa scrive sempre prima in una cartella ignorata e si sposta in
`banco/corse/` solo se è completa. Il nome della cartella arriva ai
**millisecondi** e la creazione è **esclusiva**: due corse lanciate nello
stesso minuto non possono più finire nella stessa cartella, che era il modo
più facile di cancellare un verdetto già compilato. Così «nel repository ci sono solo corse vere»
smette di essere una raccomandazione e diventa una proprietà.

Di una corsa completa si committano `manifesto.json` e i due verdetti: pochi
kilobyte, e sono l'unica cosa che fra sei mesi permette di dire «allora era
così». Le immagini no: pesano e si rigenerano.

## Quando una corsa è **completa**

Solo se ha prodotto **e misurato** tutte le immagini che si era proposta, e se
ognuna ha **esattamente i pixel chiesti**. Una sola mancante, una sola
illeggibile, una sola con la **forma** diversa o una sola con la **taglia**
diversa — anche a forma identica — e la corsa è rossa.

`--consenti-parziale` non la rende verde: la lascia passare **dicendo che è
parziale**. Il campo `completa: false` resta, e da quel momento quella corsa
**non può fare da baseline né entrare in un confronto**.

## Il verdetto: una cella per immagine e per criterio

`verdetto.csv` ha una riga per **scena × lingua × variante × seme × criterio**,
con intestazione fissa e valori solo `si` o `no`. Il lettore è rigido di
proposito: intestazione esatta, stesse chiavi nello stesso ordine, niente
virgole nelle note. Un lettore tollerante accetterebbe un file a metà, e il
confronto lo userebbe come se fosse intero.

Il CSV serve a una persona per **scrivere**; `verdetto.json` è la forma canonica
che la macchina **confronta**. Una cella vuota non è un «sì»: è «nessuno ha
guardato», e il confronto si rifiuta di procedere.

## I criteri, e chi giudica

Sei li giudica una persona. Uno lo misura la macchina. **Non ce ne sono altri**,
e nessuno dei sei diventa automatico finché qualcuno non costruisce un giudizio
visivo vero.

| Criterio | Giudice | La domanda |
| --- | --- | --- |
| Geometria | persona | Le forme reggono, senza pezzi fusi, doppi o impossibili? |
| Materiali | persona | I materiali si riconoscono (ceramica, vetro, metallo, tessuto, legno)? |
| Luce | persona | La luce è coerente e viene da dove dice il testo? |
| Profondità | persona | Si distinguono primo piano, mezzo e fondo? |
| Fedeltà al soggetto | persona | Ci sono **tutte** le ancore della scena? |
| Proporzioni del soggetto | persona | Le parti stanno fra loro nella misura giusta? |
| Misure dell'immagine | **macchina** | Il file ha **esattamente i pixel** che erano stati chiesti? (`esatta`, oppure `forma-diversa` / `taglia-diversa`) |

Le **ancore** rendono ripetibile il giudizio di fedeltà: ogni scena porta
scritte le cose che devono esserci (il coperchio staccato, le due mani
sull'impasto, la finestra a sinistra). Non si chiede «è fedele?», si spunta un
elenco.

## ⚠️ I pixel chiesti, sì o no

Il criterio automatico non guarda la **forma**, guarda i **pixel**, e usa
`confrontaMisure()` — la stessa funzione della rotta. La sola forma lasciava
passare due cose che nessuno vuole: «Cartolina 4:3» chiesta 1184 × 896 e
ricevuta 1024 × 768 (scarto 0,90 %, dentro la tolleranza, e circa il **26 % di
pixel in meno**) e 592 × 448, la metà esatta, con scarto **zero**.

Gli esiti negativi restano **due**, perché sono due fatti diversi:
`forma-diversa` (il fornitore ha ignorato la richiesta) e `taglia-diversa`
(l'ha capita e ha consegnato un'altra misura). Il manifesto li registra
separati, con la frase di rifiuto della rotta, e una corsa con anche una sola
immagine non esatta **non è completa**.

## Il verdetto su disco: un passo solo, e atomico

`verdetto.json` esce dalla corsa **vuoto di giudizi umani**, ed è giusto:
nessuno ha ancora guardato niente. Diventa la forma canonica soltanto dopo:

```bash
npx tsx scripts/banco-render-3d.ts --consolida banco/corse/<corsa>
```

che legge `verdetto.csv`, lo valida contro gli assi **registrati** nel
manifesto e — se e solo se è completo — riscrive il JSON con una scrittura
atomica (file temporaneo e `rename`). Se manca anche **una sola cella** — umana
o della macchina — non scrive niente: il JSON vecchio resta dov'è, vecchio e
riconoscibile. Una cella di misura vuota non è «non ancora guardata»: vuol dire
che quell'immagine non è stata misurata, cioè che la corsa ha un buco.

⚠️ `--confronta` e `--varianti` **non leggono più** il JSON così com'è: lo
fanno riscrivere e leggono quello. Un verdetto dimenticato sul disco non può
più entrare in un confronto — ed è il difetto che c'era prima, quando il file
canonico restava con 120 celle vuote mentre il CSV era pieno.

## Gli assi, e perché un confronto si rifiuta

Una corsa attraversa scene × lingue × semi × varianti, con una ricetta, una
provenienza (strada, provider, revisione del modello e dello Space) e una
versione. Tutto questo insieme sono gli **assi**, e `improntaAssi()` è il numero
che li riassume — dentro ci sono anche l'insidia di ogni scena, le domande e i
giudici dei criteri, e **il testo esatto di ogni variante** — più titolo e come-si-guarda di ogni
criterio, che sono le parole lette da chi giudica. L'impronta è un **SHA-256**
intero: serve a impedire un confronto sbagliato, e una collisione lì non
darebbe un errore ma un confronto che sembra legittimo.

`--confronta` rilegge gli assi **registrati nel manifesto** — non li ricostruisce
dai valori di oggi — e ricalcola l'impronta per accorgersi di un manifesto
modificato a mano. Si rifiuta se le impronte non coincidono, se una delle due
corse non è completa o non è una baseline, se manca un verdetto o se una cella
è vuota. In tutti questi
casi la risposta giusta è fermarsi, non stimare.

Il confronto **fallisce** (uscita 1) su qualunque criterio che passa da `si` a
`no`. Da `no` a `si` è una miglioria.

## Base contro proposta

`--varianti <corsa>` stampa la tabella base/proposta criterio per criterio,
dentro la **stessa** corsa: stessi semi, stessa ricetta, stesso giorno. Non è un
cancello e non decide niente: la decisione se adottare la proposta la prende una
persona guardando quei numeri e le immagini.

⚠️ Ma **rifiuta un giudizio incompleto**, come il confronto: prima, con 120
celle vuote, stampava `base=0 / proposta=0` come se fosse un risultato — cioè il
peggior modo di dire «non lo so».

## Quando la qualità si può dichiarare chiusa

Mai per il fatto che il banco è girato. Serve, nell'ordine:

1. un `HF_TOKEN` (senza, la quota di GPU gratuita è dell'indirizzo di rete e si
   esaurisce dopo pochissime immagini);
2. una corsa pilota **completa**;
3. `verdetto.csv` compilato — 120 decisioni;
4. la tabella base/proposta letta da una persona;
5. se la proposta convince, la corsa a tre semi e **poi** la decisione se
   toccare il preset in produzione.

Finché il punto 3 non esiste, la risposta onesta è **«non collaudato»**, e la
voce 110 resta parziale.

## Il seme, e perché conta

Misurato il 13/8/2026: lo Space ufficiale accetta `randomize_seed = false` e
restituisce il seme ricevuto. Con il seme fisso, due corse dello stesso banco
sono confrontabili davvero. Il manifesto conserva sia il seme chiesto sia quello
restituito: se un giorno il fornitore smettesse di rispettarlo, si vedrebbe lì
invece di produrre confronti falsi.

⚠️ La rotta di produzione **non** manda un seme: lo manda solo il banco, ed è la
prima delle differenze dichiarate. Cambiare anche la produzione sarebbe una
decisione di prodotto (le immagini diventerebbero ripetibili a parità di testo)
e non si prende dentro questa voce.
