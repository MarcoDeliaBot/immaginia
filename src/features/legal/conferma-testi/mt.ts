import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// MALTESE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · «ordine.pulsante»: użajt «Ordni b'obbligu ta' ħlas», il-formulazzjoni tal-verżjoni Maltija tal-art. 8(2) tad-Direttiva 2011/83/UE. Fis-suq Malti tidher ukoll il-varjant «Ordni bl-obbligu ta' ħlas» (bl-artiklu); iż-żewġ forom huma inekwivoċi, imma żammejt dik mingħajr artiklu għax hi eqreb tat-test t
//  · Ir-ringieli s6*: irriproduċejt il-formola mudell tal-Anness I parti B fil-verżjoni Maltija tad-Direttiva. Fis-s6Dichiarazione ħassart il-gamba dwar il-bejgħ ta' oġġetti («tal-bejgħ tal-oġġetti li ġejjin (*)») għax il-kuntratt hu ta' servizz biss, kif diġà għamel it-test Taljan; reviżur li jrid il-fo
//  · «rtirar» vs «kanċellazzjoni»: il-liġi Maltija ta' traspożizzjoni (Consumer Rights Regulations, S.L. 378.17) tuża «dritt ta' rtirar», imma ħafna siti kummerċjali Maltin jiktbu «dritt ta' kanċellazzjoni». Żammejt «rtirar» kullimkien fis-s5*/s6* għax hu t-terminu tal-liġi, u ħallejt «tikkanċella/kanċel
//  · «s7TerminiAltraLingua»: bil-Malti «in {lingua}» jitlob l-artiklu assimilat («bil-Malti», «bl-Ingliż»), li ma jistax jinbena fuq segnaposto. Ktibt «fil-lingwa {lingua}», korrett imma naqra aktar formali mill-bqija tat-test.
//  · «VAT inkluża» minflok traduzzjoni ta' «IVA»: f'Malta t-taxxa tissejjaħ VAT anke bil-Malti (it-terminu sħiħ «Taxxa fuq il-Valur Miżjud» jidher biss f'testi legali).
//  · It-tislima «Ċaw {nome},»: il-Malti m'għandux forma ta' kortesija obbligatorja, u l-prodott jitkellem fit-tieni persuna singular kullimkien. «Ċaw» hu informali; alternattiva aktar newtrali tkun «Bonġu {nome},», imma «Għażiż/a» kien jitlob li nagħżlu l-ġeneru tal-klijent.
// ───────────────────────────────────────────────────────────────────────────
export const mt: TestiConferma = {
  oggetto: "Konferma tal-ordni — {piano} {periodo}",
  periodoMensile: "mensili",
  periodoAnnuale: "annwali",
  titolo: "L-ordni tiegħek hija kkonfermata",
  salutoCon: "Ċaw {nome},",
  salutoSenza: "Ċaw,",
  intro: "{saluto} grazzi. Hawn taħt issib il-konferma tal-kuntratt li għadek kif ikkonkludejt. Żommha: fiha l-informazzjoni li bil-liġi rridu nagħtuk f'forma li tista' terġa' taqra meta trid, u t-Termini li aċċettajt huma mehmuża ma' din l-email.",
  pulsante: "Iftaħ Immaginia",
  piede: "Qed tirċievi din l-email għax xtrajt abbonament fuq Immaginia: hija l-konferma tal-ordni tiegħek, mhux messaġġ ta' reklamar. Mehmuża magħha ssib it-Termini tas-Servizz fil-verżjoni li aċċettajt.",
  s1Titolo: "X'xtrajt",
  s1Cosa: "{piano}, abbonament {periodo}.",
  s1Descrizione: "Immaginia hu editur grafiku li jaħdem fil-browser. Il-pjan {livello} jinkludi: {caratteristiche}.",
  carSpazio: "{valore} ta' spazju għall-proġetti tiegħek",
  carAi: "{valore} operazzjonijiet ta' intelliġenza artifiċjali fix-xahar",
  carBrand: "{valore} kits tal-marka",
  carMusica: "{valore} traċċi mużikali fix-xahar",
  s2Titolo: "Kemm tiswa",
  s2Prezzo: "{importo} € {perPeriodo}, VAT inkluża. M'hemmx spejjeż addizzjonali.",
  perPeriodoMensile: "fix-xahar",
  perPeriodoAnnuale: "fis-sena",
  s2OggiZero: "Illum ma ddebitajniek xejn: qed tuża x-xhur li rbaħt bil-premjijiet. Il-prezz ta' hawn fuq hu dak li tħallas meta jispiċċaw.",
  s2OggiMeno: "Illum iddebitajniek {importo} €, għax użajt skont. Il-prezz ta' hawn fuq hu dak tal-kuntratt.",
  s2Rincaro: "Wara tnax-il xahar il-prezz tat-tiġdid isir {importo} € {perPeriodo}. Qed ngħidulek issa għax jagħmel parti mill-kuntratt: mhuwiex żieda deċiża wara.",
  s2Primi500: "Int fost l-ewwel 500 klijent: dan il-prezz jibqa' tiegħek anke fit-tiġdidiet, sakemm ma twaqqafx l-abbonament.",
  s3Titolo: "Meta jibda u kif ħallast",
  s3Data: "Ordni tal-{data}.",
  s3Pagamento: "Ħallast b'karta jew b'PayPal permezz ta' Stripe, li jieħu ħsieb il-ħlas għalina: id-data tal-karta tiegħek ma tgħaddix mis-servers tagħna.",
  s3Attivo: "Is-servizz hu attiv mill-ewwel: tista' tidħol u tuża l-funzjonijiet kollha tal-pjan tiegħek hekk kif tirċievi din l-email.",
  s3Rinnovo: "It-tiġdid li jmiss hu previst għall-{data}.",
  s4Titolo: "Tul, tiġdid u kanċellazzjoni",
  s4DurataMensile: "Il-kuntratt idum xahar u jiġġedded waħdu kull xahar, sakemm ma tikkanċellahx.",
  s4DurataAnnuale: "Il-kuntratt idum sena u jiġġedded waħdu kull sena, sakemm ma tikkanċellahx.",
  s4NessunVincolo: "M'hemm l-ebda tul minimu: m'intix marbut għal ebda perjodu.",
  s4Disdetta: "Tista' tikkanċella meta trid mill-issettjar tal-kont tiegħek ({url}), bi klikk waħda u mingħajr ma trid tagħti spjegazzjonijiet. Il-kanċellazzjoni tidħol fis-seħħ fi tmiem il-perjodu li diġà ħallast: sa dakinhar tibqa' tuża kollox.",
  s5Titolo: "Id-dritt ta' rtirar tiegħek",
  s5Diritto: "Jekk tixtri bħala konsumatur għandek 14-il jum mill-konklużjoni tal-kuntratt biex tbiddel fehmtek, mingħajr ma trid tagħti l-ebda raġuni.",
  s5Come: "Biex teżerċitah biżżejjed dikjarazzjoni espliċita tiegħek: ikteb lil {email} qabel ma jgħaddu l-14-il jum. Ma hemmx bżonn formola partikolari — tajba kwalunkwe frażi li minnha jinftiehem li trid tirtira.",
  s5Rimborso: "Nirrimborsawk fi żmien 14-il jum mill-komunikazzjoni tiegħek, bl-istess mezz ta' ħlas li użajt, mingħajr l-ebda spiża għalik.",
  s5ConSpunta: "Int tlabt li s-servizz jiġi attivat mill-ewwel, qabel ma jiskadu l-14-il jum. Jekk tirtira f'dawk il-jiem tħallas biss ammont proporzjonat għall-jiem li fihom kellek is-servizz, ikkalkulat fuq il-prezz totali miftiehem: il-bqija nroddulek lura.",
  s5SenzaSpunta: "Ma tlabtniex li nattivaw is-servizz qabel ma jiskadu l-14-il jum. Attivajnieh xorta, għax jidhrilna ħażin li nġagħluk tistenna ġimagħtejn wara li ħallast — imma l-konsegwenza hi favurik: jekk tirtira fi żmien l-14-il jum inroddulek l-ammont kollu, mingħajr ma nżommu xejn għall-jiem li użajt.",
  s5Continuativo: "Is-servizz tagħna hu servizz diġitali kontinwu, mhux fajl li titniżżel darba: id-dritt ta' rtirar ma jintilifx għax is-servizz diġà huwa attiv.",
  s6Titolo: "Formola mudell ta' rtirar",
  s6Avvertenza: "(imla u rritorna din il-formola biss jekk tixtieq tirtira mill-kuntratt)",
  s6Destinatario: "Lil: {venditore}",
  s6Dichiarazione: "Jien/Aħna (*) b'dan navża/navżaw (*) li jien/aħna (*) nirtira/nirtiraw (*) mill-kuntratt tiegħi/tagħna (*) għall-forniment tas-servizz li ġej:",
  s6Ordinato: "Ordnat fi (*)/irċevut fi (*):",
  s6Nome: "Isem tal-konsumatur(i):",
  s6Indirizzo: "Indirizz tal-konsumatur(i):",
  s6Firma: "Firma tal-konsumatur(i) (biss jekk din il-formola tiġi notifikata fuq karta):",
  s6Data: "Data:",
  s6Nota: "(*) Ħassar kif xieraq.",
  s7Titolo: "X'immarkajt, u meta",
  s7Spunta1: "Fil-{data} immarkajt: «{spunta}»",
  s7Spunta2Si: "U mmarkajt ukoll: «{spunta}»",
  s7Spunta2No: "Ma mmarkajtx it-talba għal attivazzjoni immedjata: il-kaxxa kienet vojta u ħallejtha vojta.",
  s7Termini: "Aċċettajt it-Termini tas-Servizz, verżjoni {versione}. Issibhom mehmuża ma' din l-email bħala fajl tat-test: żommhom flimkien magħha, għax huma l-verżjoni applikabbli għall-kuntratt tiegħek.",
  s7TerminiAltraLingua: "Aċċettajt it-Termini tas-Servizz, verżjoni {versione}. Issibhom mehmuża ma' din l-email bħala fajl tat-test, fil-lingwa {lingua}: il-kuntratt jeżisti biss bit-Taljan u bl-Ingliż, u l-verżjoni Taljana hi dik li tgħodd. Jekk għandek bżonn spjegazzjoni bil-lingwa tiegħek, iktbilna u nagħtuhielek.",
  s8Titolo: "Il-garanzija legali ta' konformità",
  s8Garanzia: "Bħal għal kull servizz diġitali mibjugħ lil konsumatur, għandek dritt għall-garanzija legali ta' konformità prevista mill-articoli 135-octies e seguenti del Codice del Consumo: jekk is-servizz ma jaħdimx kif imwiegħed, tista' titlobna nreġġgħuh f'sikktu u, jekk ma nirnexxux, tikseb tnaqqis fil-prezz jew it-tmiem tal-kuntratt bir-rimborż tal-parti li ma gawdejtx.",
  s8Aggiornamenti: "L-aġġornamenti meħtieġa biex is-servizz jibqa' konformi huma inklużi fil-prezz, għat-tul kollu tal-abbonament.",
  s9Titolo: "Kif jaħdem u b'xiex",
  s9Browser: "Immaginia jaħdem f'browser aġġornat (Chrome, Edge, Firefox jew Safari), fuq kompjuter, tablet u telefon: m'hemm xejn x'tinstalla u ma għandekx bżonn sistema operattiva partikolari.",
  s9Export: "Tista' tesporta l-proġetti tiegħek f'PNG, JPG, WebP, SVG u PDF, u tissejvja l-fajl tax-xogħol biex terġa' ttellgħu. Ma npoġġux marki tal-ilma fuq l-esportazzjonijiet tal-pjan tiegħek u ma nimblukkawx id-download.",
  s9Fine: "Jekk xi darba tikkanċella jew tgħaddi għall-pjan b'xejn, il-proġetti tiegħek jibqgħu tiegħek: dejjem tista' tiftaħhom, timmodifikahom u tniżżilhom. Jerġgħu jgħoddu l-limiti tal-pjan b'xejn, imma ma nsakkru xejn.",
  s10Titolo: "Ilmenti u għajnuna",
  s10Reclami: "Għal kull problema jew ilment ikteb lil {email}, jew iftaħ talba minn {url}. Inwieġbu fi żmien jumejn tax-xogħol.",
  s10Indirizzo: "L-indirizz għall-ilmenti bil-miktub hu l-istess tas-sede: {indirizzo}.",
  s11Titolo: "Min biegħlek is-servizz",
  s11Societa: "{riga}.",
  s11Contatti: "Posta elettronika: {email}. Kodiċi tad-destinatarju għall-fattura elettronika: {sdi}.",
};
