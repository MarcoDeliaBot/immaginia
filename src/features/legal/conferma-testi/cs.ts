import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// CECO — tradotto dall'italiano il 9 agosto 2026.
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
//  · `ordine.pulsante`: čeština nemá jedinou zákonem předepsanou formulaci. Český občanský zákoník (§ 1826a) vyžaduje, aby tlačítko bylo označeno „Objednávka zavazující k platbě“ nebo jinou odpovídající jednoznačnou formulací; totéž znění používá i český překlad čl. 8 odst. 2 směrnice 2011/83/EU. Zvolil 
//  · Blok `s6*`: použil jsem úřední český překlad vzorového formuláře z přílohy I části B směrnice 2011/83/EU (Úř. věst. L 304/64, česká jazyková verze), převzatý i do nařízení vlády č. 363/2013 Sb. Úřední překlad má „Oznamuji/oznamujeme (*), že tímto odstupuji/odstupujeme (*) od smlouvy o nákupu tohoto 
//  · `s6Nota`: úřední český text zní „Nehodící se škrtněte nebo údaje doplňte.“ Ponechal jsem jen první část, protože italský originál má pouze „Cancellare la dicitura inutile“; revizor, který trvá na doslovném úředním znění, může chtít celou větu.
//  · Tykání/vykání: podle pokynu č. 7 jsem použil vykání v celém dokumentu, což je v českém obchodním styku závazné. Kvůli tomu jsou u příčestí nutné tvary typu „zaškrtl/a“, aby text fungoval pro obě pohlaví adresáta; alternativou by bylo přeformulovat věty bez minulého času, ale bylo by to nepřirozené a
//  · `s8Titolo`/`s8Garanzia`: „garanzia legale di conformità“ jsem přeložil jako „zákonná záruka za shodu s ujednáním“ podle terminologie § 2161 českého občanského zákoníku (po novele č. 374/2022 Sb.). Starší a mezi spotřebiteli známější je „záruka za jakost“, ta ale v české právní terminologii označuje 
//  · `carBrand`: „kit del marchio“ je název funkce produktu, ne právní termín. Přeložil jsem jako „sady firemní identity“; pokud produkt tuto funkci v české lokalizaci rozhraní nazývá jinak (např. „Brand Kit“ nepřeloženo), je třeba text sjednotit s rozhraním.
// ───────────────────────────────────────────────────────────────────────────
export const cs: TestiConferma = {
  oggetto: "Potvrzení objednávky — {piano} {periodo}",
  periodoMensile: "měsíční",
  periodoAnnuale: "roční",
  titolo: "Vaše objednávka je potvrzena",
  salutoCon: "Dobrý den {nome},",
  salutoSenza: "Dobrý den,",
  intro: "{saluto} děkujeme. Níže najdete potvrzení smlouvy, kterou jste právě uzavřel/a. Uschovejte si ho: obsahuje informace, které Vám ze zákona musíme poskytnout ve formě, do níž se můžete kdykoli znovu podívat. Smluvní podmínky, které jste přijal/a, jsou přílohou tohoto e-mailu.",
  pulsante: "Otevřít Immaginia",
  piede: "Tento e-mail dostáváte proto, že jste si na Immaginia koupil/a předplatné: jde o potvrzení Vaší objednávky, ne o reklamní sdělení. V příloze najdete Smluvní podmínky ve verzi, kterou jste přijal/a.",
  s1Titolo: "Co jste si koupil/a",
  s1Cosa: "{piano}, {periodo} předplatné.",
  s1Descrizione: "Immaginia je grafický editor, který běží v prohlížeči. Tarif {livello} zahrnuje: {caratteristiche}.",
  carSpazio: "{valore} prostoru pro Vaše projekty",
  carAi: "{valore} operací umělé inteligence měsíčně",
  carBrand: "sady firemní identity ({valore})",
  carMusica: "{valore} hudebních skladeb měsíčně",
  s2Titolo: "Kolik to stojí",
  s2Prezzo: "{importo} € {perPeriodo}, včetně DPH. Žádné další poplatky nejsou.",
  perPeriodoMensile: "měsíčně",
  perPeriodoAnnuale: "ročně",
  s2OggiZero: "Dnes jsme Vám nic nestrhli: čerpáte měsíce, které jste získal/a v odměnách. Cena uvedená výše je ta, kterou zaplatíte, až Vám dojdou.",
  s2OggiMeno: "Dnes jsme Vám strhli {importo} €, protože jste uplatnil/a slevu. Cena uvedená výše je cena podle smlouvy.",
  s2Rincaro: "Po dvanácti měsících se cena obnovení mění na {importo} € {perPeriodo}. Říkáme Vám to už teď, protože je to součást smlouvy: nejde o zdražení, o kterém bychom rozhodli dodatečně.",
  s2Primi500: "Patříte mezi prvních 500 zákazníků: tato cena Vám zůstane i při obnoveních, dokud předplatné nepřerušíte.",
  s3Titolo: "Kdy služba začíná a jak jste zaplatil/a",
  s3Data: "Objednávka ze dne {data}.",
  s3Pagamento: "Zaplatil/a jste kartou nebo přes PayPal prostřednictvím služby Stripe, která platbu vyřizuje za nás: údaje o Vaší kartě neprocházejí našimi servery.",
  s3Attivo: "Služba je aktivní ihned: přihlásit se a používat všechny funkce svého tarifu můžete, jakmile dostanete tento e-mail.",
  s3Rinnovo: "Nejbližší obnovení je naplánováno na {data}.",
  s4Titolo: "Doba trvání, obnovení a výpověď",
  s4DurataMensile: "Smlouva trvá jeden měsíc a sama se každý měsíc obnovuje, dokud ji nevypovíte.",
  s4DurataAnnuale: "Smlouva trvá jeden rok a sama se každý rok obnovuje, dokud ji nevypovíte.",
  s4NessunVincolo: "Není zde žádná minimální doba trvání: nejste vázán/a na žádné období.",
  s4Disdetta: "Vypovědět můžete kdykoli v nastavení svého účtu ({url}), jedním kliknutím a bez udání důvodu. Výpověď nabývá účinnosti na konci období, které jste už zaplatil/a: až do toho dne můžete dál používat všechno.",
  s5Titolo: "Vaše právo odstoupit od smlouvy",
  s5Diritto: "Pokud nakupujete jako spotřebitel, máte od uzavření smlouvy 14 dnů na to, abyste si to rozmyslel/a, a nemusíte uvádět žádný důvod.",
  s5Come: "K uplatnění stačí Vaše výslovné prohlášení: napište na {email}, než těch 14 dnů uplyne. Zvláštní formulář není potřeba — stačí jakákoli věta, ze které je zřejmé, že chcete odstoupit.",
  s5Rimborso: "Peníze Vám vrátíme do 14 dnů od Vašeho sdělení, stejným platebním prostředkem, jaký jste použil/a, a bez jakýchkoli nákladů pro Vás.",
  s5ConSpunta: "Požádal/a jste o okamžité zahájení služby, ještě před uplynutím 14denní lhůty. Pokud v této lhůtě odstoupíte, naúčtujeme Vám pouze poměrnou část odpovídající dnům, kdy jste službu měl/a k dispozici, vypočtenou z celkové sjednané ceny: zbytek Vám vrátíme.",
  s5SenzaSpunta: "Nepožádal/a jste nás, abychom službu spustili před uplynutím 14denní lhůty. Spustili jsme ji přesto, protože nám přijde nesprávné nechat Vás po zaplacení čekat dva týdny — důsledek je ale ve Váš prospěch: pokud do 14 dnů odstoupíte, vrátíme Vám celou částku a za dny, které jste využil/a, si nenecháme nic.",
  s5Continuativo: "Naše služba je průběžně poskytovaná digitální služba, ne soubor, který se jednou stáhne: právo odstoupit od smlouvy nezaniká tím, že služba už běží.",
  s6Titolo: "Vzorový formulář pro odstoupení od smlouvy",
  s6Avvertenza: "(vyplňte a zašlete tento formulář pouze v případě, že chcete odstoupit od smlouvy)",
  s6Destinatario: "Adresát: {venditore}",
  s6Dichiarazione: "Oznamuji/oznamujeme (*), že tímto odstupuji/odstupujeme (*) od smlouvy o poskytnutí této služby:",
  s6Ordinato: "Datum objednání (*) / datum obdržení (*):",
  s6Nome: "Jméno a příjmení spotřebitele/spotřebitelů:",
  s6Indirizzo: "Adresa spotřebitele/spotřebitelů:",
  s6Firma: "Podpis spotřebitele/spotřebitelů (pouze pokud je tento formulář zasílán v listinné podobě):",
  s6Data: "Datum:",
  s6Nota: "(*) Nehodící se škrtněte.",
  s7Titolo: "Co jste zaškrtl/a a kdy",
  s7Spunta1: "Dne {data} jste zaškrtl/a: „{spunta}“",
  s7Spunta2Si: "A zaškrtl/a jste také: „{spunta}“",
  s7Spunta2No: "Žádost o okamžité spuštění služby jste nezaškrtl/a: políčko bylo prázdné a nechal/a jste ho prázdné.",
  s7Termini: "Přijal/a jste Smluvní podmínky, verze {versione}. Najdete je v příloze tohoto e-mailu jako textový soubor: uschovejte si je spolu s ním, protože jde o verzi platnou pro Vaši smlouvu.",
  s7TerminiAltraLingua: "Přijal/a jste Smluvní podmínky, verze {versione}. Najdete je v příloze tohoto e-mailu jako textový soubor, v jazyce {lingua}: smlouva existuje pouze v italštině a angličtině a rozhodující je italská verze. Pokud potřebujete vysvětlení ve svém jazyce, napište nám a rádi Vám ho poskytneme.",
  s8Titolo: "Zákonná záruka za shodu s ujednáním",
  s8Garanzia: "Jako u každé digitální služby prodané spotřebiteli máte právo na zákonnou záruku za shodu podle článků 135-octies a následujících italského spotřebitelského zákoníku (Codice del Consumo): pokud služba nefunguje, jak jsme slíbili, můžete po nás žádat nápravu, a pokud se nám to nepodaří, získat slevu z ceny nebo ukončení smlouvy s vrácením peněz za nevyužitou část.",
  s8Aggiornamenti: "Aktualizace nutné k tomu, aby služba zůstala ve shodě s ujednáním, jsou zahrnuty v ceně po celou dobu trvání předplatného.",
  s9Titolo: "Jak to funguje a na čem",
  s9Browser: "Immaginia funguje v aktuálním prohlížeči (Chrome, Edge, Firefox nebo Safari), na počítači, tabletu i telefonu: není třeba nic instalovat ani mít zvláštní operační systém.",
  s9Export: "Své projekty můžete exportovat do PNG, JPG, WebP, SVG a PDF a uložit si pracovní soubor, abyste ho mohl/a znovu načíst. Do exportů v rámci Vašeho tarifu nevkládáme vodoznaky a stahování neblokujeme.",
  s9Fine: "Pokud jednou vypovíte smlouvu nebo přejdete na bezplatný tarif, Vaše projekty zůstanou Vaše: můžete je kdykoli otevřít, upravit a stáhnout. Znovu začnou platit limity bezplatného tarifu, ale nic Vám nezamykáme.",
  s10Titolo: "Reklamace a podpora",
  s10Reclami: "S jakýmkoli problémem nebo reklamací napište na {email}, nebo založte požadavek na {url}. Odpovídáme do dvou pracovních dnů.",
  s10Indirizzo: "Adresa pro písemné reklamace je stejná jako sídlo: {indirizzo}.",
  s11Titolo: "Kdo Vám službu prodal",
  s11Societa: "{riga}.",
  s11Contatti: "E-mail: {email}. Kód příjemce pro elektronickou fakturaci: {sdi}.",
};
