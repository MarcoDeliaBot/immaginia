import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// FINLANDESE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 2 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · ordine.pulsante: käytin kuluttajansuojalain 6 luvun 12 §:n sanamuotoa ”Tilaus, jota seuraa maksuvelvollisuus”, joka on direktiivin 8 art. 2 kohdan virallinen suomennos. Moni suomalainen verkkokauppa käyttää muotoa ”Vahvista maksullinen tilaus”; se on lain sallima ”vastaava yksiselitteinen ilmaisu”, 
//  · s6*-rivit: käytin direktiivin 2011/83/EU liitteen I osan B virallista suomenkielistä sanamuotoa, joka teitittelee (”Täyttäkää ja palauttakaa…”, ”haluan/haluamme”). Se poikkeaa muun tekstin sinuttelevasta sävystä. Sävyn yhtenäisyys hävisi tässä tarkoituksella: ohje 4 velvoittaa viralliseen muotoiluun
//  · s6Dichiarazione: virallisessa mallissa on molemmat vaihtoehdot (tavaroiden toimittaminen / palvelun suorittaminen). Jätin tavaravaihtoehdon pois, koska Immaginia myy vain palvelua, kuten italiankielinen alkuteksti tekee.
//  · s8Titolo / s8Garanzia: italian ”garanzia legale di conformità” -käsitteelle ei ole täsmällistä suomalaista vastinetta. Valitsin vakiintuneen ”lakisääteinen virhevastuu”; kirjaimellisempi vaihtoehto olisi ”sopimuksenmukaisuutta koskeva lakisääteinen vastuu”, joka on raskaampi lukea.
//  · Erottelin kaksi eri asiaa eri sanoilla: 14 päivän oikeus on ”peruuttaminen” (peruuttamisoikeus) ja tilauksen lopettaminen on ”irtisanominen”. Italiassa molemmat ovat lähellä toisiaan (recesso / disdetta), ja sekaannus olisi tässä juuri se virhe, jota vältetään.
//  · {periodo}: käänsin arvot substantiiveiksi ”kuukausitilaus” / ”vuositilaus” enkä adjektiiveiksi, koska suomessa paikkamerkkiä ei voi taivuttaa. Siksi s1Cosa on ”{piano}, {periodo}.” ilman erillistä sanaa ”tilaus” — se on jo paikkamerkin arvossa. Sama syy koskee muotoja ”{livello}-tilaukseen sisältyy”
// ───────────────────────────────────────────────────────────────────────────
export const fi: TestiConferma = {
  oggetto: "Tilausvahvistus — {piano} {periodo}",
  periodoMensile: "kuukausitilaus",
  periodoAnnuale: "vuositilaus",
  titolo: "Tilauksesi on vahvistettu",
  salutoCon: "Hei {nome},",
  salutoSenza: "Hei,",
  intro: "{saluto} kiitos. Alta löydät vahvistuksen sopimuksesta, jonka juuri teit. Säilytä se: siinä ovat tiedot, jotka meidän on lain mukaan annettava sinulle sellaisessa muodossa, että voit lukea ne uudelleen milloin haluat. Hyväksymäsi käyttöehdot ovat tämän viestin liitteenä.",
  pulsante: "Avaa Immaginia",
  piede: "Saat tämän viestin, koska ostit tilauksen Immaginiasta: tämä on tilausvahvistuksesi, ei mainos. Liitteenä ovat käyttöehdot siinä versiossa, jonka hyväksyit.",
  s1Titolo: "Mitä ostit",
  s1Cosa: "{piano}, {periodo}.",
  s1Descrizione: "Immaginia on graafinen editori, joka toimii selaimessa. {livello}-tilaukseen sisältyy: {caratteristiche}.",
  carSpazio: "{valore} tallennustilaa projekteillesi",
  carAi: "{valore} tekoälytoimintoa kuukaudessa",
  carBrand: "{valore} brändipakettia",
  carMusica: "{valore} musiikkikappaletta kuukaudessa",
  s2Titolo: "Mitä se maksaa",
  s2Prezzo: "{importo} € {perPeriodo}, sisältää alv:n. Lisäkuluja ei ole.",
  perPeriodoMensile: "kuukaudessa",
  perPeriodoAnnuale: "vuodessa",
  s2OggiZero: "Tänään emme veloittaneet sinulta mitään: käytät nyt kuukausia, jotka ansaitsit palkintoina. Yllä oleva hinta on se, jonka maksat, kun ne loppuvat.",
  s2OggiMeno: "Tänään veloitimme sinulta {importo} €, koska käytit alennusta. Yllä oleva hinta on sopimuksen mukainen hinta.",
  s2Rincaro: "Kahdentoista kuukauden jälkeen uusimishinta on {importo} € {perPeriodo}. Kerromme sen jo nyt, koska se kuuluu sopimukseen: kyse ei ole myöhemmin päätetystä korotuksesta.",
  s2Primi500: "Olet 500 ensimmäisen asiakkaan joukossa: tämä hinta pysyy sinulla myös uusimisissa niin kauan kuin et lopeta tilausta.",
  s3Titolo: "Milloin palvelu alkaa ja miten maksoit",
  s3Data: "Tilaus {data}.",
  s3Pagamento: "Maksoit kortilla tai PayPalilla Stripen kautta, joka hoitaa maksun puolestamme: korttitietosi eivät kulje meidän palvelimiemme kautta.",
  s3Attivo: "Palvelu on heti käytössä: voit kirjautua sisään ja käyttää kaikkia tilauksesi toimintoja heti, kun saat tämän viestin.",
  s3Rinnovo: "Seuraava uusiminen tapahtuu {data}.",
  s4Titolo: "Kesto, uusiminen ja irtisanominen",
  s4DurataMensile: "Sopimus kestää kuukauden ja uusiutuu automaattisesti joka kuukausi, kunnes irtisanot sen.",
  s4DurataAnnuale: "Sopimus kestää vuoden ja uusiutuu automaattisesti joka vuosi, kunnes irtisanot sen.",
  s4NessunVincolo: "Vähimmäiskestoa ei ole: et sitoudu mihinkään määräaikaan.",
  s4Disdetta: "Voit irtisanoa tilauksen milloin tahansa tilisi asetuksista ({url}) yhdellä klikkauksella, eikä sinun tarvitse selittää mitään. Irtisanominen tulee voimaan sen jakson lopussa, jonka olet jo maksanut: siihen päivään asti käytössäsi on kaikki.",
  s5Titolo: "Peruuttamisoikeutesi",
  s5Diritto: "Jos ostat kuluttajana, sinulla on sopimuksen tekemisestä 14 päivää aikaa muuttaa mielesi, eikä sinun tarvitse perustella sitä mitenkään.",
  s5Come: "Oikeuden käyttämiseen riittää nimenomainen ilmoitus: kirjoita osoitteeseen {email} ennen kuin 14 päivää on kulunut. Erityistä lomaketta ei tarvita — riittää mikä tahansa ilmoitus, josta käy selvästi ilmi, että haluat peruuttaa sopimuksen.",
  s5Rimborso: "Palautamme rahat 14 päivän kuluessa ilmoituksestasi samalla maksutavalla, jota käytit, eikä siitä koidu sinulle mitään kuluja.",
  s5ConSpunta: "Pyysit, että palvelu käynnistetään heti, ennen kuin 14 päivän määräaika päättyy. Jos peruutat noiden päivien aikana, veloitamme sinulta vain sen osuuden, joka vastaa suhteellisesti niitä päiviä, joina palvelu on ollut käytössäsi; osuus lasketaan sovitusta kokonaishinnasta. Loput palautamme sinulle.",
  s5SenzaSpunta: "Et pyytänyt meitä käynnistämään palvelua ennen 14 päivän määräajan päättymistä. Käynnistimme sen silti, koska meistä on väärin panna sinut odottamaan kaksi viikkoa sen jälkeen, kun olet maksanut — mutta seuraus on sinun eduksesi: jos peruutat 14 päivän kuluessa, palautamme koko summan emmekä pidätä mitään käyttämiltäsi päiviltä.",
  s5Continuativo: "Meidän palvelumme on jatkuva digitaalinen palvelu, ei kerran ladattava tiedosto: peruuttamisoikeus ei katoa siksi, että palvelu on jo käytössä.",
  s6Titolo: "Peruuttamislomakkeen malli",
  s6Avvertenza: "(Täyttäkää ja palauttakaa tämä lomake vain siinä tapauksessa, että haluatte peruuttaa sopimuksen.)",
  s6Destinatario: "Vastaanottaja: {venditore}",
  s6Dichiarazione: "Ilmoitan/Ilmoitamme (*), että haluan/haluamme (*) peruuttaa tekemäni/tekemämme (*) sopimuksen, joka koskee seuraavan palvelun suorittamista:",
  s6Ordinato: "Tilauspäivä (*) / Vastaanottopäivä (*):",
  s6Nome: "Kuluttajan nimi / kuluttajien nimet:",
  s6Indirizzo: "Kuluttajan osoite / kuluttajien osoite:",
  s6Firma: "Kuluttajan allekirjoitus / kuluttajien allekirjoitukset (vain jos lomake täytetään paperimuodossa):",
  s6Data: "Päiväys:",
  s6Nota: "(*) Tarpeeton yliviivataan.",
  s7Titolo: "Mitä rastitit ja milloin",
  s7Spunta1: "{data} rastitit: ”{spunta}”",
  s7Spunta2Si: "Ja rastitit myös: ”{spunta}”",
  s7Spunta2No: "Et rastittanut pyyntöä palvelun välittömästä käynnistämisestä: ruutu oli tyhjä ja jätit sen tyhjäksi.",
  s7Termini: "Hyväksyit käyttöehdot, versio {versione}. Ne ovat tämän viestin liitteenä tekstitiedostona: säilytä ne yhdessä tämän viestin kanssa, sillä ne ovat se versio, jota sopimukseesi sovelletaan.",
  s7TerminiAltraLingua: "Hyväksyit käyttöehdot, versio {versione}. Ne ovat tämän viestin liitteenä tekstitiedostona kielellä {lingua}: sopimus on olemassa vain italiaksi ja englanniksi, ja italiankielinen versio on todistusvoimainen. Jos tarvitset selityksen omalla kielelläsi, kirjoita meille, niin annamme sen.",
  s8Titolo: "Lakisääteinen virhevastuu",
  s8Garanzia: "Kuten kaikissa kuluttajalle myydyissä digitaalisissa palveluissa, sinulla on lakisääteinen oikeus sopimuksen mukaiseen palveluun, josta säädetään Codice del Consumo -lain 135-octies §:ssä ja sitä seuraavissa pykälissä: jos palvelu ei toimi luvatulla tavalla, voit pyytää meitä saattamaan sen kuntoon, ja jos emme siinä onnistu, voit saada hinnanalennuksen tai purkaa sopimuksen ja saada hyvityksen siitä osasta, jota et ehtinyt käyttää.",
  s8Aggiornamenti: "Päivitykset, jotka tarvitaan palvelun pitämiseksi sopimuksen mukaisena, sisältyvät hintaan koko tilauksen ajan.",
  s9Titolo: "Miten se toimii ja millä laitteilla",
  s9Browser: "Immaginia toimii ajantasaisessa selaimessa (Chrome, Edge, Firefox tai Safari) tietokoneella, tabletilla ja puhelimella: mitään ei tarvitse asentaa eikä tiettyä käyttöjärjestelmää tarvita.",
  s9Export: "Voit viedä projektisi muodoissa PNG, JPG, WebP, SVG ja PDF sekä tallentaa työtiedoston ja ladata sen myöhemmin takaisin. Emme lisää vesileimoja tilaukseesi kuuluviin vienteihin emmekä estä lataamista.",
  s9Fine: "Jos jonain päivänä irtisanot tilauksen tai siirryt maksuttomaan tilaukseen, projektisi pysyvät sinun: voit aina avata, muokata ja ladata ne. Maksuttoman tilauksen rajat tulevat taas voimaan, mutta emme pane mitään lukkojen taakse.",
  s10Titolo: "Reklamaatiot ja asiakastuki",
  s10Reclami: "Jos jokin on pielessä tai haluat tehdä reklamaation, kirjoita osoitteeseen {email} tai lähetä pyyntö osoitteessa {url}. Vastaamme kahden arkipäivän kuluessa.",
  s10Indirizzo: "Kirjallisten reklamaatioiden osoite on sama kuin yhtiön toimipaikan osoite: {indirizzo}.",
  s11Titolo: "Kuka myi sinulle palvelun",
  s11Societa: "{riga}.",
  s11Contatti: "Sähköposti: {email}. Verkkolaskun vastaanottajakoodi: {sdi}.",
};
