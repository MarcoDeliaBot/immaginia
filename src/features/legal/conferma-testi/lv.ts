import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// LETTONE — tradotto dall'italiano il 9 agosto 2026.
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
//  · Uzruna: izmantota pieklājības forma „Jūs“ ar lielo burtu, nevis itāļu oriģināla „tu“. Latviešu komercsaziņā svešiniekam ar „tu“ skan nepieklājīgi, un vēstulē lielais burts uzrunā ir tradicionāla norma, nevis izdomāta cieņas rakstība. Recenzents, kas orientējas uz jaunāko startapu stilu, varētu vēlēt
//  · „ordine.pulsante“: izmantots direktīvas 2011/83/ES 8. panta 2. punkta latviskais oficiālais formulējums „pasūtījums ar pienākumu maksāt“ (tāds pats MK noteikumos Nr. 255 par distances līgumu). Apritē ir arī brīvāks variants „pasūtīt ar maksāšanas pienākumu“ (darbības vārda forma); izvēlēts oficiālai
//  · Atteikuma veidlapa (s6*): pārņemts MK noteikumu Nr. 255 pielikuma oficiālais teksts. Oriģinālais paraugs vienā rindā piedāvā abus variantus — „preču iegādi (*)/pakalpojuma sniegšanu (*)“; tā kā Immaginia pārdod tikai pakalpojumu, preču variants ir izlaists, tāpēc s6Dichiarazione zvaigznīšu ir mazāk 
//  · s5Titolo/s5* lieto „atteikuma tiesības“ (likuma termins), bet abonementa „disdetta“ visur tulkots ar „atcelšana“, nevis „atteikšanās“ — apzināta atšķirība, lai patērētājs nesajauktu abonementa atcelšanu ar 14 dienu atteikuma tiesībām. Recenzents, kas gaida vienu vārdu abiem, iebildīs.
//  · s8Garanzia: norma atstāta itāliska — „Itālijas Patērētāju kodeksa (Codice del Consumo) 135-octies un turpmākie panti“. Latviskais nosaukums pievienots tikai kā skaidrojums; oriģinālais „Codice del Consumo“ nav aizstāts ar Patērētāju tiesību aizsardzības likumu.
//  · „kit del marchio“ → „zīmola komplekti“: nostiprināta latviska termina „brand kit“ nav, alternatīva būtu neatvērtais anglicisms „zīmola kits“.
// ───────────────────────────────────────────────────────────────────────────
export const lv: TestiConferma = {
  oggetto: "Pasūtījuma apstiprinājums — {piano}, {periodo} abonements",
  periodoMensile: "ikmēneša",
  periodoAnnuale: "ikgada",
  titolo: "Jūsu pasūtījums ir apstiprināts",
  salutoCon: "Sveiki, {nome}!",
  salutoSenza: "Sveiki!",
  intro: "{saluto} Paldies. Zemāk ir tikko noslēgtā līguma apstiprinājums. Saglabājiet to: tajā ir informācija, kas mums pēc likuma Jums jāsniedz tādā veidā, lai Jūs to varētu pārlasīt jebkurā brīdī, un pakalpojuma noteikumi, kurus apstiprinājāt, ir pievienoti šai vēstulei.",
  pulsante: "Atvērt Immaginia",
  piede: "Šo vēstuli saņemat tāpēc, ka iegādājāties abonementu Immaginia: tas ir Jūsu pasūtījuma apstiprinājums, nevis reklāmas ziņojums. Pielikumā ir pakalpojuma noteikumi tieši tajā redakcijā, kuru apstiprinājāt.",
  s1Titolo: "Ko Jūs iegādājāties",
  s1Cosa: "{piano}, {periodo} abonements.",
  s1Descrizione: "Immaginia ir grafiskais redaktors, kas darbojas pārlūkprogrammā. Plānā {livello} ietilpst: {caratteristiche}.",
  carSpazio: "{valore} vietas Jūsu projektiem",
  carAi: "{valore} mākslīgā intelekta darbības mēnesī",
  carBrand: "{valore} zīmola komplekti",
  carMusica: "{valore} mūzikas skaņdarbi mēnesī",
  s2Titolo: "Cik tas maksā",
  s2Prezzo: "{importo} € {perPeriodo}, ieskaitot PVN. Nekādu papildu izmaksu nav.",
  perPeriodoMensile: "mēnesī",
  perPeriodoAnnuale: "gadā",
  s2OggiZero: "Šodien no Jums nekas netika iekasēts: Jūs izmantojat mēnešus, ko nopelnījāt ar balvām. Iepriekš norādītā cena būs jāmaksā tad, kad tie beigsies.",
  s2OggiMeno: "Šodien no Jums iekasējām {importo} €, jo izmantojāt atlaidi. Iepriekš norādītā cena ir līgumā noteiktā cena.",
  s2Rincaro: "Pēc divpadsmit mēnešiem atjaunošanas cena būs {importo} € {perPeriodo}. Sakām to jau tagad, jo tā ir līguma daļa: tas nav vēlāk pieņemts sadārdzinājums.",
  s2Primi500: "Jūs esat starp pirmajiem 500 klientiem: šī cena paliek Jūsu cena arī turpmākajās atjaunošanās, kamēr vien abonementu nepārtraucat.",
  s3Titolo: "Kad tas sākas un kā samaksājāt",
  s3Data: "Pasūtījums {data}.",
  s3Pagamento: "Samaksājāt ar karti vai PayPal, izmantojot Stripe, kas apstrādā maksājumu mūsu vietā: Jūsu kartes dati mūsu serveros nenonāk.",
  s3Attivo: "Pakalpojums ir aktīvs uzreiz: varat pieteikties un izmantot visas sava plāna funkcijas, tiklīdz saņemat šo vēstuli.",
  s3Rinnovo: "Nākamā atjaunošana paredzēta {data}.",
  s4Titolo: "Termiņš, atjaunošana un atcelšana",
  s4DurataMensile: "Līgums ir noslēgts uz vienu mēnesi un automātiski atjaunojas ik mēnesi, kamēr to neatceļat.",
  s4DurataAnnuale: "Līgums ir noslēgts uz vienu gadu un automātiski atjaunojas ik gadu, kamēr to neatceļat.",
  s4NessunVincolo: "Minimālais termiņš nav noteikts: nekas Jūs nesaista ne uz kādu laiku.",
  s4Disdetta: "Atcelt varat jebkurā brīdī sava konta iestatījumos ({url}) — ar vienu klikšķi un bez paskaidrojumiem. Atcelšana stājas spēkā jau apmaksātā perioda beigās: līdz tai dienai viss paliek Jūsu rīcībā.",
  s5Titolo: "Jūsu atteikuma tiesības",
  s5Diritto: "Ja pērkat kā patērētājs, Jums ir 14 dienas no līguma noslēgšanas dienas, lai pārdomātu, un iemesls nav jānorāda.",
  s5Come: "Lai tās izmantotu, pietiek ar skaidru Jūsu paziņojumu: rakstiet uz {email}, pirms beidzas 14 dienas. Īpaša veidlapa nav vajadzīga — der jebkurš formulējums, no kura saprotams, ka vēlaties atteikties no līguma.",
  s5Rimborso: "Naudu atmaksāsim 14 dienu laikā no Jūsu paziņojuma, izmantojot to pašu maksāšanas līdzekli, ko izmantojāt Jūs, un tas Jums neko nemaksās.",
  s5ConSpunta: "Jūs lūdzāt sākt pakalpojuma sniegšanu uzreiz, pirms beidzas 14 dienu termiņš. Ja šajās dienās atteiksieties no līguma, no Jums iekasēsim tikai summu, kas ir proporcionāla dienām, kurās pakalpojums Jums bija pieejams, un ko aprēķina no kopējās nolīgtās cenas: pārējo atmaksāsim.",
  s5SenzaSpunta: "Jūs nelūdzāt sākt pakalpojuma sniegšanu pirms 14 dienu termiņa beigām. Mēs to tomēr aktivizējām, jo mums šķiet nepareizi likt Jums gaidīt divas nedēļas pēc tam, kad maksājums jau ir veikts — un sekas ir Jums par labu: ja 14 dienu laikā atteiksieties no līguma, atmaksāsim visu summu, neieturot neko par izmantotajām dienām.",
  s5Continuativo: "Mūsu pakalpojums ir nepārtraukti sniegts digitālais pakalpojums, nevis vienreiz lejupielādējama datne: atteikuma tiesības nezūd tāpēc vien, ka pakalpojums jau ir aktīvs.",
  s6Titolo: "Atteikuma veidlapas paraugs",
  s6Avvertenza: "(aizpildiet un nosūtiet šo veidlapu tikai tad, ja vēlaties atteikties no līguma)",
  s6Destinatario: "Adresāts: {venditore}",
  s6Dichiarazione: "Es/mēs (*) paziņoju/paziņojam, ka es/mēs (*) vēlos/vēlamies atteikties no manis/mūsu (*) noslēgtā līguma par šāda pakalpojuma sniegšanu:",
  s6Ordinato: "Pasūtīšanas datums (*)/saņemšanas datums (*):",
  s6Nome: "Patērētāja(-u) vārds(-i) un uzvārds(-i):",
  s6Indirizzo: "Patērētāja(-u) adrese:",
  s6Firma: "Patērētāja(-u) paraksts (tikai tad, ja šo veidlapu nosūta papīra formātā):",
  s6Data: "Datums:",
  s6Nota: "(*) Nevajadzīgo svītrot.",
  s7Titolo: "Ko un kad Jūs atzīmējāt",
  s7Spunta1: "{data} Jūs atzīmējāt: „{spunta}“",
  s7Spunta2Si: "Un atzīmējāt arī: „{spunta}“",
  s7Spunta2No: "Tūlītējas aktivizēšanas lūgumu Jūs neatzīmējāt: rūtiņa bija tukša, un tāda arī palika.",
  s7Termini: "Jūs apstiprinājāt pakalpojuma noteikumus, versiju {versione}. Tie ir pievienoti šai vēstulei kā teksta datne: saglabājiet tos kopā ar vēstuli, jo tieši šī versija attiecas uz Jūsu līgumu.",
  s7TerminiAltraLingua: "Jūs apstiprinājāt pakalpojuma noteikumus, versiju {versione}. Tie ir pievienoti šai vēstulei kā teksta datne šādā valodā: {lingua}. Līgums pastāv tikai itāļu un angļu valodā, un noteicošā ir itāļu valodas versija. Ja vajadzīgs skaidrojums Jūsu valodā, rakstiet mums, un mēs to sniegsim.",
  s8Titolo: "Likumiskā atbilstības garantija",
  s8Garanzia: "Tāpat kā par jebkuru patērētājam pārdotu digitālo pakalpojumu, Jums ir tiesības uz likumisko atbilstības garantiju, ko paredz Itālijas Patērētāju kodeksa (Codice del Consumo) 135-octies un turpmākie panti: ja pakalpojums nedarbojas, kā solīts, varat prasīt, lai mēs nodrošinām tā atbilstību līgumam, un, ja mums tas neizdodas, saņemt cenas samazinājumu vai izbeigt līgumu, atgūstot samaksu par neizmantoto daļu.",
  s8Aggiornamenti: "Atjauninājumi, kas vajadzīgi, lai pakalpojums saglabātu atbilstību, ir iekļauti cenā visā abonementa darbības laikā.",
  s9Titolo: "Kā tas darbojas un kas tam vajadzīgs",
  s9Browser: "Immaginia darbojas atjauninātā pārlūkprogrammā (Chrome, Edge, Firefox vai Safari) datorā, planšetdatorā un telefonā: nekas nav jāinstalē un nav vajadzīga īpaša operētājsistēma.",
  s9Export: "Projektus varat eksportēt PNG, JPG, WebP, SVG un PDF formātā, kā arī saglabāt darba datni, lai to vēlāk atkal ielādētu. Jūsu plāna eksportiem mēs neuzliekam ūdenszīmes un nebloķējam lejupielādi.",
  s9Fine: "Ja kādu dienu abonementu atceļat vai pārejat uz bezmaksas plānu, projekti paliek Jūsu: tos vienmēr varat atvērt, rediģēt un lejupielādēt. Atkal sāk darboties bezmaksas plāna ierobežojumi, bet neko mēs neaizslēdzam.",
  s10Titolo: "Sūdzības un atbalsts",
  s10Reclami: "Ja rodas kāda problēma vai sūdzība, rakstiet uz {email} vai izveidojiet pieteikumu šeit: {url}. Atbildam divu darbdienu laikā.",
  s10Indirizzo: "Rakstveida sūdzību adrese sakrīt ar juridisko adresi: {indirizzo}.",
  s11Titolo: "Kas Jums pārdeva pakalpojumu",
  s11Societa: "{riga}.",
  s11Contatti: "E-pasts: {email}. Adresāta kods elektroniskajam rēķinam: {sdi}.",
};
