import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// RUMENO — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 12 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · `ordine.pulsante`: în România art. 8 §2 este transpus prin art. 8 alin. (2) din OUG 34/2014, care cere ca butonul să fie etichetat «Comandă cu obligație de plată» sau o formulare echivalentă lipsită de ambiguitate. Am folosit exact formularea din ordonanță. Varianta care circulă în practica magazine
//  · `s6*`: formularul tip este anexa I partea B din Directiva 2011/83/UE, publicată în română în JOUE, și este reluat în anexa la OUG 34/2014. Cele două versiuni diferă în detalii minore de punctuație/ordine («Către:» vs «Către domnul/doamna»); am urmat versiunea JOUE, care este textul oficial în limba 
//  · `s5*` — «recesso»: în română termenul legal este «retragere» (dreptul de retragere), nu «reziliere». Am rezervat «reziliere/a rezilia» pentru `disdetta` (încetarea abonamentului la termen), ca să nu se confunde cele două figuri juridice, care în textul italian sunt distincte.
//  · `s5ConSpunta`: am scris «suma proporțională cu zilele în care ai avut serviciul, calculată pe baza prețului total convenit» — formularea legală românească (art. 14 alin. (3) OUG 34/2014) spune «proporțional cu ceea ce s-a furnizat până în momentul în care consumatorul a informat comerciantul, în rap
//  · `s7TerminiAltraLingua`: «fa fede» nu are echivalent scurt în română; am folosit «face fidem», formulă folosită în textele juridice românești. O alternativă mai simplă și mai apropiată de tonul produsului ar fi «este cea care prevalează» sau «este cea autentică».
//  · `s8Garanzia`: conform vincolo 9 am lăsat neatinsă trimiterea normativă italiană («articoli 135-octies e seguenti del Codice del Consumo»), traducând doar cuvintele din jur. Rezultatul este un fragment în italiană într-o frază românească: dacă se preferă, se poate adăuga între paranteze «(Codul consu
// ───────────────────────────────────────────────────────────────────────────
export const ro: TestiConferma = {
  oggetto: "Confirmarea comenzii — {piano} {periodo}",
  periodoMensile: "lunar",
  periodoAnnuale: "anual",
  titolo: "Comanda ta este confirmată",
  salutoCon: "Bună, {nome},",
  salutoSenza: "Bună,",
  intro: "{saluto} îți mulțumim. Mai jos găsești confirmarea contractului pe care tocmai l-ai încheiat. Păstreaz-o: conține informațiile pe care legea ne obligă să ți le dăm într-o formă pe care s-o poți reciti oricând, iar Termenii pe care i-ai acceptat sunt atașați la acest e-mail.",
  pulsante: "Deschide Immaginia",
  piede: "Primești acest e-mail pentru că ai cumpărat un abonament pe Immaginia: este confirmarea comenzii tale, nu un mesaj publicitar. În atașament găsești Termenii Serviciului în versiunea pe care ai acceptat-o.",
  s1Titolo: "Ce ai cumpărat",
  s1Cosa: "{piano}, abonament {periodo}.",
  s1Descrizione: "Immaginia este un editor grafic care funcționează în browser. Planul {livello} include: {caratteristiche}.",
  carSpazio: "{valore} spațiu pentru proiectele tale",
  carAi: "{valore} operațiuni de inteligență artificială pe lună",
  carBrand: "{valore} kituri de brand",
  carMusica: "{valore} piese muzicale pe lună",
  s2Titolo: "Cât costă",
  s2Prezzo: "{importo} € {perPeriodo}, TVA inclus. Nu există costuri suplimentare.",
  perPeriodoMensile: "pe lună",
  perPeriodoAnnuale: "pe an",
  s2OggiZero: "Astăzi nu ai plătit nimic: folosești lunile pe care le-ai câștigat prin recompense. Prețul de mai sus este cel pe care îl vei plăti când acestea se termină.",
  s2OggiMeno: "Astăzi ai plătit {importo} €, pentru că ai folosit o reducere. Prețul de mai sus este cel din contract.",
  s2Rincaro: "După douăsprezece luni, prețul de reînnoire devine {importo} € {perPeriodo}. Ți-o spunem de pe acum pentru că face parte din contract: nu este o majorare hotărâtă ulterior.",
  s2Primi500: "Ești printre primii 500 de clienți: acest preț rămâne al tău și la reînnoiri, atât timp cât nu întrerupi abonamentul.",
  s3Titolo: "Când începe și cum ai plătit",
  s3Data: "Comandă din {data}.",
  s3Pagamento: "Ai plătit cu cardul sau prin PayPal prin intermediul Stripe, care gestionează plata pentru noi: datele cardului tău nu trec prin serverele noastre.",
  s3Attivo: "Serviciul este activ imediat: poți intra și folosi toate funcțiile planului tău de îndată ce primești acest e-mail.",
  s3Rinnovo: "Următoarea reînnoire este prevăzută pentru {data}.",
  s4Titolo: "Durată, reînnoire și reziliere",
  s4DurataMensile: "Contractul durează o lună și se reînnoiește automat în fiecare lună, până când îl reziliezi.",
  s4DurataAnnuale: "Contractul durează un an și se reînnoiește automat în fiecare an, până când îl reziliezi.",
  s4NessunVincolo: "Nu există o durată minimă: nu ești legat pentru nicio perioadă.",
  s4Disdetta: "Poți rezilia oricând din setările contului tău ({url}), cu un clic și fără să dai explicații. Rezilierea produce efecte la sfârșitul perioadei pe care ai plătit-o deja: până în acea zi continui să folosești tot.",
  s5Titolo: "Dreptul tău de retragere",
  s5Diritto: "Dacă cumperi în calitate de consumator, ai 14 zile de la încheierea contractului ca să te răzgândești, fără să fie nevoie să dai vreo justificare.",
  s5Come: "Ca să îl exerciți e suficientă o declarație explicită din partea ta: scrie la {email} înainte să se termine cele 14 zile. Nu e nevoie de un formular anume — e bună orice frază din care se înțelege că vrei să te retragi.",
  s5Rimborso: "Îți restituim banii în termen de 14 zile de la comunicarea ta, cu aceeași modalitate de plată pe care ai folosit-o, fără niciun cost pentru tine.",
  s5ConSpunta: "Ai cerut să activăm serviciul imediat, înainte de expirarea celor 14 zile. Dacă te retragi în acele zile, îți reținem doar suma proporțională cu zilele în care ai avut serviciul, calculată pe baza prețului total convenit: restul ți-l restituim.",
  s5SenzaSpunta: "Nu ne-ai cerut să activăm serviciul înainte de expirarea celor 14 zile. L-am activat oricum, pentru că ni se pare greșit să te punem să aștepți două săptămâni după ce ai plătit — dar consecința e în favoarea ta: dacă te retragi în cele 14 zile, îți restituim întreaga sumă, fără să reținem nimic pentru zilele pe care le-ai folosit.",
  s5Continuativo: "Noi oferim un serviciu digital continuu, nu un fișier care se descarcă o singură dată: dreptul de retragere nu se pierde prin faptul că serviciul este deja activ.",
  s6Titolo: "Model de formular de retragere",
  s6Avvertenza: "(prezentul formular se trimite înapoi completat doar dacă doriți să vă retrageți din contract)",
  s6Destinatario: "Către: {venditore}",
  s6Dichiarazione: "Vă informez/Vă informăm (*) prin prezenta cu privire la retragerea mea/noastră (*) din contractul referitor la prestarea următorului serviciu:",
  s6Ordinato: "Comandat la data de (*) / primit la data de (*):",
  s6Nome: "Numele consumatorului/consumatorilor:",
  s6Indirizzo: "Adresa consumatorului/consumatorilor:",
  s6Firma: "Semnătura consumatorului/consumatorilor (doar în cazul în care formularul este trimis pe hârtie):",
  s6Data: "Data:",
  s6Nota: "(*) A se elimina mențiunea inutilă.",
  s7Titolo: "Ce ai bifat și când",
  s7Spunta1: "Pe {data} ai bifat: «{spunta}»",
  s7Spunta2Si: "Și ai bifat și: «{spunta}»",
  s7Spunta2No: "Nu ai bifat cererea de activare imediată: căsuța era goală și ai lăsat-o goală.",
  s7Termini: "Ai acceptat Termenii Serviciului, versiunea {versione}. Îi găsești atașați la acest e-mail ca fișier text: păstrează-i împreună cu el, pentru că sunt versiunea aplicabilă contractului tău.",
  s7TerminiAltraLingua: "Ai acceptat Termenii Serviciului, versiunea {versione}. Îi găsești atașați la acest e-mail ca fișier text, în {lingua}: contractul există doar în italiană și în engleză, iar versiunea italiană este cea care prevalează. Dacă ai nevoie de o explicație în limba ta, scrie-ne și ți-o dăm.",
  s8Titolo: "Garanția legală de conformitate",
  s8Garanzia: "Ca pentru orice serviciu digital vândut unui consumator, ai dreptul la garanția legală de conformitate prevăzută la articolele 135-octies și următoarele din Codul consumului italian: dacă serviciul nu funcționează așa cum a fost promis, ne poți cere să îl aducem în conformitate și, dacă nu reușim, poți obține o reducere de preț sau încetarea contractului cu restituirea părții de care nu ai beneficiat.",
  s8Aggiornamenti: "Actualizările necesare pentru menținerea conformității serviciului sunt incluse în preț, pe toată durata abonamentului.",
  s9Titolo: "Cum funcționează și cu ce",
  s9Browser: "Immaginia funcționează într-un browser actualizat (Chrome, Edge, Firefox sau Safari), pe computer, tabletă și telefon: nu e nimic de instalat și nu e nevoie de un sistem de operare anume.",
  s9Export: "Poți exporta proiectele tale în PNG, JPG, WebP, SVG și PDF și poți salva fișierul de lucru ca să îl reîncarci. Nu punem filigrane pe exporturile planului tău și nu blocăm descărcarea.",
  s9Fine: "Dacă într-o zi reziliezi sau treci la planul gratuit, proiectele tale rămân ale tale: poți oricând să le deschizi, să le modifici și să le descarci. Revin limitele planului gratuit, dar nu punem nimic sub cheie.",
  s10Titolo: "Reclamații și asistență",
  s10Reclami: "Pentru orice problemă sau reclamație scrie la {email} sau deschide o solicitare din {url}. Răspundem în două zile lucrătoare.",
  s10Indirizzo: "Adresa pentru reclamațiile scrise este aceeași cu cea a sediului: {indirizzo}.",
  s11Titolo: "Cine ți-a vândut serviciul",
  s11Societa: "{riga}.",
  s11Contatti: "Poștă electronică: {email}. Cod destinatar pentru factura electronică: {sdi}.",
};
