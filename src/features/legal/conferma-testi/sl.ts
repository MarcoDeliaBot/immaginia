import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// SLOVENO — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 4 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · Vikanje povsod. V slovenščini je tikanje neznane odrasle stranke v pogodbenem dokumentu nenavadno, čeprav ga nekateri digitalni izdelki uporabljajo. Če Immaginia vztraja pri tikanju izvirnika, je treba spremeniti vse glagolske oblike (npr. »Preverite« → »Preveri«, »Sprejeli ste« → »Sprejel(-a) si«) 
//  · ordine.pulsante: uporabljena je formulacija iz slovenskega besedila direktive 2011/83/EU in ZVPot-1, torej samostalniška »Naročilo z obveznostjo plačila«. V praksi je pogosta tudi glagolska različica »Naroči z obveznostjo plačila« / »Naročite z obveznostjo plačila«; samostalniška je tista, ki je izr
//  · s6*: uporabljeno je uradno slovensko besedilo vzorčnega odstopnega obrazca (Priloga I, del B). V uradnem besedilu je izjava dvojna — »od pogodbe o prodaji naslednjega blaga (*)/opravljanju naslednje storitve (*)« —, tu je ohranjena samo storitvena veja, ker Immaginia ne prodaja blaga. Če revizor žel
//  · s8: za »garanzia legale di conformità« je uporabljeno »zakonsko jamstvo za skladnost« (izrazje ZVPot-1 in direktiv 2019/770-771), ne »zakonska garancija«: v slovenščini se »garancija« veže na prostovoljno garancijo za brezhibno delovanje. Italijanska navedba »členov 135-octies in naslednjih zakonika
//  · s7TerminiAltraLingua: {lingua} je postavljen v oklepaj za besedo »datoteka«, ker slovenščina za »v {lingua}« zahteva mestnik (»v slovenščini«), ime jezika iz spremenljivke pa bo skoraj zagotovo v imenovalniku. Če aplikacija zna vstaviti mestniško obliko, se lahko vrne k »… kot besedilna datoteka v {
//  · car* (carSpazio, carAi, carBrand, carMusica): pri {valore} je uporabljen rodilnik množine (»operacij«, »kompletov«, »posnetkov«), kar je standardna rešitev, ko števila ob prevajanju ne poznamo, vendar je slovnično pravilna samo za 5 in več. Pri vrednostih 1–4 (verjetno prav pri kompletih blagovne zn
// ───────────────────────────────────────────────────────────────────────────
export const sl: TestiConferma = {
  oggetto: "Potrditev naročila — {piano}, {periodo} naročnina",
  periodoMensile: "mesečna",
  periodoAnnuale: "letna",
  titolo: "Vaše naročilo je potrjeno",
  salutoCon: "Pozdravljeni, {nome},",
  salutoSenza: "Pozdravljeni,",
  intro: "{saluto} hvala. Spodaj je potrditev pogodbe, ki ste jo pravkar sklenili. Shranite jo: vsebuje podatke, ki vam jih moramo po zakonu dati v obliki, ki jo lahko kadar koli znova preberete, Pogoji uporabe storitve, ki ste jih sprejeli, pa so priloženi temu sporočilu.",
  pulsante: "Odprite Immaginia",
  piede: "To sporočilo prejemate, ker ste kupili naročnino za storitev Immaginia: gre za potrditev vašega naročila, ne za reklamno sporočilo. V prilogi so Pogoji uporabe storitve v različici, ki ste jo sprejeli.",
  s1Titolo: "Kaj ste kupili",
  s1Cosa: "{piano}, {periodo} naročnina.",
  s1Descrizione: "Immaginia je grafični urejevalnik, ki deluje v brskalniku. Paket {livello} vključuje: {caratteristiche}.",
  carSpazio: "{valore} prostora za vaše projekte",
  carAi: "{valore} operacij umetne inteligence na mesec",
  carBrand: "{valore} kompletov blagovne znamke",
  carMusica: "{valore} glasbenih posnetkov na mesec",
  s2Titolo: "Koliko stane",
  s2Prezzo: "{importo} € {perPeriodo}, z vključenim DDV. Dodatnih stroškov ni.",
  perPeriodoMensile: "na mesec",
  perPeriodoAnnuale: "na leto",
  s2OggiZero: "Danes vam nismo zaračunali ničesar: uporabljate mesece, ki ste jih prislužili z nagradami. Zgornja cena je tista, ki jo boste plačali, ko se ti meseci iztečejo.",
  s2OggiMeno: "Danes smo vam zaračunali {importo} €, ker ste uporabili popust. Zgornja cena je cena iz pogodbe.",
  s2Rincaro: "Po dvanajstih mesecih cena podaljšanja postane {importo} € {perPeriodo}. To vam povemo že zdaj, ker je del pogodbe: ne gre za podražitev, o kateri bi odločili pozneje.",
  s2Primi500: "Ste med prvimi 500 strankami: ta cena ostane vaša tudi ob podaljšanjih, dokler naročnine ne prekinete.",
  s3Titolo: "Kdaj se začne in kako ste plačali",
  s3Data: "Naročilo z dne {data}.",
  s3Pagamento: "Plačali ste s kartico ali s storitvijo PayPal prek ponudnika Stripe, ki plačilo izvede za nas: podatki o vaši kartici ne gredo skozi naše strežnike.",
  s3Attivo: "Storitev je aktivna takoj: prijavite se lahko in uporabljate vse funkcije svojega paketa, brž ko prejmete to sporočilo.",
  s3Rinnovo: "Naslednje podaljšanje je predvideno za {data}.",
  s4Titolo: "Trajanje, podaljšanje in odpoved",
  s4DurataMensile: "Pogodba traja en mesec in se samodejno podaljša vsak mesec, dokler je ne odpoveste.",
  s4DurataAnnuale: "Pogodba traja eno leto in se samodejno podaljša vsako leto, dokler je ne odpoveste.",
  s4NessunVincolo: "Minimalnega trajanja ni: na nobeno obdobje niste vezani.",
  s4Disdetta: "Naročnino lahko odpoveste kadar koli v nastavitvah svojega računa ({url}), z enim klikom in brez pojasnjevanja razlogov. Odpoved začne veljati ob koncu obdobja, ki ste ga že plačali: do takrat lahko še naprej uporabljate vse.",
  s5Titolo: "Vaša pravica do odstopa od pogodbe",
  s5Diritto: "Če kupujete kot potrošnik, imate od sklenitve pogodbe 14 dni časa, da si premislite, in vam ni treba navesti nobenega razloga.",
  s5Come: "Za uveljavitev zadostuje vaša izrecna izjava: pišite na {email}, preden se izteče rok 14 dni. Poseben obrazec ni potreben — dovolj je katera koli poved, iz katere je razvidno, da želite odstopiti od pogodbe.",
  s5Rimborso: "Denar vam vrnemo v 14 dneh od vašega obvestila, z istim plačilnim sredstvom, ki ste ga uporabili, in brez kakršnih koli stroškov za vas.",
  s5ConSpunta: "Zahtevali ste, da storitev aktiviramo takoj, še pred iztekom 14 dni. Če v tem času odstopite od pogodbe, vam zaračunamo samo sorazmerni delež za dneve, ko ste storitev imeli, izračunan glede na celotno dogovorjeno ceno: ostalo vam vrnemo.",
  s5SenzaSpunta: "Niste zahtevali, da storitev aktiviramo pred iztekom 14 dni. Aktivirali smo jo vseeno, ker se nam zdi narobe, da bi po plačilu čakali dva tedna — posledica pa je v vašo korist: če odstopite od pogodbe v 14 dneh, vam vrnemo celoten znesek in ne zadržimo ničesar za dneve, ki ste jih izkoristili.",
  s5Continuativo: "Naša storitev je trajajoča digitalna storitev, ne datoteka, ki se prenese enkrat: pravica do odstopa od pogodbe ne ugasne zato, ker je storitev že aktivna.",
  s6Titolo: "Vzorčni odstopni obrazec",
  s6Avvertenza: "(izpolnite in pošljite ta obrazec le, če želite odstopiti od pogodbe)",
  s6Destinatario: "Za: {venditore}",
  s6Dichiarazione: "Obveščam/obveščamo (*), da odstopam/odstopamo (*) od pogodbe o opravljanju naslednje storitve:",
  s6Ordinato: "Naročeno dne (*)/prejeto dne (*):",
  s6Nome: "Ime potrošnika(-ov):",
  s6Indirizzo: "Naslov potrošnika(-ov):",
  s6Firma: "Podpis potrošnika(-ov) (samo če se ta obrazec pošlje na papirju):",
  s6Data: "Datum:",
  s6Nota: "(*) Neustrezno črtajte.",
  s7Titolo: "Kaj ste potrdili in kdaj",
  s7Spunta1: "Dne {data} ste označili: »{spunta}«",
  s7Spunta2Si: "Označili ste tudi: »{spunta}«",
  s7Spunta2No: "Zahteve za takojšnjo aktivacijo niste označili: polje je bilo prazno in pustili ste ga praznega.",
  s7Termini: "Sprejeli ste Pogoje uporabe storitve, različica {versione}. Priloženi so temu sporočilu kot besedilna datoteka: shranite jih skupaj s sporočilom, saj je to različica, ki velja za vašo pogodbo.",
  s7TerminiAltraLingua: "Sprejeli ste Pogoje uporabe storitve, različica {versione}. Priloženi so temu sporočilu kot besedilna datoteka ({lingua}): pogodba obstaja samo v italijanščini in angleščini, veljavna pa je italijanska različica. Če potrebujete pojasnilo v svojem jeziku, nam pišite in vam ga damo.",
  s8Titolo: "Zakonsko jamstvo za skladnost",
  s8Garanzia: "Kot pri vsaki digitalni storitvi, ki se proda potrošniku, imate pravico do zakonskega jamstva za skladnost iz členov 135-octies in naslednjih italijanskega zakonika Codice del Consumo: če storitev ne deluje, kot je obljubljeno, lahko od nas zahtevate, da jo popravimo, in če nam to ne uspe, dobite znižanje cene ali prenehanje pogodbe z vračilom za neizkoriščeni del.",
  s8Aggiornamenti: "Posodobitve, ki so potrebne, da storitev ostane skladna, so vključene v ceno, in to ves čas trajanja naročnine.",
  s9Titolo: "Kako deluje in s čim",
  s9Browser: "Immaginia deluje v posodobljenem brskalniku (Chrome, Edge, Firefox ali Safari), na računalniku, tablici in telefonu: ničesar ni treba namestiti in poseben operacijski sistem ni potreben.",
  s9Export: "Svoje projekte lahko izvozite v PNG, JPG, WebP, SVG in PDF ter shranite delovno datoteko in jo pozneje spet naložite. Na izvoze v vašem paketu ne dodajamo vodnih žigov in prenosa ne omejujemo.",
  s9Fine: "Če nekoč odpoveste naročnino ali preidete na brezplačni paket, vaši projekti ostanejo vaši: vedno jih lahko odprete, urejate in prenesete. Spet začnejo veljati omejitve brezplačnega paketa, vendar ničesar ne zaklenemo.",
  s10Titolo: "Pritožbe in podpora",
  s10Reclami: "Za vsako težavo ali pritožbo pišite na {email} ali oddajte zahtevo na {url}. Odgovorimo v dveh delovnih dneh.",
  s10Indirizzo: "Naslov za pisne pritožbe je isti kot naslov sedeža: {indirizzo}.",
  s11Titolo: "Kdo vam je prodal storitev",
  s11Societa: "{riga}.",
  s11Contatti: "Elektronska pošta: {email}. Koda prejemnika za elektronski račun: {sdi}.",
};
