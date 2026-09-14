# ARRESTO 183 — /prezzi parla la lingua giusta: l'elenco delle righe che approva Marco

**Data:** 14 settembre 2026 · **Ramo:** `claude/prezzi-lingua-giusta` (base `12c48a1b` = origin/main)
**Esito:** **ARRESTO alla condizione scritta nella lettera** — «se un testo di
`/prezzi` contiene condizioni legali o commerciali (rimborsi, vincoli,
durate), non tradurlo: elencarlo e fermarsi. Quelle righe le approva Marco.»

La condizione **scatta, ed è il cuore della pagina**: `/prezzi` non è una
pagina di contenuti con qualche prezzo dentro — è una pagina di condizioni
commerciali con dentro i contenuti. Le righe qui sotto sono quelle che il
generatore di bozze metterebbe in 34 lingue non rileggerebbe nessuno: un
«rinnovo dal secondo anno» tradotto a macchina in croato è una promessa
commerciale che nessuno ha fatta.

Zero righe di codice consegnate: questo elenco è il lavoro della lettera.
L'estrazione resta da fare **dopo** l'approvazione riga per riga (o
dell'elenco delle righe escluse).

---

## 1. Le righe con condizioni legali o commerciali (NON tradotte, da approvare)

### Condizioni di rinnovo, durata e vincolo di permanenza

| # | Dove (page.tsx) | La riga (testo italiano attuale) | Perché rientra |
|---|---|---|---|
| 1 | Pro, `.pz-dopo` (~460-466) | «**Rinnovo dal secondo anno:** X € all'anno (Y € al mese).» | rinnovo + durata |
| 2 | Pro, `.pz-dopo` con promo (~453-459) | «Questo prezzo **resta il tuo** a ogni rinnovo, finché non interrompi. Dopo i primi 500 posti si entra a X € al mese.» | vincolo di permanenza + durata + prezzo post-promo |
| 3 | Ultra, `.pz-dopo` (~528-531) | «Nessun aumento programmato: l'Ultra costa così anche al rinnovo.» | impegno di prezzo nel tempo |
| 4 | Selettore, `.yr` del componente Prezzo (~217-229) | «Equivale a X € al mese. Mese per mese costa Y €.» / «Oppure Y € all'anno, e paghi X € al mese **solo se resti mese per mese**.» | condizione di addebito e vincolo |
| 5 | Fascia beta (~320-324) | «Questi sono i prezzi dal lancio: oggi non si può comprare nulla e non serve la carta.» | impegno commerciale sui prezzi |
| 6 | CTA Pro, `.pz-dopo` (~504-507) | «Ti iscrivi alla beta: nessun addebito, nessuna carta.» | condizione di non-addebito |
| 7 | CTA Ultra (~577-579) | «L'Ultra **non è ancora in vendita**. Durante la beta le funzioni sono già incluse gratis.» | disponibilità commerciale |

### Disdetta, fiscalità, fatturazione

| # | Dove | La riga | Perché rientra |
|---|---|---|---|
| 8 | Garanzie (GARANZIE, ~995-998) | «Prezzi IVA inclusa. Quello che vedi è quello che paghi — niente sorprese alla cassa.» | dichiarazione fiscale |
| 9 | Garanzie (~1000-1003) | «Si disdice quando vuoi. Un clic dalle impostazioni, senza scrivere a nessuno e senza spiegare perché.» | condizioni di recesso |
| 10 | Garanzie (~1004-1009) | «I progetti restano tuoi. Anche senza abbonamento puoi aprirli, modificarli e scaricarli: non si chiudono a chiave.» | diritto post-recesso |
| 11 | FAQ «I prezzi sono IVA inclusa?» (~1070-1072) | «Sì. Quello scritto qui sopra è quello che paghi: non ci sono importi che compaiono solo alla cassa.» | dichiarazione fiscale |
| 12 | FAQ «Serve la partita IVA per la fattura?» (~1073-1076) | «La ricevuta arriva per email a chiunque; se inserisci i dati fiscali riceverai una fattura intestata, ma non è obbligatorio per abbonarsi.» | fatturazione (legale) |

### Passaggio fra piani e meccaniche di pagamento

| # | Dove | La riga | Perché rientra |
|---|---|---|---|
| 13 | FAQ «Posso passare da Pro a Ultra, o tornare indietro?» (~1066-1068) | «Passando a un piano superiore paghi solo la differenza per i giorni che restano; tornando indietro il cambio ha effetto dal rinnovo successivo, senza perdere i giorni già pagati.» | vincolo di cambio piano + rinnovo + proporzionalità |
| 14 | FAQ «Che differenza c'è fra pagare al mese e all'anno?» (~1062-1064) | «Solo il prezzo e la frequenza dell'addebito… l'annuale costa meno perché si paga una volta sola, e la differenza è di due mesi.» | condizioni di addebito |
| 15 | Sezione «Porta un amico» (~746-750) | «quando chi lo usa paga la sua prima mensilità, tu ricevi **un mese di Pro gratis**. Alla mensilità incassata e non alla registrazione, così nessuno può fabbricarsi mesi da solo.» | condizioni del premio referral (durata + requisito di pagamento) |
| 16 | Sezione «Hai un codice sconto?» (~731-735) | «Si inserisce alla cassa, prima di pagare: lo sconto compare nel totale, e vedi quanto paghi davvero prima di confermare.» | meccanica di pagamento |
| 17 | FAQ «Il piano gratuito scade?» (~1054-1056) | «Non è una prova di quattordici giorni… Puoi restarci per sempre, e non ti chiediamo la carta nemmeno per iscriverti.» | impegno di durata |
| 18 | FAQ «Perché oggi non riesco a pagare?» (~1078-1080) | «i pagamenti non sono ancora accesi… Questi prezzi dicono quanto costerà, non quanto costa oggi.» | disponibilità commerciale |
| 19 | Contrassegno Pro (~420) e testo derivato | «Consigliato» / «Il più scelto» (il secondo autorizzato solo da Marco con i dati) | affermazione commerciale sui clienti |
| 20 | Pill «In arrivo — non ancora acquistabile» / «Promozione finita: 500 posti esauriti» (~429-440) | disponibilità e scarsità commerciali | affermazioni di vendita |

## 2. Le righe che NON rientrano (traducibili quando la lettera riparte)

- **Titolo, lead, eyebrow, finale**: «L'editor è gratis. Per sempre, davvero.»,
  il lead delle quattro cose incluse, «Si comincia dal piano gratuito», «Non
  serve la carta, e non c'è una prova che scade» — sono promesse di valore,
  non condizioni. (⚠️ borderline: «per sempre» è un impegno di durata — decide
  Marco se entra.)
- **I punti dei piani** (PUNTI_GRATIS/PRO/ULTRA): elenchi di funzioni con le
  quote di `listino.ts` come segnaposto — traducibili.
- **Il confronto fra piani** (GRUPPI_CONFRONTO): le etichette delle righe e i
  gruppi — traducibili; i valori di `QUOTE` restano segnaposto al render.
- **Il confronto con Canva**: le etichette (Immaginia Pro / Canva Pro /
  Canva Business) e il testo del vantaggio — traducibili, ⚠️ eccetto
  «Listino Canva verificato il 9 agosto 2026» (una data di verifica è una
  dichiarazione di accuratezza: decide Marco).
- **Le schermate tecniche**: «Annuale/Mensile», «per sempre», «all'anno/al
  mese» come unità — traducibili (unità, non condizioni).

## 3. Perché ci si ferma qui e non si traduce «a parte»

Le 20 righe sopra non sono annotazioni ai margini: sono **il corpo della
pagina** — le tre garanzie sono tutte condizioni, cinque FAQ su sette sono
condizioni, e le condizioni del Pro (rinnovo, post-promo) sono la cosa che la
pagina dice di più in alto. Tradurre «il resto» prima dell'approvazione
consegnerebbe una pagina mezza tradotta dove le condizioni restano in italiano
in 36 lingue — l'hreflang continuerebbe a mentire, solo con più parole
straniere intorno. La sequenza onesta è: Marco approva (o riscrive) le righe
della sezione 1 → l'estrazione porta TUTTO nella forma piatta delle altre
pagine → il generatore fa le bozze → revisione umana.

## 4. Cosa serve per ripartire (mezzo giorno di lavoro, pronto)

L'analisi è fatta: la forma è quella di `landing-contenuti.ts`
(`prezzi.meta.title`, `prezzi.h1`, `prezzi.punti.gratis: string[]`,
`prezzi.faq.domande/risposte` come liste parallele — FAQ già a coppie
parallele nel sorgente), i numeri restano segnaposto (`{proMese}`, `{proAnno}`,
`{n}` — già calcolati al render in `page.tsx`), l'ingresso è
`PAGINE_LOCALIZZATE += "prezzi"` (il canicoletto di `percorso-lingua.ts` e
`sitemap.ts`), e il generatore è lo stesso (`traduci-roadmap.mjs --modulo`).
La pagina ha già un gancio di contenuti editoriali (`contenutoPubblicatoDiPagina`
+ `riscrittura`, righe 170 e 281-292) con cui l'estrazione deve convivere.
