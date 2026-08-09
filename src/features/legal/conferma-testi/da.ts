import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// DANESE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 1 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · `ordine.pulsante`: jeg bruger den ordrette formulering fra art. 8, stk. 2 (»ordre med betalingsforpligtelse«), som den lyder i den danske udgave af direktivet og i forbrugeraftaleloven, hvor loven kræver, at knappen er mærket ALENE med de ord. Mange danske webshops skriver i praksis »Køb med betalin
//  · `s6*`: den officielle danske standardfortrydelsesformular er skrevet til både varer og tjenesteydelser (»min/vores købsaftale om følgende varer (*)/levering af følgende tjenesteydelser (*)«). Da Immaginia kun sælger en tjeneste, har jeg skåret vare-benet væk og sat tjenesteydelsen i ental, ligesom d
//  · `s8Titolo`/`s8Garanzia`: »garanzia legale di conformità« har ingen præcis dansk pendant. Dansk forbrugerret taler om »reklamationsret« og »mangler ved varen«. Jeg har valgt »lovbestemt garanti for overensstemmelse«, fordi det er den italienske regel, der gælder for aftalen, og fordi »reklamationsret
//  · {periodo} bliver på dansk et intetkønsadjektiv (»månedligt«/»årligt«), som kræver et hovedord for at give mening. Derfor har jeg tilføjet »abonnement« i emnelinjen: »Ordrebekræftelse — {piano}, {periodo} abonnement«. Uden det ville emnelinjen lyde afhugget.
//  · Beløbene står som i originalen med symbolet efter tallet ({importo} €). På dansk skrives valuta normalt før beløbet eller som »EUR«; jeg har ikke rørt det, fordi instruktionen siger, at € skal blive €.
//  · Kilden har en tastefejl i `s5ConSpunta` og `s5SenzaSpunta`: »se receti« i stedet for »se recedi«. Jeg har oversat efter den åbenlyse mening (»hvis du fortryder«), men den italienske original bør rettes.
// ───────────────────────────────────────────────────────────────────────────
export const da: TestiConferma = {
  oggetto: "Ordrebekræftelse — {piano}, {periodo} abonnement",
  periodoMensile: "månedligt",
  periodoAnnuale: "årligt",
  titolo: "Din ordre er bekræftet",
  salutoCon: "Hej {nome},",
  salutoSenza: "Hej,",
  intro: "{saluto} tak. Herunder finder du bekræftelsen på den aftale, du lige har indgået. Gem den: den indeholder de oplysninger, vi ifølge loven skal give dig i en form, du kan læse igen når som helst, og de vilkår, du har accepteret, er vedhæftet denne e-mail.",
  pulsante: "Åbn Immaginia",
  piede: "Du får denne e-mail, fordi du har købt et abonnement på Immaginia: det er bekræftelsen på din ordre, ikke en reklame. Vedhæftet finder du servicevilkårene i den version, du har accepteret.",
  s1Titolo: "Hvad du har købt",
  s1Cosa: "{piano}, {periodo} abonnement.",
  s1Descrizione: "Immaginia er et grafikværktøj, der kører i browseren. {livello}-planen omfatter: {caratteristiche}.",
  carSpazio: "{valore} plads til dine projekter",
  carAi: "{valore} AI-handlinger om måneden",
  carBrand: "{valore} brandkit",
  carMusica: "{valore} musiknumre om måneden",
  s2Titolo: "Hvad det koster",
  s2Prezzo: "{importo} € {perPeriodo}, inkl. moms. Der kommer ingen ekstra omkostninger oveni.",
  perPeriodoMensile: "om måneden",
  perPeriodoAnnuale: "om året",
  s2OggiZero: "Vi har ikke trukket noget i dag: du bruger de måneder, du har optjent med belønninger. Prisen ovenfor er den, du kommer til at betale, når de er brugt op.",
  s2OggiMeno: "Vi har trukket {importo} € i dag, fordi du har brugt en rabat. Prisen ovenfor er aftalens pris.",
  s2Rincaro: "Efter tolv måneder bliver fornyelsesprisen {importo} € {perPeriodo}. Vi siger det allerede nu, fordi det er en del af aftalen: det er ikke en stigning, der bliver besluttet bagefter.",
  s2Primi500: "Du er blandt de første 500 kunder: den pris bliver ved med at være din også ved fornyelserne, så længe du ikke opsiger abonnementet.",
  s3Titolo: "Hvornår det starter, og hvordan du har betalt",
  s3Data: "Ordre af {data}.",
  s3Pagamento: "Du har betalt med kort eller PayPal via Stripe, som håndterer betalingen for os: dine kortoplysninger kommer ikke forbi vores servere.",
  s3Attivo: "Tjenesten er aktiv med det samme: du kan logge ind og bruge alle funktionerne i din plan, så snart du modtager denne e-mail.",
  s3Rinnovo: "Næste fornyelse sker den {data}.",
  s4Titolo: "Varighed, fornyelse og opsigelse",
  s4DurataMensile: "Aftalen løber en måned og fornyes automatisk hver måned, indtil du opsiger den.",
  s4DurataAnnuale: "Aftalen løber et år og fornyes automatisk hvert år, indtil du opsiger den.",
  s4NessunVincolo: "Der er ingen minimumsperiode: du er ikke bundet i nogen periode.",
  s4Disdetta: "Du kan opsige når som helst under indstillingerne for din konto ({url}), med ét klik og uden at give en begrundelse. Opsigelsen får virkning ved udgangen af den periode, du allerede har betalt for: indtil den dag kan du bruge det hele.",
  s5Titolo: "Din fortrydelsesret",
  s5Diritto: "Køber du som forbruger, har du 14 dage fra aftalens indgåelse til at fortryde, uden at du skal give nogen begrundelse.",
  s5Come: "Du gør den gældende med en utvetydig erklæring: skriv til {email}, før de 14 dage er gået. Du behøver ikke bruge en bestemt formular — enhver formulering, hvoraf det klart fremgår, at du vil fortryde, er nok.",
  s5Rimborso: "Vi refunderer dig senest 14 dage efter din besked, med det samme betalingsmiddel, som du har brugt, og uden omkostninger for dig.",
  s5ConSpunta: "Du har bedt om at få tjenesten aktiveret med det samme, før de 14 dage er gået. Fortryder du i de dage, opkræver vi kun et beløb, der står i forhold til de dage, hvor du har haft tjenesten, beregnet ud fra den samlede aftalte pris: resten får du tilbage.",
  s5SenzaSpunta: "Du har ikke bedt os om at aktivere tjenesten før udløbet af de 14 dage. Vi har aktiveret den alligevel, fordi vi synes, det er forkert at lade dig vente to uger, efter du har betalt — men konsekvensen er til din fordel: fortryder du inden for de 14 dage, får du hele beløbet tilbage, uden at vi holder noget tilbage for de dage, du har brugt.",
  s5Continuativo: "Vores tjeneste er en løbende digital tjeneste, ikke en fil, man henter én gang: fortrydelsesretten bortfalder ikke, bare fordi tjenesten allerede er aktiv.",
  s6Titolo: "Standardfortrydelsesformular",
  s6Avvertenza: "(denne formular udfyldes og returneres kun, hvis fortrydelsesretten gøres gældende)",
  s6Destinatario: "Til: {venditore}",
  s6Dichiarazione: "Jeg/vi (*) meddeler herved, at jeg/vi (*) ønsker at gøre fortrydelsesretten gældende i forbindelse med min/vores (*) aftale om levering af følgende tjenesteydelse:",
  s6Ordinato: "Bestilt den (*)/modtaget den (*):",
  s6Nome: "Forbrugerens navn (forbrugernes navne):",
  s6Indirizzo: "Forbrugerens adresse (forbrugernes adresse):",
  s6Firma: "Forbrugerens underskrift (forbrugernes underskrifter) (kun hvis formularens indhold meddeles på papir):",
  s6Data: "Dato:",
  s6Nota: "(*) Det ikke relevante udstreges.",
  s7Titolo: "Hvad du har sat flueben ved, og hvornår",
  s7Spunta1: "Den {data} satte du flueben ved: »{spunta}«",
  s7Spunta2Si: "Og du satte også flueben ved: »{spunta}«",
  s7Spunta2No: "Du satte ikke flueben ved anmodningen om øjeblikkelig aktivering: feltet var tomt, og du lod det være tomt.",
  s7Termini: "Du har accepteret servicevilkårene, version {versione}. Du finder dem vedhæftet denne e-mail som tekstfil: gem dem sammen med e-mailen, for det er den version, der gælder for din aftale.",
  s7TerminiAltraLingua: "Du har accepteret servicevilkårene, version {versione}. Du finder dem vedhæftet denne e-mail som tekstfil, på {lingua}: aftalen findes kun på italiensk og engelsk, og det er den italienske version, der gælder. Har du brug for en forklaring på dit eget sprog, så skriv til os, så giver vi dig den.",
  s8Titolo: "Den lovbestemte garanti for overensstemmelse",
  s8Garanzia: "Som ved enhver digital tjeneste, der sælges til en forbruger, har du ret til den lovbestemte garanti for overensstemmelse efter artikel 135-octies ff. i den italienske Codice del Consumo: virker tjenesten ikke som lovet, kan du bede os om at bringe den i orden igen, og lykkes det ikke for os, kan du få et afslag i prisen eller få aftalen ophævet og den del, du ikke har fået glæde af, refunderet.",
  s8Aggiornamenti: "De opdateringer, der skal til for at holde tjenesten i overensstemmelse med aftalen, er med i prisen i hele abonnementsperioden.",
  s9Titolo: "Sådan virker det, og hvad du skal bruge",
  s9Browser: "Immaginia kører i en opdateret browser (Chrome, Edge, Firefox eller Safari), på computer, tablet og telefon: der er ikke noget at installere, og du behøver ikke et bestemt styresystem.",
  s9Export: "Du kan eksportere dine projekter som PNG, JPG, WebP, SVG og PDF og gemme arbejdsfilen, så du kan hente den ind igen. Vi lægger ikke vandmærke på eksporterne i din plan, og vi spærrer ikke for download.",
  s9Fine: "Opsiger du en dag eller skifter til gratisplanen, er dine projekter stadig dine: du kan altid åbne dem, redigere dem og hente dem ned. Så gælder gratisplanens grænser igen, men vi låser ikke noget inde.",
  s10Titolo: "Klager og hjælp",
  s10Reclami: "Har du et problem eller vil du klage, så skriv til {email} eller opret en henvendelse på {url}. Vi svarer inden for to hverdage.",
  s10Indirizzo: "Adressen for skriftlige klager er den samme som firmaadressen: {indirizzo}.",
  s11Titolo: "Hvem der har solgt dig tjenesten",
  s11Societa: "{riga}.",
  s11Contatti: "E-mail: {email}. Modtagerkode til elektronisk fakturering: {sdi}.",
};
