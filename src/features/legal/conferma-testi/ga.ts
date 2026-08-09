import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// IRLANDESE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · Ní hann do leagan oifigiúil Gaeilge de Threoir 2011/83/AE: bhí maolú i bhfeidhm ar aistriú gníomhartha AE go Gaeilge nuair a glacadh í (níor cuireadh deireadh leis go dtí 2022) agus rinneadh í a thrasuí in Éirinn le I.R. Uimh. 484/2013, atá i mBéarla amháin. Dá bhrí sin is aistriúchán dílis ón Iodái
//  · ordine.pulsante: roghnaíodh an fhoirm ainmfhoclach «Ordú le hoibleagáid íocaíochta» (mar atá san Fhraincis agus san Iodáilis). Tá an fhoirm bhriathartha «Ordaigh le hoibleagáid íocaíochta» (mar atá sa Ghearmáinis) chomh maith céanna, agus i gcleachtas na hÉireann úsáidtear an leagan Béarla «Order wi
//  · Coinníodh dhá théarma scartha d'aon turas: «aistarraingt» don cheart reachtúil (recesso, s5*/s6*) agus «cealú» do dhíothú gnáth an tsíntiúis (disdetta, s4*). Dhéanfadh «tarraingt siar» an gnó freisin ach chuirfeadh sé an dá choincheap trína chéile.
//  · «comhréireacht» a úsáideadh do «conformità» (de réir «dearbhú comhréireachta»); b'fhearr le roinnt aistritheoirí «comhlíonadh» nó «oiriúnacht».
//  · s6Titolo: «Eiseamláir foirme aistarraingthe» a roghnaíodh (téarmaíocht AE). Tá «Foirm shamplach aistarraingthe» níos soiléire don tomhaltóir agus is rogha inchosanta é.
//  · salutoCon: níor úsáideadh an fhoirm ghairmeach («A {nome}, a chara») mar nach féidir le teimpléad séimhiú ná foirm ghairmeach an ainm a chruthú — thabharfadh sé «A Marco» in ionad «A Mharco». Mar sin «Dia duit, {nome},». Níl idirdhealú tú/sibh cúirtéise sa Ghaeilge, agus mar sin úsáidtear «tú» tríd 
// ───────────────────────────────────────────────────────────────────────────
export const ga: TestiConferma = {
  oggetto: "Deimhniú ordaithe — {piano} {periodo}",
  periodoMensile: "míosúil",
  periodoAnnuale: "bliantúil",
  titolo: "Tá d'ordú deimhnithe",
  salutoCon: "Dia duit, {nome},",
  salutoSenza: "Dia duit,",
  intro: "{saluto} go raibh maith agat. Anseo thíos tá deimhniú an chonartha atá díreach déanta agat. Coinnigh é: tá an t-eolas ann a chaithfimid a thabhairt duit de réir an dlí, i bhfoirm ar féidir leat a léamh arís am ar bith, agus tá na Téarmaí ar ghlac tú leo ceangailte leis an ríomhphost seo.",
  pulsante: "Oscail Immaginia",
  piede: "Tá an ríomhphost seo á fháil agat toisc gur cheannaigh tú síntiús ar Immaginia: deimhniú d'ordaithe atá ann, ní teachtaireacht fógraíochta. Tá na Téarmaí Seirbhíse ceangailte leis, sa leagan ar ghlac tú leis.",
  s1Titolo: "Cad a cheannaigh tú",
  s1Cosa: "{piano}, síntiús {periodo}.",
  s1Descrizione: "Eagarthóir grafach is ea Immaginia a oibríonn sa bhrabhsálaí. Cuimsíonn an plean {livello}: {caratteristiche}.",
  carSpazio: "{valore} de spás do do chuid tionscadal",
  carAi: "{valore} oibríocht intleachta saorga in aghaidh na míosa",
  carBrand: "{valore} fearas branda",
  carMusica: "{valore} rian ceoil in aghaidh na míosa",
  s2Titolo: "Cé mhéad a chosnaíonn sé",
  s2Prezzo: "{importo} € {perPeriodo}, CBL san áireamh. Níl aon chostas breise ann.",
  perPeriodoMensile: "in aghaidh na míosa",
  perPeriodoAnnuale: "in aghaidh na bliana",
  s2OggiZero: "Níor ghearramar aon rud ort inniu: tá na míonna a thuill tú leis na duaiseanna á n-úsáid agat. Is é an praghas thuas an praghas a íocfaidh tú nuair a bheidh siad caite.",
  s2OggiMeno: "Ghearramar {importo} € ort inniu, mar gur bhain tú úsáid as lascaine. Is é an praghas thuas praghas an chonartha.",
  s2Rincaro: "Tar éis dhá mhí dhéag, is é {importo} € {perPeriodo} praghas na hathnuachana. Táimid á rá leat anois mar go bhfuil sé mar chuid den chonradh: ní ardú é a shocrófar níos déanaí.",
  s2Primi500: "Tá tú i measc na chéad 500 custaiméir: fanfaidh an praghas seo agat ag gach athnuachan, go dtí go gcuirfidh tú deireadh leis an síntiús.",
  s3Titolo: "Cathain a thosaíonn sé, agus conas a d'íoc tú",
  s3Data: "Ordú déanta ar {data}.",
  s3Pagamento: "D'íoc tú le cárta nó le PayPal trí Stripe, a láimhseálann an íocaíocht ar ár son: ní théann sonraí do chárta trínár bhfreastalaithe.",
  s3Attivo: "Tá an tseirbhís gníomhach láithreach: is féidir leat logáil isteach agus gach gné de do phlean a úsáid chomh luath is a fhaigheann tú an ríomhphost seo.",
  s3Rinnovo: "Tá an chéad athnuachan eile beartaithe don {data}.",
  s4Titolo: "Fad, athnuachan agus cealú",
  s4DurataMensile: "Maireann an conradh mí amháin agus athnuaitear go huathoibríoch é gach mí, go dtí go gcuirfidh tú ar ceal é.",
  s4DurataAnnuale: "Maireann an conradh bliain amháin agus athnuaitear go huathoibríoch é gach bliain, go dtí go gcuirfidh tú ar ceal é.",
  s4NessunVincolo: "Níl aon íostréimhse ann: níl tú faoi cheangal ar feadh tréimhse ar bith.",
  s4Disdetta: "Is féidir leat é a chur ar ceal am ar bith i socruithe do chuntais ({url}), le cliceáil amháin agus gan aon mhíniú a thabhairt. Tagann an cealú i bhfeidhm ag deireadh na tréimhse atá íoctha agat cheana: go dtí an lá sin leanann tú ort ag úsáid gach rud.",
  s5Titolo: "Do cheart aistarraingthe",
  s5Diritto: "Má cheannaíonn tú mar thomhaltóir, tá 14 lá agat ó rinneadh an conradh chun d'intinn a athrú, gan aon chúis a thabhairt.",
  s5Come: "Chun é a fheidhmiú, ní gá ach ráiteas soiléir uait: scríobh chuig {email} sula mbeidh na 14 lá caite. Níl foirm ar leith de dhíth — is leor aon abairt as a dtuigfear gur mian leat aistarraingt.",
  s5Rimborso: "Aisíocaimid thú laistigh de 14 lá ó do theachtaireacht, leis an modh íocaíochta céanna a d'úsáid tú, gan aon chostas ort.",
  s5ConSpunta: "D'iarr tú go gcuirfí an tseirbhís ar fáil láithreach, sula mbeadh na 14 lá caite. Má aistarraingíonn tú sna laethanta sin, ní ghearrfaimid ort ach méid atá i gcomhréir leis na laethanta a raibh an tseirbhís agat, arna ríomh ar bhonn an phraghais iomláin a comhaontaíodh: aisíocaimid an chuid eile leat.",
  s5SenzaSpunta: "Níor iarr tú orainn an tseirbhís a chur ar fáil sula mbeadh na 14 lá caite. Chuireamar ar fáil í mar sin féin, mar is éagórach linn tú a choinneáil ag fanacht coicís tar éis duit íoc — ach is chun do leasa an toradh: má aistarraingíonn tú laistigh de na 14 lá, aisíocaimid an méid iomlán leat, gan aon rud a choinneáil siar as na laethanta a d'úsáid tú.",
  s5Continuativo: "Seirbhís dhigiteach leanúnach atá againn, ní comhad a íoslódáiltear uair amháin: ní chailltear an ceart aistarraingthe díreach toisc go bhfuil an tseirbhís gníomhach cheana.",
  s6Titolo: "Eiseamláir foirme aistarraingthe",
  s6Avvertenza: "(comhlánaigh agus seol ar ais chugainn an fhoirm seo, ach amháin más mian leat aistarraingt ón gconradh)",
  s6Destinatario: "Chuig: {venditore}",
  s6Dichiarazione: "Tugaim/Tugaimid (*) fógra leis seo go n-aistarraingím/go n-aistarraingímid (*) ó mo chonradh/ár gconradh (*) maidir le soláthar na seirbhíse seo a leanas:",
  s6Ordinato: "Arna ordú ar (*)/arna fháil ar (*):",
  s6Nome: "Ainm an tomhaltóra/na dtomhaltóirí:",
  s6Indirizzo: "Seoladh an tomhaltóra/na dtomhaltóirí:",
  s6Firma: "Síniú an tomhaltóra/na dtomhaltóirí (sa chás amháin ina seoltar an fhoirm seo ar pháipéar):",
  s6Data: "Dáta:",
  s6Nota: "(*) Scrios amach an méid nach mbaineann le hábhar.",
  s7Titolo: "Cad ar chuir tú tic leis, agus cathain",
  s7Spunta1: "Chuir tú tic le seo ar {data}: «{spunta}»",
  s7Spunta2Si: "Agus chuir tú tic le seo freisin: «{spunta}»",
  s7Spunta2No: "Níor chuir tú tic leis an iarratas ar chur ar fáil láithreach: bhí an bosca folamh agus d'fhág tú folamh é.",
  s7Termini: "Ghlac tú leis na Téarmaí Seirbhíse, leagan {versione}. Tá siad ceangailte leis an ríomhphost seo mar chomhad téacs: coinnigh iad in éineacht leis, mar is iad an leagan a bhaineann le do chonradh.",
  s7TerminiAltraLingua: "Ghlac tú leis na Téarmaí Seirbhíse, leagan {versione}. Tá siad ceangailte leis an ríomhphost seo mar chomhad téacs, sa teanga seo: {lingua}. Níl an conradh ann ach in Iodáilis agus i mBéarla, agus is é an leagan Iodáilise atá barántúil. Má theastaíonn míniú uait i do theanga féin, scríobh chugainn agus tabharfaimid duit é.",
  s8Titolo: "An ráthaíocht dhlíthiúil comhréireachta",
  s8Garanzia: "Mar a tharlaíonn le gach seirbhís dhigiteach a dhíoltar le tomhaltóir, tá tú i dteideal na ráthaíochta dlíthiúla comhréireachta atá leagtha síos in airteagail 135-octies agus a leanann den Codice del Consumo (Cód Tomhaltóirí na hIodáile): mura n-oibríonn an tseirbhís mar a gealladh, is féidir leat a iarraidh orainn í a chur ina ceart agus, mura n-éiríonn linn, laghdú ar an bpraghas a fháil nó deireadh a chur leis an gconradh agus aisíoc a fháil ar an gcuid nár bhain tú tairbhe aisti.",
  s8Aggiornamenti: "Tá na nuashonruithe atá riachtanach chun an tseirbhís a choinneáil comhréireach san áireamh sa phraghas, ar feadh thréimhse iomlán an tsíntiúis.",
  s9Titolo: "Conas a oibríonn sé, agus cad a theastaíonn uait",
  s9Browser: "Oibríonn Immaginia i mbrabhsálaí atá cothrom le dáta (Chrome, Edge, Firefox nó Safari), ar ríomhaire, ar tháibléad agus ar ghuthán: níl aon rud le suiteáil agus níl gá le córas oibriúcháin ar leith.",
  s9Export: "Is féidir leat do chuid tionscadal a easpórtáil i PNG, JPG, WebP, SVG agus PDF, agus an comhad oibre a shábháil chun é a lódáil arís. Ní chuirimid comharthaí uisce ar na heaspórtálacha i do phlean agus ní chuirimid bac ar an íoslódáil.",
  s9Fine: "Má chuireann tú ar ceal lá éigin nó má aistríonn tú go dtí an plean saor in aisce, is leatsa do chuid tionscadal i gcónaí: is féidir leat iad a oscailt, a athrú agus a íoslódáil am ar bith. Tagann teorainneacha an phlean shaor in aisce i bhfeidhm arís, ach ní chuirimid glas ar aon rud.",
  s10Titolo: "Gearáin agus cabhair",
  s10Reclami: "Má bhíonn fadhb nó gearán agat, scríobh chuig {email}, nó cuir isteach iarratas ag {url}. Freagraímid laistigh de dhá lá oibre.",
  s10Indirizzo: "Is é an seoladh do ghearáin i scríbhinn seoladh na hoifige cláraithe: {indirizzo}.",
  s11Titolo: "Cé a dhíol an tseirbhís leat",
  s11Societa: "{riga}.",
  s11Contatti: "Ríomhphost: {email}. Cód faighteora don sonrasc leictreonach: {sdi}.",
};
