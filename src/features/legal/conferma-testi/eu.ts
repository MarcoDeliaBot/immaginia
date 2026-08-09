import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// BASCO — tradotto dall'italiano il 9 agosto 2026.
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
//  · `ordine.pulsante`: il basco non è lingua ufficiale UE, quindi non esiste una formulazione ufficiale del bottone dell'art. 8 §2. Ho ricalcato la formula ufficiale spagnola vigente nella CAV («Pedido con obligación de pago») → «Eskaera ordaintzeko betebeharrarekin». La variante più corta che si vede i
//  · «Recesso» → «atzera egiteko eskubidea», la resa usata dai testi di Kontsumobide. Ho scartato «uko egiteko eskubidea» (uko egin = rinunciare/abdicare): sposterebbe il senso dal ripensamento alla rinuncia a un diritto.
//  · «Disdetta/disdire» → «baja eman». È un prestito dallo spagnolo, ma è la forma che un parlante basco cerca davvero nelle impostazioni di un account; il purista «harpidetza bertan behera utzi» l'ho tenuto solo dove serviva variare. Un revisore di Iparralde potrebbe preferire «harpidetza bertan behera 
//  · IVA → «BEZ» (Balio Erantsiaren gaineko Zerga), standard nella CAV/Navarra. Un revisore del Paese Basco francese leggerebbe «TVA»: qui il venditore è italiano e il documento è unico, quindi ho tenuto BEZ.
//  · «Garanzia legale di conformità» → «adostasunaren legezko bermea». Circola anche «bat etortzearen bermea»; «adostasun» è la forma prevalente nei testi di consumo in basco, ma non c'è un termine consolidato al 100%.
//  · Registro: in basco il «tu» italiano corrisponde a «zu», che è la forma neutra standard e non suona formale. «Hi» sarebbe l'equivalente letterale del tu confidenziale ma è inaccettabile verso uno sconosciuto, e «berorika» sarebbe arcaico. Tutto il testo è in «zu».
// ───────────────────────────────────────────────────────────────────────────
export const eu: TestiConferma = {
  oggetto: "Eskaeraren berrespena — {piano}, {periodo} harpidetza",
  periodoMensile: "hileroko",
  periodoAnnuale: "urteroko",
  titolo: "Zure eskaera berretsita dago",
  salutoCon: "Kaixo {nome},",
  salutoSenza: "Kaixo,",
  intro: "{saluto} eskerrik asko. Behean duzu egin berri duzun kontratuaren berrespena. Gorde ezazu: legez eman behar dizkizugun argibideak ditu, nahi duzunean berriro irakur ditzakezun eran, eta onartu dituzun Baldintzak posta honi erantsita daude.",
  pulsante: "Ireki Immaginia",
  piede: "Posta hau jaso duzu Immaginian harpidetza bat erosi duzulako: zure eskaeraren berrespena da, ez publizitatea. Erantsita duzu Zerbitzu Baldintzen onartu duzun bertsioa.",
  s1Titolo: "Zer erosi duzun",
  s1Cosa: "{piano}, {periodo} harpidetza.",
  s1Descrizione: "Immaginia nabigatzailean bertan dabilen editore grafiko bat da. {livello} planak hau guztia hartzen du barne: {caratteristiche}.",
  carSpazio: "{valore} leku zure proiektuentzat",
  carAi: "hilean {valore} adimen artifizialeko eragiketa",
  carBrand: "{valore} marka-kit",
  carMusica: "hilean {valore} musika-pieza",
  s2Titolo: "Zenbat balio duen",
  s2Prezzo: "{perPeriodo} {importo} €, BEZa barne. Ez dago kostu gehigarririk.",
  perPeriodoMensile: "hilean",
  perPeriodoAnnuale: "urtean",
  s2OggiZero: "Gaur ez dizugu ezer kobratu: sarien bidez irabazi dituzun hilabeteak ari zara erabiltzen. Goiko prezioa hilabete horiek amaitzean ordainduko duzuna da.",
  s2OggiMeno: "Gaur {importo} € kobratu dizugu, deskontu bat erabili duzulako. Goiko prezioa kontratuko prezioa da.",
  s2Rincaro: "Hamabi hilabeteren buruan berritze-prezioa {perPeriodo} {importo} € izango da. Orain esaten dizugu, kontratuaren parte delako: ez da geroago erabakitako igoera bat.",
  s2Primi500: "Lehen 500 bezeroen artean zaude: prezio hau zeurea izango da berritzeetan ere, harpidetza eten arte.",
  s3Titolo: "Noiz hasten den eta nola ordaindu duzun",
  s3Data: "Eskaeraren data: {data}.",
  s3Pagamento: "Txartelarekin edo PayPal bidez ordaindu duzu, Stripe erabiliz; Stripek kudeatzen du ordainketa gure izenean: zure txartelaren datuak ez dira gure zerbitzarietatik pasatzen.",
  s3Attivo: "Zerbitzua berehala dago aktibo: posta hau jaso bezain laster sar zaitezke eta zure planaren funtzio guztiak erabil ditzakezu.",
  s3Rinnovo: "Hurrengo berritzea egun honetan egingo da: {data}.",
  s4Titolo: "Iraupena, berritzea eta baja",
  s4DurataMensile: "Kontratuak hilabete bat irauten du eta berez berritzen da hilero, zuk baja eman arte.",
  s4DurataAnnuale: "Kontratuak urtebete irauten du eta berez berritzen da urtero, zuk baja eman arte.",
  s4NessunVincolo: "Ez dago gutxieneko iraupenik: ez zaude epe jakin batera lotuta.",
  s4Disdetta: "Nahi duzunean eman dezakezu baja zure kontuaren ezarpenetatik ({url}), klik bakar batekin eta azalpenik eman beharrik gabe. Bajak jada ordaindu duzun aldiaren amaieran du eragina: egun horretara arte dena erabiltzen jarraituko duzu.",
  s5Titolo: "Zure atzera egiteko eskubidea",
  s5Diritto: "Kontsumitzaile gisa erosten baduzu, 14 egun dituzu kontratua egin zenuenetik iritziz aldatzeko, inolako arrazoirik eman beharrik gabe.",
  s5Come: "Erabiltzeko nahikoa da zure adierazpen argi bat: idatzi {email} helbidera 14 egunak amaitu aurretik. Ez da inprimaki berezirik behar — balio du atzera egin nahi duzula ulertzen den edozein esaldik.",
  s5Rimborso: "Zure jakinarazpenetik 14 eguneko epean itzuliko dizugu dirua, erabili duzun ordainbide berberaren bidez, zuretzat inolako kosturik gabe.",
  s5ConSpunta: "Zerbitzua berehala aktibatzeko eskatu duzu, 14 eguneko epea amaitu baino lehen. Egun horietan atzera egiten baduzu, zerbitzua izan duzun egunen araberako zati proportzionala baino ez dizugu kobratuko, adostutako prezio osoaren gainean kalkulatuta: gainerakoa itzuli egingo dizugu.",
  s5SenzaSpunta: "Ez diguzu eskatu zerbitzua 14 eguneko epea amaitu aurretik aktibatzeko. Hala ere aktibatu dugu, gaizki iruditzen zaigulako ordaindu ondoren bi aste itxaronarazi behar izatea — baina ondorioa zure alde da: 14 egunen barruan atzera egiten baduzu, zenbateko osoa itzuliko dizugu, erabili dituzun egunengatik ezer atxiki gabe.",
  s5Continuativo: "Gurea etengabeko zerbitzu digital bat da, ez behin deskargatzen den fitxategi bat: atzera egiteko eskubidea ez da galtzen zerbitzua jada aktibo egoteagatik.",
  s6Titolo: "Atzera egiteko inprimaki-eredua",
  s6Avvertenza: "(bete eta bidali iezaguzu kontratutik atzera egin nahi baduzu bakarrik)",
  s6Destinatario: "Hartzailea: {venditore}",
  s6Dichiarazione: "Honen bidez nik/guk (*) jakinarazten dut/dugu ondorengo zerbitzua emateko nire/gure (*) kontratutik atzera egiten dudala/dugula:",
  s6Ordinato: "Eskatze-data (*) / jasotze-data (*):",
  s6Nome: "Kontsumitzailearen/kontsumitzaileen izena:",
  s6Indirizzo: "Kontsumitzailearen/kontsumitzaileen helbidea:",
  s6Firma: "Kontsumitzailearen/kontsumitzaileen sinadura (inprimakia paperean bidaltzen bada bakarrik):",
  s6Data: "Data:",
  s6Nota: "(*) Ezabatu behar ez dena.",
  s7Titolo: "Zer markatu duzun, eta noiz",
  s7Spunta1: "{data}: «{spunta}» markatu zenuen.",
  s7Spunta2Si: "Eta hau ere markatu zenuen: «{spunta}»",
  s7Spunta2No: "Ez zenuen markatu berehala aktibatzeko eskaera: laukia hutsik zegoen eta hutsik utzi zenuen.",
  s7Termini: "Zerbitzu Baldintzak onartu dituzu, {versione} bertsioa. Posta honi erantsita dituzu testu-fitxategi gisa: gorde itzazu posta honekin batera, zure kontratuari aplikatzen zaion bertsioa direlako.",
  s7TerminiAltraLingua: "Zerbitzu Baldintzak onartu dituzu, {versione} bertsioa. Posta honi erantsita dituzu testu-fitxategi gisa, {lingua} hizkuntzan: kontratua italieraz eta ingelesez baino ez dago, eta italierazko bertsioa da balio duena. Zure hizkuntzan azalpenen bat behar baduzu, idatzi eta emango dizugu.",
  s8Titolo: "Adostasunaren legezko bermea",
  s8Garanzia: "Kontsumitzaile bati saltzen zaion edozein zerbitzu digitalekin bezala, adostasunaren legezko bermea duzu, Codice del Consumo delakoaren 135-octies artikuluan eta hurrengoetan aurreikusia: zerbitzuak agindu bezala funtzionatzen ez badu, hura berrezartzeko eskatu ahal diguzu eta, guk lortzen ez badugu, prezioaren beherapena edo kontratuaren amaiera lor dezakezu, erabili ez duzun zatia itzulita.",
  s8Aggiornamenti: "Zerbitzua adostasunean mantentzeko beharrezkoak diren eguneratzeak prezioaren barruan daude, harpidetzak dirauen bitartean.",
  s9Titolo: "Nola eta zerekin funtzionatzen duen",
  s9Browser: "Immaginiak nabigatzaile eguneratu batean funtzionatzen du (Chrome, Edge, Firefox edo Safari), ordenagailuan, tabletan eta telefonoan: ez dago ezer instalatu beharrik eta ez da sistema eragile jakin bat behar.",
  s9Export: "Zure proiektuak PNG, JPG, WebP, SVG eta PDF formatuetan esporta ditzakezu, eta lan-fitxategia gorde dezakezu gero berriro kargatzeko. Ez dugu ur-markarik jartzen zure planeko esportazioetan eta ez dugu deskarga blokeatzen.",
  s9Fine: "Egunen batean baja ematen baduzu edo doako planera pasatzen bazara, zure proiektuak zureak izaten jarraituko dute: beti ireki, aldatu eta deskargatu ahal izango dituzu. Doako planaren mugak berriz aplikatuko dira, baina ez dugu ezer giltzapetzen.",
  s10Titolo: "Erreklamazioak eta laguntza",
  s10Reclami: "Edozein arazo edo erreklamaziorako, idatzi {email} helbidera edo egin eskaera bat hemen: {url}. Bi lanegunen barruan erantzuten dugu.",
  s10Indirizzo: "Idatzizko erreklamazioetarako helbidea egoitzarena bera da: {indirizzo}.",
  s11Titolo: "Nork saldu dizun zerbitzua",
  s11Societa: "{riga}.",
  s11Contatti: "Posta elektronikoa: {email}. Faktura elektronikorako hartzailearen kodea: {sdi}.",
};
