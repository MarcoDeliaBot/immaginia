import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// SVEDESE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 6 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · ordine.pulsante: det finns två svenska formuleringar. Direktivets svenska text (art. 8.2) säger ”beställning förenad med betalningsansvar”, medan den svenska genomförandelagen (distansavtalslagen 2 kap. 9 §) och Konsumentverkets praxis använder ”beställning med betalningsskyldighet”. Jag har valt la
//  · s6Firma: direktivets bilaga I B finns på svenska i två varianter i omlopp — ”underskrift” och ”namnteckning”. Jag har använt ”underskrift”, som är den vanligaste i svenska ångerblanketter (bl.a. Konsumentverkets mall).
//  · s6Dichiarazione: den officiella blanketten har både varor- och tjänstebenet (”…avseende följande varor (*)/avtal om utförande av följande tjänst (*)”). Eftersom Immaginia bara säljer en tjänst har jag behållit tjänstebenet och strukit varubenet, precis som den italienska förlagan gör.
//  · s8Titolo/s8Garanzia: ”garanzia legale di conformità” har ingen exakt svensk motsvarighet — svensk rätt talar om näringsidkarens felansvar, inte om en ”garanti”. Jag har skrivit ”lagstadgad garanti för avtalsenlighet”, som är EU-terminologin (avtalsenlighet enligt direktiv 2019/770), för att inte för
//  · s8Garanzia: den italienska normhänvisningen är kvar oförändrad (artikel 135-octies och följande artiklar, Codice del Consumo) och jag har lagt till en kort svensk förklaring inom parentes, ”den italienska konsumentlagen”, så att den svenska konsumenten förstår vilken lag som avses. Om ni vill ha hän
//  · periodoMensile/periodoAnnuale: översatta som ”månadsvis”/”årsvis”. I s1Cosa ger det ”Immaginia Pro, abonnemang månadsvis” — begripligt men lite stelt. Naturligast svenska vore ”månadsabonnemang”/”årsabonnemang”, men då måste ordet ”abonnemang” tas bort ur s1Cosa och rubriken i oggetto skrivas om. Ja
// ───────────────────────────────────────────────────────────────────────────
export const sv: TestiConferma = {
  oggetto: "Orderbekräftelse — {piano}, {periodo}",
  periodoMensile: "månadsvis",
  periodoAnnuale: "årsvis",
  titolo: "Din beställning är bekräftad",
  salutoCon: "Hej {nome},",
  salutoSenza: "Hej,",
  intro: "{saluto} tack. Nedan hittar du bekräftelsen på avtalet du just har ingått. Spara den: den innehåller den information som vi enligt lag måste ge dig i en form som du kan läsa igen när du vill, och villkoren du har godkänt är bifogade det här mejlet.",
  pulsante: "Öppna Immaginia",
  piede: "Du får det här mejlet för att du har köpt ett abonnemang på Immaginia: det är bekräftelsen på din beställning, inte ett reklamutskick. Som bilaga hittar du användarvillkoren i den version du har godkänt.",
  s1Titolo: "Vad du har köpt",
  s1Cosa: "{piano}, abonnemang som betalas {periodo}.",
  s1Descrizione: "Immaginia är en grafikredigerare som fungerar i webbläsaren. Paketet {livello} innehåller: {caratteristiche}.",
  carSpazio: "{valore} lagringsutrymme för dina projekt",
  carAi: "{valore} AI-åtgärder per månad",
  carBrand: "{valore} varumärkeskit",
  carMusica: "{valore} musikspår per månad",
  s2Titolo: "Vad det kostar",
  s2Prezzo: "{importo} € {perPeriodo}, inklusive moms. Inga extra kostnader tillkommer.",
  perPeriodoMensile: "per månad",
  perPeriodoAnnuale: "per år",
  s2OggiZero: "Idag har vi inte debiterat dig något: du använder de månader du har tjänat ihop genom belöningarna. Priset ovan är det du betalar när de tar slut.",
  s2OggiMeno: "Idag har vi debiterat dig {importo} €, eftersom du använde en rabatt. Priset ovan är avtalets pris.",
  s2Rincaro: "Efter tolv månader blir förnyelsepriset {importo} € {perPeriodo}. Vi säger det redan nu eftersom det är en del av avtalet: det är ingen höjning som beslutas i efterhand.",
  s2Primi500: "Du är bland de första 500 kunderna: det här priset är ditt även vid förnyelserna, så länge du inte avslutar abonnemanget.",
  s3Titolo: "När det startar och hur du betalade",
  s3Data: "Beställning gjord den {data}.",
  s3Pagamento: "Du betalade med kort eller PayPal via Stripe, som sköter betalningen åt oss: dina kortuppgifter passerar aldrig våra servrar.",
  s3Attivo: "Tjänsten är aktiv direkt: du kan logga in och använda alla funktioner i ditt paket så snart du får det här mejlet.",
  s3Rinnovo: "Nästa förnyelse sker den {data}.",
  s4Titolo: "Löptid, förnyelse och uppsägning",
  s4DurataMensile: "Avtalet gäller i en månad och förnyas automatiskt varje månad, tills du säger upp det.",
  s4DurataAnnuale: "Avtalet gäller i ett år och förnyas automatiskt varje år, tills du säger upp det.",
  s4NessunVincolo: "Det finns ingen minsta bindningstid: du är inte bunden under någon period.",
  s4Disdetta: "Du kan säga upp när du vill i inställningarna för ditt konto ({url}), med ett klick och utan att behöva förklara varför. Uppsägningen börjar gälla när den period du redan har betalat tar slut: fram till den dagen kan du fortsätta använda allt.",
  s5Titolo: "Din ångerrätt",
  s5Diritto: "Om du köper som konsument har du 14 dagar på dig att ångra dig, räknat från den dag då avtalet ingicks, utan att behöva ange något skäl.",
  s5Come: "Det räcker med ett uttryckligt meddelande från dig: mejla {email} innan de 14 dagarna har gått ut. Du behöver inget särskilt formulär — vilken formulering som helst duger, så länge det framgår att du vill frånträda avtalet.",
  s5Rimborso: "Vi betalar tillbaka inom 14 dagar från ditt meddelande, med samma betalningsmedel som du använde, utan någon kostnad för dig.",
  s5ConSpunta: "Du har bett oss aktivera tjänsten direkt, innan de 14 dagarna har gått ut. Om du ångrar dig under de dagarna debiterar vi dig bara ett belopp som står i proportion till de dagar du har haft tjänsten, beräknat på det totala avtalade priset: resten får du tillbaka.",
  s5SenzaSpunta: "Du har inte bett oss aktivera tjänsten före de 14 dagarnas utgång. Vi har aktiverat den ändå, eftersom det känns fel att låta dig vänta två veckor efter att du har betalat — men följden är till din fördel: om du ångrar dig inom 14 dagar får du tillbaka hela beloppet, utan att vi behåller något för de dagar du har använt.",
  s5Continuativo: "Vår tjänst är en löpande digital tjänst, inte en fil som laddas ner en gång: ångerrätten går inte förlorad bara för att tjänsten redan är aktiv.",
  s6Titolo: "Mall för ångerblankett",
  s6Avvertenza: "(fylls i och återsänds endast om du vill frånträda avtalet)",
  s6Destinatario: "Till: {venditore}",
  s6Dichiarazione: "Jag/Vi (*) meddelar härmed att jag/vi (*) frånträder mitt/vårt (*) avtal om tillhandahållande av följande tjänst:",
  s6Ordinato: "Beställdes den (*)/mottogs den (*):",
  s6Nome: "Konsumentens/konsumenternas namn:",
  s6Indirizzo: "Konsumentens/konsumenternas adress:",
  s6Firma: "Konsumentens/konsumenternas underskrift (endast om denna blankett meddelas på papper):",
  s6Data: "Datum:",
  s6Nota: "(*) Stryk det som inte är tillämpligt.",
  s7Titolo: "Vad du kryssade i, och när",
  s7Spunta1: "Den {data} kryssade du i: ”{spunta}”",
  s7Spunta2Si: "Och du kryssade även i: ”{spunta}”",
  s7Spunta2No: "Du kryssade inte i begäran om omedelbar aktivering: rutan var tom och du lämnade den tom.",
  s7Termini: "Du har godkänt användarvillkoren, version {versione}. Du hittar dem bifogade det här mejlet som textfil: spara dem tillsammans med den här bekräftelsen, eftersom det är den version som gäller för ditt avtal.",
  s7TerminiAltraLingua: "Du har godkänt användarvillkoren, version {versione}. Du hittar dem bifogade det här mejlet som textfil, på {lingua}: avtalet finns bara på italienska och engelska, och det är den italienska versionen som gäller. Om du behöver en förklaring på ditt eget språk, skriv till oss så ger vi dig den.",
  s8Titolo: "Den lagstadgade garantin för avtalsenlighet",
  s8Garanzia: "Som för varje digital tjänst som säljs till en konsument har du rätt till den lagstadgade garantin för avtalsenlighet enligt artikel 135-octies och följande artiklar i Codice del Consumo (den italienska konsumentlagen): om tjänsten inte fungerar som utlovat kan du be oss att åtgärda den, och om vi inte lyckas kan du få prisavdrag eller häva avtalet och få tillbaka den del du inte har fått nytta av.",
  s8Aggiornamenti: "De uppdateringar som behövs för att tjänsten ska förbli avtalsenlig ingår i priset, under hela abonnemangstiden.",
  s9Titolo: "Hur det fungerar, och med vad",
  s9Browser: "Immaginia fungerar i en uppdaterad webbläsare (Chrome, Edge, Firefox eller Safari), på dator, surfplatta och telefon: det finns inget att installera och du behöver inget särskilt operativsystem.",
  s9Export: "Du kan exportera dina projekt till PNG, JPG, WebP, SVG och PDF, och spara arbetsfilen för att ladda upp den igen. Vi lägger inga vattenstämplar på exporterna i ditt paket och vi blockerar ingen nedladdning.",
  s9Fine: "Om du en dag säger upp eller går över till gratispaketet förblir dina projekt dina: du kan alltid öppna, ändra och ladda ner dem. Gratispaketets gränser börjar gälla igen, men vi låser inte in något.",
  s10Titolo: "Reklamationer och support",
  s10Reclami: "Vid problem eller reklamationer, mejla {email} eller skicka en förfrågan från {url}. Vi svarar inom två arbetsdagar.",
  s10Indirizzo: "Adressen för skriftliga reklamationer är densamma som företagets säte: {indirizzo}.",
  s11Titolo: "Vem som har sålt tjänsten till dig",
  s11Societa: "{riga}.",
  s11Contatti: "E-post: {email}. Mottagarkod för elektronisk fakturering: {sdi}.",
};
