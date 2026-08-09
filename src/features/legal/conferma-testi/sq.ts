import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// ALBANESE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · «Recesso» è reso con «tërheqje (nga kontrata)», la formula usata dalla legge kosovara sulla tutela del consumatore (Ligji 06/L-034) che recepisce la 2011/83/UE. La legge albanese 9902/2008 e parte della pratica notarile usano invece «heqje dorë nga kontrata»; un revisore di Tirana potrebbe preferire
//  · L'albanese non è lingua ufficiale UE: né Albania né Kosovo hanno una formulazione vincolante per il pulsante dell'art. 8 §2. Ho scritto «Porosit me detyrim pagese» (verbo, come il tedesco). La variante nominale «Porosi me detyrim pagese», più vicina alla lettera dell'italiano, è ugualmente difendibi
//  · Le righe s6* sono una traduzione fedele dall'italiano, non una versione ufficiale: il modulo tipo non esiste in albanese in una Gazzetta UE. All'interno del modulo ho usato l'imperativo di cortesia («Fshini»), mentre il resto della mail e l'avvertenza danno del tu: è un allegato di legge e in albane
//  · «Fa fede» non ha equivalente esatto: ho scritto «versioni në italisht është ai që vlen juridikisht» (è la versione che ha valore giuridico). Alternative viste in pratica: «prevalon» o «ka përparësi», che però suggeriscono un conflitto fra testi anziché l'esistenza di un solo testo autentico.
//  · «Browser» è reso con «shfletues» ovunque. Molti utenti albanesi dicono «browser» e un revisore potrebbe chiedere il prestito; ho preferito la parola albanese perché in un documento contrattuale deve essere comprensibile anche a chi non è del settore. I nomi Chrome, Edge, Firefox, Safari restano inva
//  · In carBrand ho lasciato «kit marke» invariato al singolare: l'albanese vorrebbe il plurale dopo un numerale («kite»), ma {valore} può essere anche una parola («të pakufizuara») e la concordanza si romperebbe. Stessa logica per carSpazio e carMusica.
// ───────────────────────────────────────────────────────────────────────────
export const sq: TestiConferma = {
  oggetto: "Konfirmim porosie — {piano} {periodo}",
  periodoMensile: "mujor",
  periodoAnnuale: "vjetor",
  titolo: "Porosia jote është konfirmuar",
  salutoCon: "Përshëndetje {nome},",
  salutoSenza: "Përshëndetje,",
  intro: "{saluto} faleminderit. Më poshtë gjen konfirmimin e kontratës që sapo ke lidhur. Ruaje: përmban informacionet që sipas ligjit duhet të të japim në një formë që ti të mund t'i rilexosh kur të duash, dhe Kushtet që ke pranuar janë bashkëngjitur këtij emaili.",
  pulsante: "Hap Immaginia",
  piede: "E merr këtë email sepse ke blerë një abonim në Immaginia: është konfirmimi i porosisë sate, jo një mesazh reklamues. Bashkëngjitur gjen Kushtet e Shërbimit në versionin që ke pranuar.",
  s1Titolo: "Çfarë ke blerë",
  s1Cosa: "{piano}, abonim {periodo}.",
  s1Descrizione: "Immaginia është një editor grafik që funksionon në shfletues. Plani {livello} përfshin: {caratteristiche}.",
  carSpazio: "{valore} hapësirë për projektet e tua",
  carAi: "{valore} veprime me inteligjencë artificiale në muaj",
  carBrand: "{valore} kit marke",
  carMusica: "{valore} pjesë muzikore në muaj",
  s2Titolo: "Sa kushton",
  s2Prezzo: "{importo} € {perPeriodo}, me TVSH të përfshirë. Nuk ka kosto shtesë.",
  perPeriodoMensile: "në muaj",
  perPeriodoAnnuale: "në vit",
  s2OggiZero: "Sot nuk të kemi ngarkuar asgjë: po përdor muajt që ke fituar me shpërblimet. Çmimi më sipër është ai që do të paguash kur ata të mbarojnë.",
  s2OggiMeno: "Sot të kemi ngarkuar {importo} €, sepse ke përdorur një zbritje. Çmimi më sipër është ai i kontratës.",
  s2Rincaro: "Pas dymbëdhjetë muajsh çmimi i rinovimit bëhet {importo} € {perPeriodo}. Po ta themi që tani sepse është pjesë e kontratës: nuk është një rritje e vendosur më vonë.",
  s2Primi500: "Je mes 500 klientëve të parë: ky çmim mbetet i yti edhe në rinovime, derisa të ndërpresësh abonimin.",
  s3Titolo: "Kur fillon dhe si ke paguar",
  s3Data: "Porosi e datës {data}.",
  s3Pagamento: "Ke paguar me kartë ose me PayPal nëpërmjet Stripe, që e menaxhon pagesën për ne: të dhënat e kartës sate nuk kalojnë nëpër serverët tanë.",
  s3Attivo: "Shërbimi është aktiv menjëherë: mund të hysh dhe të përdorësh të gjitha funksionet e planit tënd sapo ta marrësh këtë email.",
  s3Rinnovo: "Rinovimi i ardhshëm është parashikuar për {data}.",
  s4Titolo: "Kohëzgjatja, rinovimi dhe anulimi",
  s4DurataMensile: "Kontrata zgjat një muaj dhe rinovohet vetë çdo muaj, derisa ta anulosh.",
  s4DurataAnnuale: "Kontrata zgjat një vit dhe rinovohet vetë çdo vit, derisa ta anulosh.",
  s4NessunVincolo: "Nuk ka asnjë kohëzgjatje minimale: nuk je i lidhur për asnjë periudhë.",
  s4Disdetta: "Mund ta anulosh kur të duash nga cilësimet e llogarisë sate ({url}), me një klikim dhe pa dhënë shpjegime. Anulimi hyn në fuqi në fund të periudhës që ke paguar tashmë: deri atë ditë vazhdon të përdorësh gjithçka.",
  s5Titolo: "E drejta jote e tërheqjes nga kontrata",
  s5Diritto: "Nëse blen si konsumator, ke 14 ditë nga lidhja e kontratës për të ndryshuar mendje, pa qenë nevoja të japësh asnjë arsye.",
  s5Come: "Për ta ushtruar mjafton një deklaratë e qartë e jotja: shkruaj te {email} para se të mbarojnë 14 ditët. Nuk duhet ndonjë formular i posaçëm — vlen çdo fjali nga e cila kuptohet se dëshiron të tërhiqesh.",
  s5Rimborso: "Të rimbursojmë brenda 14 ditësh nga njoftimi yt, me të njëjtën mënyrë pagese që ke përdorur, pa asnjë kosto për ty.",
  s5ConSpunta: "Ke kërkuar ta aktivizojmë shërbimin menjëherë, para se të mbarojnë 14 ditët. Nëse tërhiqesh brenda atyre ditëve, të ngarkojmë vetëm shumën në përpjesëtim me ditët gjatë të cilave e ke pasur shërbimin, të llogaritur mbi çmimin total të rënë dakord: pjesën tjetër ta kthejmë.",
  s5SenzaSpunta: "Nuk na ke kërkuar ta aktivizojmë shërbimin para se të mbarojnë 14 ditët. Ne e kemi aktivizuar njësoj, sepse na duket gabim të të lëmë të presësh dy javë pasi ke paguar — por pasoja është në favorin tënd: nëse tërhiqesh brenda 14 ditëve, ta kthejmë të gjithë shumën, pa mbajtur asgjë për ditët që ke përdorur.",
  s5Continuativo: "Yni është një shërbim dixhital i vazhdueshëm, jo një skedar që shkarkohet një herë: e drejta e tërheqjes nuk humbet për faktin që shërbimi është tashmë aktiv.",
  s6Titolo: "Formular standard i tërheqjes",
  s6Avvertenza: "(plotësoje dhe na e dërgo vetëm nëse dëshiron të tërhiqesh nga kontrata)",
  s6Destinatario: "Marrësi: {venditore}",
  s6Dichiarazione: "Me këtë njoftim, unë/ne (*) njoftoj/njoftojmë tërheqjen nga kontrata ime/jonë (*) për ofrimin e shërbimit të mëposhtëm:",
  s6Ordinato: "Porositur më (*) / marrë më (*):",
  s6Nome: "Emri i konsumatorit/konsumatorëve:",
  s6Indirizzo: "Adresa e konsumatorit/konsumatorëve:",
  s6Firma: "Nënshkrimi i konsumatorit/konsumatorëve (vetëm nëse formulari dërgohet në letër):",
  s6Data: "Data:",
  s6Nota: "(*) Fshini atë që nuk vlen.",
  s7Titolo: "Çfarë ke shënuar, dhe kur",
  s7Spunta1: "Më {data} ke shënuar: «{spunta}»",
  s7Spunta2Si: "Dhe ke shënuar edhe: «{spunta}»",
  s7Spunta2No: "Nuk e ke shënuar kërkesën për aktivizim të menjëhershëm: kutiza ishte bosh dhe e ke lënë bosh.",
  s7Termini: "Ke pranuar Kushtet e Shërbimit, versioni {versione}. I gjen bashkëngjitur këtij emaili si skedar teksti: ruaji bashkë me të, sepse janë versioni që zbatohet për kontratën tënde.",
  s7TerminiAltraLingua: "Ke pranuar Kushtet e Shërbimit, versioni {versione}. I gjen bashkëngjitur këtij emaili si skedar teksti, në {lingua}: kontrata ekziston vetëm në italisht dhe në anglisht, dhe versioni në italisht është ai që vlen juridikisht. Nëse të duhet një shpjegim në gjuhën tënde, na shkruaj dhe ta japim.",
  s8Titolo: "Garancia ligjore e konformitetit",
  s8Garanzia: "Si për çdo shërbim dixhital të shitur një konsumatori, ke të drejtën e garancisë ligjore të konformitetit të parashikuar nga nenet 135-octies e në vijim të Codice del Consumo italian: nëse shërbimi nuk funksionon siç është premtuar, mund të na kërkosh ta rivendosim dhe, nëse nuk ia dalim, të marrësh një ulje të çmimit ose përfundimin e kontratës me rimbursimin e pjesës që nuk e ke përdorur.",
  s8Aggiornamenti: "Përditësimet e nevojshme për ta mbajtur shërbimin në konformitet janë të përfshira në çmim, për gjithë kohëzgjatjen e abonimit.",
  s9Titolo: "Si funksionon dhe me çfarë",
  s9Browser: "Immaginia funksionon në një shfletues të përditësuar (Chrome, Edge, Firefox ose Safari), në kompjuter, tablet dhe telefon: nuk ka asgjë për të instaluar dhe nuk duhet ndonjë sistem operativ i posaçëm.",
  s9Export: "Projektet e tua mund t'i eksportosh në PNG, JPG, WebP, SVG dhe PDF, dhe mund të ruash skedarin e punës për ta ringarkuar. Nuk vendosim filigranë mbi eksportimet e planit tënd dhe nuk e bllokojmë shkarkimin.",
  s9Fine: "Nëse një ditë e anulon abonimin ose kalon në planin falas, projektet e tua mbeten të tuat: mund t'i hapësh, t'i modifikosh dhe t'i shkarkosh gjithmonë. Rikthehen kufijtë e planit falas, por nuk mbyllim asgjë me çelës.",
  s10Titolo: "Ankesat dhe asistenca",
  s10Reclami: "Për çdo problem ose ankesë shkruaj te {email}, ose hap një kërkesë nga {url}. Përgjigjemi brenda dy ditësh pune.",
  s10Indirizzo: "Adresa për ankesat me shkrim është e njëjta me atë të selisë: {indirizzo}.",
  s11Titolo: "Kush ta ka shitur shërbimin",
  s11Societa: "{riga}.",
  s11Contatti: "Posta elektronike: {email}. Kodi i marrësit për faturën elektronike: {sdi}.",
};
