import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// SLOVACCO — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · ordine.pulsante: použil som oficiálnu formuláciu „objednávka s povinnosťou platby“ (slovenské znenie čl. 8 ods. 2 smernice 2011/83/EÚ, prebraté v § 4 zákona č. 102/2014 Z. z.). V slovenských e-shopoch sa bežne vyskytujú varianty typu „Objednávka zaväzujúca na platbu“ alebo „Objednať s povinnosťou pl
//  · s6*: prevzal som oficiálne znenie vzorového formulára z prílohy č. 3 zákona č. 102/2014 Z. z. (= príloha I časť B smernice). Oficiálny text má v s6Dichiarazione dve vetvy („od zmluvy na tento tovar / o poskytnutí tejto služby“); taliansky originál ponecháva len službu, tak som vypustil vetvu o tovar
//  · Skloňovanie názvu „Immaginia“: názov som nepreložil, ale skloňujem ho podľa slovenskej gramatiky (Immaginiu, Immaginii). Ak si značka želá nemenný tvar vo všetkých pádoch, treba upraviť pulsante, piede a ordine.spunta.attivazione.
//  · {periodo}: preložené ako celé podstatné meno s prívlastkom („mesačné predplatné“ / „ročné predplatné“), nie ako holé prídavné meno. Samotné „mesačné“ za názvom plánu je po slovensky negramatické („Immaginia Pro mesačné“). Ak sa {periodo} používa aj v iných reťazcoch mimo tohto bloku, treba to overiť
//  · {lingua}: reťazec s7TerminiAltraLingua som preformuloval na „v tomto jazyku: {lingua}“, pretože slovenčina by vyžadovala lokál („v slovenčine“) a zástupný symbol takmer isto obsahuje nominatív názvu jazyka, ktorý nevieme ohnúť.
//  · „Termini di Servizio“ → „Obchodné podmienky“ (konzistentne v intro, piede, s7Termini, s7TerminiAltraLingua, ordine.termini). Alternatíva „Podmienky používania služby“ je doslovnejšia, ale v slovenskej spotrebiteľskej praxi menej zaužívaná.
// ───────────────────────────────────────────────────────────────────────────
export const sk: TestiConferma = {
  oggetto: "Potvrdenie objednávky — {piano}, {periodo}",
  periodoMensile: "mesačné predplatné",
  periodoAnnuale: "ročné predplatné",
  titolo: "Vaša objednávka je potvrdená",
  salutoCon: "Dobrý deň, {nome},",
  salutoSenza: "Dobrý deň,",
  intro: "{saluto} ďakujeme. Nižšie nájdete potvrdenie zmluvy, ktorú ste práve uzavreli. Odložte si ho: obsahuje informácie, ktoré vám zo zákona musíme poskytnúť v podobe, do ktorej sa môžete kedykoľvek vrátiť, a Obchodné podmienky, ktoré ste odsúhlasili, sú prílohou tohto e-mailu.",
  pulsante: "Otvoriť Immaginiu",
  piede: "Tento e-mail ste dostali, pretože ste si na Immaginii kúpili predplatné: je to potvrdenie vašej objednávky, nie reklama. V prílohe nájdete Obchodné podmienky vo verzii, ktorú ste odsúhlasili.",
  s1Titolo: "Čo ste si kúpili",
  s1Cosa: "{piano}, {periodo}.",
  s1Descrizione: "Immaginia je grafický editor, ktorý funguje priamo v prehliadači. Plán {livello} zahŕňa: {caratteristiche}.",
  carSpazio: "{valore} priestoru na vaše projekty",
  carAi: "{valore} operácií umelej inteligencie mesačne",
  carBrand: "{valore} sád značky",
  carMusica: "{valore} hudobných skladieb mesačne",
  s2Titolo: "Koľko to stojí",
  s2Prezzo: "{importo} € {perPeriodo}, vrátane DPH. Žiadne ďalšie poplatky sa neúčtujú.",
  perPeriodoMensile: "mesačne",
  perPeriodoAnnuale: "ročne",
  s2OggiZero: "Dnes sme vám nič neúčtovali: čerpáte mesiace, ktoré ste získali v rámci odmien. Cena uvedená vyššie je tá, ktorú zaplatíte, keď sa minú.",
  s2OggiMeno: "Dnes sme vám účtovali {importo} €, pretože ste použili zľavu. Cena uvedená vyššie je zmluvná cena.",
  s2Rincaro: "Po dvanástich mesiacoch bude cena za obnovenie {importo} € {perPeriodo}. Hovoríme vám to už teraz, pretože je to súčasť zmluvy: nejde o zvýšenie, o ktorom by sme rozhodli neskôr.",
  s2Primi500: "Patríte medzi prvých 500 zákazníkov: táto cena vám zostane aj pri obnoveniach, kým predplatné nezrušíte.",
  s3Titolo: "Kedy to začína a ako ste zaplatili",
  s3Data: "Objednávka z {data}.",
  s3Pagamento: "Zaplatili ste kartou alebo cez PayPal prostredníctvom Stripe, ktorý platbu spracúva za nás: údaje o vašej karte cez naše servery neprechádzajú.",
  s3Attivo: "Služba je aktívna okamžite: hneď po doručení tohto e-mailu sa môžete prihlásiť a používať všetky funkcie svojho plánu.",
  s3Rinnovo: "Najbližšie obnovenie je naplánované na {data}.",
  s4Titolo: "Trvanie, obnovenie a zrušenie",
  s4DurataMensile: "Zmluva trvá jeden mesiac a automaticky sa každý mesiac obnovuje, kým ju nezrušíte.",
  s4DurataAnnuale: "Zmluva trvá jeden rok a automaticky sa každý rok obnovuje, kým ju nezrušíte.",
  s4NessunVincolo: "Nie je tu žiadna minimálna doba viazanosti: nie ste viazaní na žiadne obdobie.",
  s4Disdetta: "Zrušiť môžete kedykoľvek v nastaveniach svojho účtu ({url}), jedným kliknutím a bez vysvetľovania. Zrušenie nadobúda účinnosť na konci obdobia, ktoré ste už zaplatili: až do toho dňa môžete používať všetko.",
  s5Titolo: "Vaše právo na odstúpenie od zmluvy",
  s5Diritto: "Ak nakupujete ako spotrebiteľ, máte 14 dní od uzavretia zmluvy na to, aby ste si to rozmysleli, a to bez uvedenia dôvodu.",
  s5Come: "Na uplatnenie stačí vaše výslovné vyhlásenie: napíšte na {email} skôr, než týchto 14 dní uplynie. Nepotrebujete žiadny osobitný formulár — stačí akákoľvek veta, z ktorej je zrejmé, že chcete odstúpiť od zmluvy.",
  s5Rimborso: "Peniaze vám vrátime do 14 dní od vášho oznámenia, rovnakým platobným prostriedkom, aký ste použili, a bez akýchkoľvek nákladov pre vás.",
  s5ConSpunta: "Požiadali ste o okamžité aktivovanie služby, ešte pred uplynutím 14-dňovej lehoty. Ak v tejto lehote odstúpite od zmluvy, účtujeme vám len sumu úmernú počtu dní, počas ktorých ste službu mali, vypočítanú z celkovej dohodnutej ceny: zvyšok vám vrátime.",
  s5SenzaSpunta: "Nepožiadali ste nás o aktivovanie služby pred uplynutím 14-dňovej lehoty. Aktivovali sme ju aj tak, pretože nám príde nesprávne nechať vás po zaplatení čakať dva týždne — dôsledok je však vo váš prospech: ak do 14 dní odstúpite od zmluvy, vrátime vám celú sumu a za využité dni si nenecháme nič.",
  s5Continuativo: "Naša služba je priebežne poskytovaná digitálna služba, nie súbor, ktorý sa raz stiahne: právo na odstúpenie od zmluvy nezaniká tým, že služba je už aktívna.",
  s6Titolo: "Vzorový formulár na odstúpenie od zmluvy",
  s6Avvertenza: "(vyplňte a zašlite tento formulár len v prípade, že si želáte odstúpiť od zmluvy)",
  s6Destinatario: "Komu: {venditore}",
  s6Dichiarazione: "Týmto oznamujem/oznamujeme (*), že odstupujem/odstupujeme (*) od zmluvy o poskytnutí tejto služby:",
  s6Ordinato: "Dátum objednania (*) / dátum prijatia (*):",
  s6Nome: "Meno a priezvisko spotrebiteľa/spotrebiteľov:",
  s6Indirizzo: "Adresa spotrebiteľa/spotrebiteľov:",
  s6Firma: "Podpis spotrebiteľa/spotrebiteľov (iba ak sa tento formulár podáva v listinnej podobe):",
  s6Data: "Dátum:",
  s6Nota: "(*) Nehodiace sa prečiarknite.",
  s7Titolo: "Čo ste zaškrtli a kedy",
  s7Spunta1: "Dňa {data} ste zaškrtli: „{spunta}“",
  s7Spunta2Si: "A zaškrtli ste aj: „{spunta}“",
  s7Spunta2No: "Žiadosť o okamžité aktivovanie ste nezaškrtli: políčko bolo prázdne a nechali ste ho prázdne.",
  s7Termini: "Odsúhlasili ste Obchodné podmienky, verzia {versione}. Nájdete ich v prílohe tohto e-mailu ako textový súbor: odložte si ich spolu s ním, pretože ide o verziu platnú pre vašu zmluvu.",
  s7TerminiAltraLingua: "Odsúhlasili ste Obchodné podmienky, verzia {versione}. V prílohe tohto e-mailu ich nájdete ako textový súbor v tomto jazyku: {lingua}. Zmluva existuje len v taliančine a v angličtine a rozhodujúca je talianska verzia. Ak potrebujete vysvetlenie vo svojom jazyku, napíšte nám a poskytneme vám ho.",
  s8Titolo: "Zákonná záruka súladu so zmluvou",
  s8Garanzia: "Ako pri každej digitálnej službe predanej spotrebiteľovi máte právo na zákonnú záruku súladu podľa článkov 135-octies a nasledujúcich talianskeho Codice del Consumo (taliansky spotrebiteľský zákonník): ak služba nefunguje tak, ako sme sľúbili, môžete od nás žiadať jej uvedenie do súladu, a ak sa nám to nepodarí, môžete získať zníženie ceny alebo ukončenie zmluvy s vrátením ceny za nevyužitú časť.",
  s8Aggiornamenti: "Aktualizácie potrebné na to, aby služba zostala v súlade so zmluvou, sú zahrnuté v cene po celý čas trvania predplatného.",
  s9Titolo: "Ako to funguje a na čom",
  s9Browser: "Immaginia funguje v aktuálnom prehliadači (Chrome, Edge, Firefox alebo Safari), na počítači, tablete aj telefóne: nie je čo inštalovať a nepotrebujete žiadny konkrétny operačný systém.",
  s9Export: "Svoje projekty môžete exportovať do PNG, JPG, WebP, SVG a PDF a uložiť si aj pracovný súbor, aby ste ho mohli znova načítať. Na exporty vo vašom pláne nedávame vodoznaky a sťahovanie neblokujeme.",
  s9Fine: "Ak raz predplatné zrušíte alebo prejdete na bezplatný plán, vaše projekty zostanú vaše: vždy ich môžete otvoriť, upraviť a stiahnuť. Znova začnú platiť limity bezplatného plánu, ale nič nezamykáme.",
  s10Titolo: "Reklamácie a podpora",
  s10Reclami: "Pri akomkoľvek probléme alebo reklamácii napíšte na {email} alebo vytvorte požiadavku na {url}. Odpovedáme do dvoch pracovných dní.",
  s10Indirizzo: "Adresa pre písomné reklamácie je rovnaká ako adresa sídla: {indirizzo}.",
  s11Titolo: "Kto vám službu predal",
  s11Societa: "{riga}.",
  s11Contatti: "E-mail: {email}. Kód príjemcu pre elektronickú faktúru: {sdi}.",
};
