import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// LITUANO — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 4 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · Registras: visur vartojama mandagioji forma „Jūs“ (su didžiąja raide, kaip įprasta lietuviškuose komerciniuose laiškuose), nors originalas kreipiasi „tu“. Lietuviškai kreiptis „tu“ į nepažįstamą klientą sutarties patvirtinime skambėtų netinkamai; recenzentas, orientuotas į jaunesnę auditoriją, gali 
//  · s6* eilutės perimtos iš oficialaus lietuviško Direktyvos 2011/83/ES I priedo B dalies teksto, ne verstos iš naujo. Iš dvigubos formuluotės („prekių pirkimo–pardavimo sutartis (*) / paslaugų teikimo sutartis (*)“) palikta tik paslaugų atšaka, nes Immaginia prekių neparduoda; jei norima visiškai pažod
//  · ordine.pulsante: pasirinkta direktyvos lietuviškame tekste vartojama formuluotė „Užsakymas su įsipareigojimu mokėti“. Lietuvos e. parduotuvėse plačiai paplitęs trumpesnis variantas „Užsakyti ir mokėti“ (direktyva leidžia „atitinkamą vienareikšmę formuluotę“), bet jis nėra teisės akto formulė — jei į
//  · „garanzia legale di conformità“ neturi tikslaus lietuviško atitikmens; pasirinkta „įstatyminė atitikties garantija“. Alternatyvos: „teisės aktų nustatyta atitikties garantija“, „garantija pagal įstatymą“. Norma palikta itališka („Codice del Consumo 135-octies ir paskesni straipsniai“) su skliaustini
//  · Skaitvardžių derinimas su {valore} (carSpazio, carAi, carBrand, carMusica): pasirinktas daugiskaitos kilmininkas („rinkinių“, „operacijų“, „kūrinių“), kuris teisingas prie 10, 11, 20 ir t. t., bet netinka prie 1 („1 rinkinys“) ir 2–9 („3 rinkiniai“). Be pliuralizacijos taisyklių šablone to išspręsti
//  · s7TerminiAltraLingua: {lingua} įdėta į skliaustus („faile ({lingua})“), o ne „{lingua} kalba“, nes nežinoma, kokia forma ateina kalbos pavadinimas (jei sistema grąžina „lietuvių“, natūralesnis būtų variantas „{lingua} kalba“).
// ───────────────────────────────────────────────────────────────────────────
export const lt: TestiConferma = {
  oggetto: "Užsakymo patvirtinimas — {piano}, {periodo} prenumerata",
  periodoMensile: "mėnesio",
  periodoAnnuale: "metų",
  titolo: "Jūsų užsakymas patvirtintas",
  salutoCon: "Sveiki, {nome},",
  salutoSenza: "Sveiki,",
  intro: "{saluto} ačiū. Žemiau rasite ką tik sudarytos sutarties patvirtinimą. Išsaugokite jį: jame yra informacija, kurią pagal įstatymą privalome Jums pateikti tokiu pavidalu, kad galėtumėte ją bet kada perskaityti iš naujo, o Jūsų priimtos Paslaugų teikimo sąlygos pridėtos prie šio laiško.",
  pulsante: "Atidaryti Immaginia",
  piede: "Šį laišką gaunate todėl, kad įsigijote Immaginia prenumeratą: tai Jūsų užsakymo patvirtinimas, o ne reklaminis pranešimas. Priede rasite Paslaugų teikimo sąlygas — būtent tą jų versiją, kurią priėmėte.",
  s1Titolo: "Ką įsigijote",
  s1Cosa: "{piano}, {periodo} prenumerata.",
  s1Descrizione: "Immaginia — grafikos redaktorius, veikiantis naršyklėje. Planas {livello} apima: {caratteristiche}.",
  carSpazio: "{valore} vietos Jūsų projektams",
  carAi: "{valore} dirbtinio intelekto operacijų per mėnesį",
  carBrand: "{valore} prekės ženklo rinkinių",
  carMusica: "{valore} muzikos kūrinių per mėnesį",
  s2Titolo: "Kiek kainuoja",
  s2Prezzo: "{importo} € {perPeriodo} su PVM. Jokių papildomų mokesčių nėra.",
  perPeriodoMensile: "per mėnesį",
  perPeriodoAnnuale: "per metus",
  s2OggiZero: "Šiandien nieko nenuskaičiavome: naudojatės mėnesiais, kuriuos užsidirbote apdovanojimais. Aukščiau nurodyta kaina — ta, kurią mokėsite, kai tie mėnesiai baigsis.",
  s2OggiMeno: "Šiandien nuskaičiavome {importo} €, nes pasinaudojote nuolaida. Aukščiau nurodyta kaina yra sutartyje numatyta kaina.",
  s2Rincaro: "Po dvylikos mėnesių atnaujinimo kaina taps {importo} € {perPeriodo}. Sakome tai jau dabar, nes tai yra sutarties dalis: tai ne vėliau nuspręstas pabrangimas.",
  s2Primi500: "Esate tarp pirmųjų 500 klientų: ši kaina liks Jūsų ir atnaujinant prenumeratą, kol jos nenutrauksite.",
  s3Titolo: "Kada prasideda ir kaip sumokėjote",
  s3Data: "Užsakymo data: {data}.",
  s3Pagamento: "Sumokėjote kortele arba per PayPal naudodamiesi Stripe, kuris mokėjimą tvarko mūsų vardu: Jūsų kortelės duomenys per mūsų serverius nekeliauja.",
  s3Attivo: "Paslauga veikia iš karto: gavę šį laišką galite prisijungti ir naudotis visomis savo plano funkcijomis.",
  s3Rinnovo: "Kitas atnaujinimas numatytas {data}.",
  s4Titolo: "Trukmė, atnaujinimas ir nutraukimas",
  s4DurataMensile: "Sutartis galioja vieną mėnesį ir kas mėnesį atsinaujina savaime, kol jos nenutraukiate.",
  s4DurataAnnuale: "Sutartis galioja vienus metus ir kasmet atsinaujina savaime, kol jos nenutraukiate.",
  s4NessunVincolo: "Jokios minimalios trukmės nėra: nesate įsipareigoję jokiam laikotarpiui.",
  s4Disdetta: "Nutraukti galite bet kada savo paskyros nustatymuose ({url}) — vienu spustelėjimu ir nieko nepaaiškindami. Nutraukimas įsigalioja pasibaigus jau apmokėtam laikotarpiui: iki tos dienos ir toliau naudojatės viskuo.",
  s5Titolo: "Jūsų teisė atsisakyti sutarties",
  s5Diritto: "Jei perkate kaip vartotojas, nuo sutarties sudarymo turite 14 dienų apsigalvoti — nenurodydami jokios priežasties.",
  s5Come: "Kad šia teise pasinaudotumėte, pakanka aiškaus Jūsų pareiškimo: parašykite adresu {email}, kol nepasibaigė 14 dienų terminas. Jokios specialios formos nereikia — tinka bet koks sakinys, iš kurio aišku, kad norite atsisakyti sutarties.",
  s5Rimborso: "Pinigus grąžinsime per 14 dienų nuo Jūsų pranešimo, ta pačia mokėjimo priemone, kuria mokėjote, ir Jums tai nieko nekainuos.",
  s5ConSpunta: "Paprašėte, kad paslauga būtų pradėta teikti iš karto, nelaukiant, kol pasibaigs 14 dienų. Jei per tas dienas sutarties atsisakysite, iš Jūsų paimsime tik proporcingą sumą už dienas, kuriomis paslauga naudojotės, apskaičiuotą pagal bendrą sutartą kainą: likusią dalį grąžinsime.",
  s5SenzaSpunta: "Neprašėte pradėti teikti paslaugos anksčiau, nei pasibaigs 14 dienų. Mes ją vis tiek įjungėme, nes mums atrodo neteisinga versti Jus laukti dvi savaites po to, kai jau sumokėjote — bet pasekmė Jums palanki: jei sutarties atsisakysite per 14 dienų, grąžinsime visą sumą ir nieko neišskaičiuosime už dienas, kuriomis naudojotės.",
  s5Continuativo: "Mūsų paslauga yra tęstinė skaitmeninė paslauga, o ne kartą atsisiunčiamas failas: teisė atsisakyti sutarties neprarandama vien dėl to, kad paslauga jau veikia.",
  s6Titolo: "Pavyzdinė sutarties atsisakymo forma",
  s6Avvertenza: "(šią formą užpildyti ir grąžinti tik tuo atveju, jei norite atsisakyti sutarties)",
  s6Destinatario: "Kam: {venditore}",
  s6Dichiarazione: "Aš / mes (*) pranešu / pranešame, kad aš / mes (*) atsisakau / atsisakome mano / mūsų (*) sudarytos šios paslaugos teikimo sutarties:",
  s6Ordinato: "Užsakymo data (*) / gavimo data (*):",
  s6Nome: "Vartotojo (-ų) vardas, pavardė (pavadinimas):",
  s6Indirizzo: "Vartotojo (-ų) adresas:",
  s6Firma: "Vartotojo (-ų) parašas (tik tuo atveju, jei ši forma pateikiama popieriuje):",
  s6Data: "Data:",
  s6Nota: "(*) Išbraukti, kas nereikalinga.",
  s7Titolo: "Ką pažymėjote ir kada",
  s7Spunta1: "{data} pažymėjote: „{spunta}“",
  s7Spunta2Si: "Taip pat pažymėjote: „{spunta}“",
  s7Spunta2No: "Prašymo pradėti teikti paslaugą iš karto nepažymėjote: langelis buvo tuščias ir tokį jį palikote.",
  s7Termini: "Priėmėte Paslaugų teikimo sąlygas, {versione} versiją. Jas rasite prie šio laiško pridėtame tekstiniame faile: išsaugokite jas kartu su šiuo laišku, nes būtent ši versija taikoma Jūsų sutarčiai.",
  s7TerminiAltraLingua: "Priėmėte Paslaugų teikimo sąlygas, {versione} versiją. Jas rasite prie šio laiško pridėtame tekstiniame faile ({lingua}): sutartis egzistuoja tik italų ir anglų kalbomis, o autentiška yra itališkoji versija. Jei reikia paaiškinimo Jūsų kalba, parašykite mums ir jį pateiksime.",
  s8Titolo: "Įstatyminė atitikties garantija",
  s8Garanzia: "Kaip ir kiekvienai vartotojui parduodamai skaitmeninei paslaugai, Jums taikoma įstatyminė atitikties garantija, numatyta Codice del Consumo (Vartotojų kodekso) 135-octies ir paskesniuose straipsniuose: jei paslauga veikia ne taip, kaip pažadėta, galite reikalauti, kad ją sutvarkytume, o jei mums nepavyks — sumažinti kainą arba nutraukti sutartį ir atgauti pinigus už nepanaudotą dalį.",
  s8Aggiornamenti: "Atnaujinimai, reikalingi paslaugos atitikčiai išlaikyti, įskaičiuoti į kainą visą prenumeratos laikotarpį.",
  s9Titolo: "Kaip ir kur veikia",
  s9Browser: "Immaginia veikia atnaujintoje naršyklėje (Chrome, Edge, Firefox ar Safari) kompiuteryje, planšetėje ir telefone: nieko diegti nereikia ir jokios konkrečios operacinės sistemos nereikia.",
  s9Export: "Projektus galite eksportuoti PNG, JPG, WebP, SVG ir PDF formatais, o darbinį failą išsaugoti ir vėliau vėl įkelti. Jūsų plano eksportuojamų failų nežymime vandenženkliais ir atsisiuntimo neblokuojame.",
  s9Fine: "Jei kada nors prenumeratą nutrauksite ar pereisite prie nemokamo plano, projektai liks Jūsų: visada galėsite juos atidaryti, redaguoti ir atsisiųsti. Vėl galios nemokamo plano ribos, bet nieko neužrakinsime.",
  s10Titolo: "Skundai ir pagalba",
  s10Reclami: "Kilus bet kokiai problemai ar norėdami pateikti skundą rašykite adresu {email} arba pateikite užklausą čia: {url}. Atsakome per dvi darbo dienas.",
  s10Indirizzo: "Rašytinių skundų adresas sutampa su buveinės adresu: {indirizzo}.",
  s11Titolo: "Kas Jums pardavė paslaugą",
  s11Societa: "{riga}.",
  s11Contatti: "El. paštas: {email}. Elektroninės sąskaitos faktūros gavėjo kodas: {sdi}.",
};
