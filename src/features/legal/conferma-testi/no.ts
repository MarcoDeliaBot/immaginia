import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// NORVEGESE (BOKMÅL) — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 11 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · `ordine.pulsante`: norsk er ikke EU-språk, og direktiv 2011/83/EU er ikke gjennomført i Norge (angrerettloven av 2014 bygger på det, men har ingen offisiell knappeformulering tilsvarende art. 8 nr. 2). Jeg har valgt «Bestilling med betalingsforpliktelse», som er den formen norske nettbutikker og For
//  · s6*-blokken: siden angreskjemaet ikke finnes i en offisiell norsk EU-oversettelse, har jeg oversatt trofast fra italiensk, men lagt formuleringene tett opp til skjemaet i vedlegg 1 til den norske angrerettloven («Jeg/vi underretter herved om at jeg/vi går fra min/vår avtale om…»). Norsk lovspråk sie
//  · «recesso» er gjennomgående «angrerett» / «å gå fra avtalen». Norsk har ikke ett ord som dekker både den lovbestemte forbrukerangreretten og alminnelig kontraktsoppsigelse, så «disdetta» er holdt adskilt som «oppsigelse» / «si opp». Det er et bevisst skille, ikke inkonsekvens.
//  · s8Garanzia: «garanzia legale di conformità» er gjengitt som «den lovbestemte samsvarsgarantien». Norsk forbrukerkjøpsrett snakker heller om «mangelsansvar» enn om en «garanti», og en norsk jurist kan mene at «garanti» er misvisende siden ordet i Norge er reservert for frivillige tilleggsgarantier. J
//  · «consumatore» i s6-linjene er «forbrukeren/forbrukerne»; norsk mangler den italienske «(i)»-parentesen, så entall/flertall er skrevet ut med skråstrek.
//  · Tonen bruker «du», som er normalt og korrekt i norsk kommersiell kommunikasjon — «De» ville virket arkaisk. «KI» er brukt for «intelligenza artificiale» i carAi; «AI» er også utbredt i norsk markedsføring, så en revisor kan foretrekke den formen.
// ───────────────────────────────────────────────────────────────────────────
export const no: TestiConferma = {
  oggetto: "Ordrebekreftelse — {piano} {periodo}",
  periodoMensile: "månedlig",
  periodoAnnuale: "årlig",
  titolo: "Bestillingen din er bekreftet",
  salutoCon: "Hei {nome},",
  salutoSenza: "Hei,",
  intro: "{saluto} takk. Nedenfor finner du bekreftelsen på avtalen du nettopp har inngått. Ta vare på den: den inneholder opplysningene vi etter loven må gi deg i en form du kan lese om igjen når du vil, og vilkårene du har godtatt ligger vedlagt denne e-posten.",
  pulsante: "Åpne Immaginia",
  piede: "Du får denne e-posten fordi du har kjøpt et abonnement på Immaginia: den er bekreftelsen på bestillingen din, ikke reklame. Vedlagt finner du tjenestevilkårene i den versjonen du har godtatt.",
  s1Titolo: "Hva du har kjøpt",
  s1Cosa: "{piano}, {periodo} abonnement.",
  s1Descrizione: "Immaginia er et grafikkverktøy som kjører i nettleseren. {livello}-planen omfatter: {caratteristiche}.",
  carSpazio: "{valore} lagringsplass til prosjektene dine",
  carAi: "{valore} KI-operasjoner i måneden",
  carBrand: "{valore} merkevaresett",
  carMusica: "{valore} musikkspor i måneden",
  s2Titolo: "Hva det koster",
  s2Prezzo: "{importo} € {perPeriodo}, mva. inkludert. Det kommer ingen tilleggskostnader.",
  perPeriodoMensile: "i måneden",
  perPeriodoAnnuale: "i året",
  s2OggiZero: "I dag har vi ikke belastet deg noe: du bruker månedene du har opptjent gjennom bonusene. Prisen ovenfor er den du betaler når de tar slutt.",
  s2OggiMeno: "I dag har vi belastet deg {importo} €, fordi du har brukt en rabatt. Prisen ovenfor er prisen i avtalen.",
  s2Rincaro: "Etter tolv måneder blir fornyelsesprisen {importo} € {perPeriodo}. Vi sier det til deg nå fordi det er en del av avtalen: det er ikke en økning som blir bestemt i etterkant.",
  s2Primi500: "Du er blant de 500 første kundene: denne prisen blir værende din også ved fornyelser, helt til du avslutter abonnementet.",
  s3Titolo: "Når det starter og hvordan du har betalt",
  s3Data: "Bestilling av {data}.",
  s3Pagamento: "Du har betalt med kort eller PayPal gjennom Stripe, som håndterer betalingen for oss: kortopplysningene dine går ikke gjennom våre servere.",
  s3Attivo: "Tjenesten er aktiv med en gang: du kan logge inn og bruke alle funksjonene i planen din så snart du får denne e-posten.",
  s3Rinnovo: "Neste fornyelse er planlagt til {data}.",
  s4Titolo: "Varighet, fornyelse og oppsigelse",
  s4DurataMensile: "Avtalen varer i én måned og fornyes automatisk hver måned, helt til du sier den opp.",
  s4DurataAnnuale: "Avtalen varer i ett år og fornyes automatisk hvert år, helt til du sier den opp.",
  s4NessunVincolo: "Det er ingen minste bindingstid: du er ikke bundet for noen periode.",
  s4Disdetta: "Du kan si opp når du vil fra innstillingene på kontoen din ({url}), med ett klikk og uten å måtte forklare hvorfor. Oppsigelsen får virkning ved slutten av perioden du allerede har betalt for: fram til den dagen kan du bruke alt som før.",
  s5Titolo: "Angreretten din",
  s5Diritto: "Kjøper du som forbruker, har du 14 dager fra avtalen ble inngått til å ombestemme deg, uten å måtte oppgi noen grunn.",
  s5Come: "For å bruke den holder det med en uttrykkelig melding fra deg: skriv til {email} før de 14 dagene er omme. Du trenger ikke noe bestemt skjema — hvilken som helst formulering som viser at du vil gå fra avtalen, er god nok.",
  s5Rimborso: "Vi betaler tilbake innen 14 dager fra vi får meldingen din, med samme betalingsmiddel som du brukte, uten noen kostnad for deg.",
  s5ConSpunta: "Du har bedt om at tjenesten skulle settes i gang med en gang, før de 14 dagene var omme. Går du fra avtalen i løpet av de dagene, belaster vi deg bare et forholdsmessig beløp for de dagene du har hatt tjenesten, regnet ut fra den samlede avtalte prisen: resten får du tilbake.",
  s5SenzaSpunta: "Du har ikke bedt oss om å sette i gang tjenesten før de 14 dagene var omme. Vi har satt den i gang likevel, fordi vi synes det er feil å la deg vente to uker etter at du har betalt — men følgen er til din fordel: går du fra avtalen innen de 14 dagene, får du hele beløpet tilbake, uten at vi holder tilbake noe for dagene du har brukt.",
  s5Continuativo: "Vår tjeneste er en løpende digital tjeneste, ikke en fil du laster ned én gang: angreretten faller ikke bort selv om tjenesten allerede er aktiv.",
  s6Titolo: "Angreskjema",
  s6Avvertenza: "(fyll ut og returner dette skjemaet bare dersom du ønsker å gå fra avtalen)",
  s6Destinatario: "Utfylt skjema sendes til: {venditore}",
  s6Dichiarazione: "Jeg/vi (*) underretter herved om at jeg/vi (*) ønsker å gå fra min/vår (*) avtale om kjøp av følgende tjeneste:",
  s6Ordinato: "Avtalen ble inngått den:",
  s6Nome: "Forbrukerens/forbrukernes navn:",
  s6Indirizzo: "Forbrukerens/forbrukernes adresse:",
  s6Firma: "Forbrukerens/forbrukernes underskrift (bare dersom papirskjema benyttes):",
  s6Data: "Dato:",
  s6Nota: "(*) Stryk det som ikke passer.",
  s7Titolo: "Hva du har huket av, og når",
  s7Spunta1: "Den {data} huket du av: «{spunta}»",
  s7Spunta2Si: "Og du huket også av: «{spunta}»",
  s7Spunta2No: "Du huket ikke av for å be om umiddelbar oppstart: ruten var tom, og du lot den stå tom.",
  s7Termini: "Du har godtatt tjenestevilkårene, versjon {versione}. Du finner dem vedlagt denne e-posten som tekstfil: ta vare på dem sammen med den, for det er versjonen som gjelder for avtalen din.",
  s7TerminiAltraLingua: "Du har godtatt tjenestevilkårene, versjon {versione}. Du finner dem vedlagt denne e-posten som tekstfil, på {lingua}: avtalen finnes bare på italiensk og engelsk, og det er den italienske versjonen som gjelder. Trenger du en forklaring på ditt eget språk, så skriv til oss, så gir vi deg den.",
  s8Titolo: "Den lovbestemte samsvarsgarantien",
  s8Garanzia: "Som for alle digitale tjenester som selges til en forbruker, har du rett til den lovbestemte samsvarsgarantien etter artikkel 135-octies flg. i den italienske forbrukerloven (Codice del Consumo): virker ikke tjenesten som lovet, kan du be oss om å rette den, og klarer vi ikke det, kan du få prisavslag eller heve avtalen og få tilbake det du ikke har fått nytte av.",
  s8Aggiornamenti: "Oppdateringene som trengs for å holde tjenesten i samsvar med avtalen, er inkludert i prisen, så lenge abonnementet varer.",
  s9Titolo: "Hvordan det virker, og med hva",
  s9Browser: "Immaginia virker i en oppdatert nettleser (Chrome, Edge, Firefox eller Safari), på datamaskin, nettbrett og telefon: du trenger ikke installere noe, og du trenger ikke et bestemt operativsystem.",
  s9Export: "Du kan eksportere prosjektene dine til PNG, JPG, WebP, SVG og PDF, og lagre arbeidsfilen for å laste den inn igjen. Vi legger ikke vannmerke på eksportene i planen din, og vi sperrer ikke nedlastingen.",
  s9Fine: "Sier du opp en dag, eller går over til gratisplanen, er prosjektene dine fortsatt dine: du kan alltid åpne dem, endre dem og laste dem ned. Da gjelder grensene i gratisplanen igjen, men vi låser ingenting.",
  s10Titolo: "Klager og kundestøtte",
  s10Reclami: "Har du et problem eller vil klage, skriv til {email}, eller opprett en henvendelse fra {url}. Vi svarer innen to virkedager.",
  s10Indirizzo: "Adressen for skriftlige klager er den samme som forretningsadressen: {indirizzo}.",
  s11Titolo: "Hvem som har solgt deg tjenesten",
  s11Societa: "{riga}.",
  s11Contatti: "E-post: {email}. Mottakerkode for elektronisk faktura: {sdi}.",
};
