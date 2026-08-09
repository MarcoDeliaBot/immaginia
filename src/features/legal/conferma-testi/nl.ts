import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// OLANDESE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · Overal de beleefdheidsvorm 'u' gebruikt: 'je' tegen een onbekende klant klinkt in een Nederlandse contractbevestiging verkeerd, ook al tutoyeert het Italiaanse origineel. De aanhef blijft wel informeel ('Hallo {nome},'), wat in NL naast 'u' heel gangbaar is; een revisor die 'Beste {nome},' wil, kan 
//  · s6*: de officiële Nederlandse tekst van bijlage I deel B van richtlijn 2011/83/EU is overgenomen. In s6Dichiarazione is het alternatief 'de verkoop van de volgende goederen/' weggelaten, omdat het hier uitsluitend om een dienst gaat; een revisor die de modeltekst letterlijk wil houden, kan dat alter
//  · s6Destinatario: het officiële model zegt 'Aan [naam, adres, fax en e-mailadres van de handelaar]'. Ik heb dat teruggebracht tot 'Aan: {venditore}', omdat die gegevens al in de placeholder zitten.
//  · s5ConSpunta volgt bewust de formulering van art. 14 lid 3 in de Nederlandse richtlijntekst ('een evenredig bedrag ... op basis van de totale prijs zoals vastgelegd in de overeenkomst'), en niet een vrijere vertaling van het Italiaans.
//  · s8Garanzia: 'Codice del Consumo' is Italiaans gelaten, met een korte uitleg tussen haakjes ('het Italiaanse consumentenwetboek'). Wie geen enkele toevoeging aan de normverwijzing wil, schrapt de haakjes.
//  · {periodo} is vertaald als bijvoeglijk naamwoord ('maandelijks'/'jaarlijks'). Daarom staat in het onderwerp en in s1Cosa het woord 'abonnement' erachter: '{piano} {periodo}' alleen zou in het Nederlands onaf klinken ('Immaginia Pro maandelijks').
// ───────────────────────────────────────────────────────────────────────────
export const nl: TestiConferma = {
  oggetto: "Orderbevestiging — {piano}, {periodo} abonnement",
  periodoMensile: "maandelijks",
  periodoAnnuale: "jaarlijks",
  titolo: "Uw bestelling is bevestigd",
  salutoCon: "Hallo {nome},",
  salutoSenza: "Hallo,",
  intro: "{saluto} bedankt. Hieronder vindt u de bevestiging van de overeenkomst die u zojuist hebt gesloten. Bewaar deze e-mail: er staat de informatie in die wij u wettelijk moeten geven, in een vorm die u altijd kunt teruglezen, en de voorwaarden die u hebt geaccepteerd zitten als bijlage bij deze e-mail.",
  pulsante: "Immaginia openen",
  piede: "U ontvangt deze e-mail omdat u een abonnement op Immaginia hebt gekocht: dit is de bevestiging van uw bestelling, geen reclameboodschap. Als bijlage vindt u de servicevoorwaarden in de versie die u hebt geaccepteerd.",
  s1Titolo: "Wat u hebt gekocht",
  s1Cosa: "{piano}, {periodo} abonnement.",
  s1Descrizione: "Immaginia is een grafische editor die in de browser werkt. Het {livello}-pakket bevat: {caratteristiche}.",
  carSpazio: "{valore} opslagruimte voor uw projecten",
  carAi: "{valore} AI-bewerkingen per maand",
  carBrand: "{valore} merkkits",
  carMusica: "{valore} muzieknummers per maand",
  s2Titolo: "Wat het kost",
  s2Prezzo: "€ {importo} {perPeriodo}, inclusief btw. Er zijn geen bijkomende kosten.",
  perPeriodoMensile: "per maand",
  perPeriodoAnnuale: "per jaar",
  s2OggiZero: "Vandaag hebben wij niets afgeschreven: u gebruikt de maanden die u met de beloningen hebt verdiend. De prijs hierboven is wat u betaalt zodra die maanden op zijn.",
  s2OggiMeno: "Vandaag hebben wij € {importo} afgeschreven, omdat u een korting hebt gebruikt. De prijs hierboven is de prijs van de overeenkomst.",
  s2Rincaro: "Na twaalf maanden wordt de verlengingsprijs € {importo} {perPeriodo}. Wij zeggen het u nu omdat het deel uitmaakt van de overeenkomst: het is geen verhoging die later wordt besloten.",
  s2Primi500: "U hoort bij de eerste 500 klanten: deze prijs blijft ook bij de verlengingen uw prijs, zolang u het abonnement niet stopzet.",
  s3Titolo: "Wanneer het ingaat en hoe u hebt betaald",
  s3Data: "Bestelling van {data}.",
  s3Pagamento: "U hebt betaald met kaart of PayPal via Stripe, dat de betaling voor ons afhandelt: uw kaartgegevens komen niet langs onze servers.",
  s3Attivo: "De dienst is meteen actief: u kunt inloggen en alle functies van uw pakket gebruiken zodra u deze e-mail ontvangt.",
  s3Rinnovo: "De volgende verlenging staat gepland op {data}.",
  s4Titolo: "Looptijd, verlenging en opzegging",
  s4DurataMensile: "De overeenkomst loopt een maand en wordt elke maand automatisch verlengd, tot u opzegt.",
  s4DurataAnnuale: "De overeenkomst loopt een jaar en wordt elk jaar automatisch verlengd, tot u opzegt.",
  s4NessunVincolo: "Er is geen minimumlooptijd: u zit voor geen enkele periode ergens aan vast.",
  s4Disdetta: "U kunt op elk moment opzeggen in de instellingen van uw account ({url}), met één klik en zonder uitleg te hoeven geven. De opzegging gaat in aan het einde van de periode die u al hebt betaald: tot die dag blijft u alles gebruiken.",
  s5Titolo: "Uw herroepingsrecht",
  s5Diritto: "Koopt u als consument, dan hebt u vanaf het sluiten van de overeenkomst 14 dagen om van gedachten te veranderen, zonder dat u een reden hoeft op te geven.",
  s5Come: "Een ondubbelzinnige verklaring van u volstaat: mail naar {email} voordat de 14 dagen om zijn. Een speciaal formulier is niet nodig — elke zin waaruit blijkt dat u wilt herroepen, is goed.",
  s5Rimborso: "Wij betalen u binnen 14 dagen na uw bericht terug, met hetzelfde betaalmiddel dat u hebt gebruikt, zonder kosten voor u.",
  s5ConSpunta: "U hebt gevraagd om de dienst meteen te laten ingaan, vóór het einde van de 14 dagen. Herroept u binnen die termijn, dan brengen wij u alleen een evenredig bedrag in rekening voor de dagen waarop u de dienst hebt gehad, berekend op basis van de totale in de overeenkomst vastgelegde prijs: de rest krijgt u terug.",
  s5SenzaSpunta: "U hebt ons niet gevraagd de dienst vóór het einde van de 14 dagen te laten ingaan. Wij hebben hem toch geactiveerd, omdat wij het niet juist vinden om u twee weken te laten wachten nadat u hebt betaald — maar het gevolg is in uw voordeel: herroept u binnen 14 dagen, dan krijgt u het volledige bedrag terug, zonder dat wij iets inhouden voor de dagen die u hebt gebruikt.",
  s5Continuativo: "Onze dienst is een doorlopende digitale dienst, geen bestand dat u één keer downloadt: het herroepingsrecht vervalt niet doordat de dienst al actief is.",
  s6Titolo: "Modelformulier voor herroeping",
  s6Avvertenza: "(dit formulier alleen invullen en terugzenden wanneer u de overeenkomst wilt herroepen)",
  s6Destinatario: "Aan: {venditore}",
  s6Dichiarazione: "Ik/Wij (*) deel/delen (*) u hierbij mede dat ik/wij (*) onze overeenkomst betreffende de levering van de volgende dienst herroep/herroepen (*):",
  s6Ordinato: "Besteld op (*)/Ontvangen op (*):",
  s6Nome: "Naam/Namen consument(en):",
  s6Indirizzo: "Adres consument(en):",
  s6Firma: "Handtekening van consument(en) (alleen wanneer dit formulier op papier wordt ingediend):",
  s6Data: "Datum:",
  s6Nota: "(*) Doorhalen wat niet van toepassing is.",
  s7Titolo: "Wat u hebt aangevinkt, en wanneer",
  s7Spunta1: "Op {data} hebt u aangevinkt: „{spunta}”",
  s7Spunta2Si: "En u hebt ook aangevinkt: „{spunta}”",
  s7Spunta2No: "U hebt het verzoek om onmiddellijke activering niet aangevinkt: het vakje was leeg en u hebt het leeg gelaten.",
  s7Termini: "U hebt de servicevoorwaarden geaccepteerd, versie {versione}. Ze zitten als tekstbestand bij deze e-mail: bewaar ze samen met deze e-mail, want dit is de versie die op uw overeenkomst van toepassing is.",
  s7TerminiAltraLingua: "U hebt de servicevoorwaarden geaccepteerd, versie {versione}. Ze zitten als tekstbestand bij deze e-mail, in het {lingua}: de overeenkomst bestaat alleen in het Italiaans en het Engels, en de Italiaanse versie is de versie die geldt. Hebt u een toelichting in uw eigen taal nodig, schrijf ons dan even, dan geven wij die.",
  s8Titolo: "De wettelijke conformiteitsgarantie",
  s8Garanzia: "Zoals bij elke digitale dienst die aan een consument wordt verkocht, hebt u recht op de wettelijke conformiteitsgarantie van de artikelen 135-octies en volgende van de Codice del Consumo (het Italiaanse consumentenwetboek): werkt de dienst niet zoals beloofd, dan kunt u ons vragen hem te herstellen en, als dat ons niet lukt, een prijsverlaging krijgen of de overeenkomst beëindigen met terugbetaling van het deel dat u niet hebt kunnen gebruiken.",
  s8Aggiornamenti: "De updates die nodig zijn om de dienst conform te houden, zitten bij de prijs inbegrepen, voor de hele looptijd van het abonnement.",
  s9Titolo: "Hoe het werkt en waarmee",
  s9Browser: "Immaginia werkt in een bijgewerkte browser (Chrome, Edge, Firefox of Safari), op computer, tablet en telefoon: u hoeft niets te installeren en er is geen bepaald besturingssysteem nodig.",
  s9Export: "U kunt uw projecten exporteren als PNG, JPG, WebP, SVG en PDF, en het werkbestand opslaan om het later weer te openen. Wij zetten geen watermerk op de exports van uw pakket en blokkeren het downloaden niet.",
  s9Fine: "Zegt u ooit op of stapt u over naar het gratis pakket, dan blijven uw projecten van u: u kunt ze altijd openen, aanpassen en downloaden. De limieten van het gratis pakket gelden dan weer, maar wij zetten niets op slot.",
  s10Titolo: "Klachten en ondersteuning",
  s10Reclami: "Bij elk probleem of elke klacht kunt u mailen naar {email} of een verzoek indienen via {url}. Wij antwoorden binnen twee werkdagen.",
  s10Indirizzo: "Het adres voor schriftelijke klachten is hetzelfde als dat van de vestiging: {indirizzo}.",
  s11Titolo: "Wie de dienst aan u heeft verkocht",
  s11Societa: "{riga}.",
  s11Contatti: "E-mail: {email}. Ontvangerscode voor de elektronische factuur: {sdi}.",
};
