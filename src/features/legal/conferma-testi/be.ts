import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// BIELORUSSO — tradotto dall'italiano il 9 agosto 2026.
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
//  · {periodo} reso come sintagma preposizionale «на месяц» / «на год» invece che come aggettivo («месячная»/«гадавая»): in bielorusso l'aggettivo avrebbe richiesto una desinenza diversa nelle due stringhe che usano il segnaposto («{piano} {periodo}» nell'oggetto e «падпіска {periodo}» in s1Cosa). Un rev
//  · Il bielorusso non è lingua ufficiale UE: né il modulo tipo di recesso (s6*) né la formula del pulsante hanno una versione ufficiale. Tradotti fedelmente dall'italiano. Per ordine.pulsante ho scelto la forma nominale «Заказ з абавязкам аплаты» (calco della struttura italiana/tedesca); la variante ver
//  · «Recesso» reso con «адмова ад дагавора». Il bielorusso non ha un termine unico equivalente al «recesso» italiano; «адмова ад дагавора» è la formula usata dalla legge bielorussa sulla tutela dei consumatori ed è quella che un consumatore riconosce. Un revisore giuridico potrebbe preferire il calco «р
//  · Usato il «Вы» di cortesia (maiuscolo) in tutto il testo, come richiesto: il «tu» italiano non è riproducibile in un rapporto commerciale bielorusso senza suonare sgarbato. Di conseguenza «Ciao» diventa «Добры дзень» — un revisore potrebbe trovarlo meno caldo dell'originale, ma «Прывітанне» a uno sco
//  · In s7TerminiAltraLingua ho messo {lingua} fra parentesi («тэкставым файлам ({lingua})») invece che dentro la frase: il bielorusso richiederebbe il nome della lingua in un caso obliquo («на англійскай мове») e il segnaposto arriva presumibilmente al nominativo, il che produrrebbe una frase sgrammatic
//  · Ortografia: usata la norma ufficiale (narkamaŭka). In taraškievica alcune parole cambierebbero grafia; se il resto del prodotto è in taraškievica va uniformato.
// ───────────────────────────────────────────────────────────────────────────
export const be: TestiConferma = {
  oggetto: "Пацвярджэнне заказу — {piano} {periodo}",
  periodoMensile: "на месяц",
  periodoAnnuale: "на год",
  titolo: "Ваш заказ пацверджаны",
  salutoCon: "Добры дзень, {nome}!",
  salutoSenza: "Добры дзень!",
  intro: "{saluto} Дзякуй. Ніжэй — пацвярджэнне дагавора, які Вы толькі што заключылі. Захавайце яго: тут ёсць звесткі, якія мы паводле закона павінны даць Вам у форме, даступнай для паўторнага прачытання ў любы момант, а Умовы, якія Вы прынялі, дададзены да гэтага ліста.",
  pulsante: "Адкрыць Immaginia",
  piede: "Вы атрымліваеце гэты ліст, бо набылі падпіску на Immaginia: гэта пацвярджэнне Вашага заказу, а не рэкламнае паведамленне. Ва ўкладанні — Умовы абслугоўвання ў той версіі, якую Вы прынялі.",
  s1Titolo: "Што Вы набылі",
  s1Cosa: "{piano}, падпіска {periodo}.",
  s1Descrizione: "Immaginia — гэта графічны рэдактар, які працуе ў браўзеры. План {livello} уключае: {caratteristiche}.",
  carSpazio: "{valore} месца для Вашых праектаў",
  carAi: "{valore} аперацый штучнага інтэлекту ў месяц",
  carBrand: "{valore} камплектаў брэнда",
  carMusica: "{valore} музычных трэкаў у месяц",
  s2Titolo: "Колькі гэта каштуе",
  s2Prezzo: "{importo} € {perPeriodo}, з улікам ПДВ. Дадатковых выдаткаў няма.",
  perPeriodoMensile: "у месяц",
  perPeriodoAnnuale: "у год",
  s2OggiZero: "Сёння мы нічога з Вас не спісалі: Вы карыстаецеся месяцамі, якія зарабілі ўзнагародамі. Цана, пазначаная вышэй, — гэта тое, што Вы заплаціце, калі яны скончацца.",
  s2OggiMeno: "Сёння мы спісалі {importo} €, бо Вы скарысталіся зніжкай. Цана, пазначаная вышэй, — гэта цана паводле дагавора.",
  s2Rincaro: "Праз дванаццаць месяцаў цана падаўжэння стане {importo} € {perPeriodo}. Мы кажам пра гэта ўжо цяпер, бо гэта частка дагавора, а не павышэнне, уведзенае пазней.",
  s2Primi500: "Вы сярод першых 500 кліентаў: гэтая цана застаецца Вашай і пры падаўжэннях, пакуль Вы не спыніце падпіску.",
  s3Titolo: "Калі ўсё пачынаецца і як Вы заплацілі",
  s3Data: "Заказ ад {data}.",
  s3Pagamento: "Вы заплацілі картай або праз PayPal з дапамогай Stripe, які апрацоўвае плацёж за нас: дадзеныя Вашай карты не праходзяць праз нашы серверы.",
  s3Attivo: "Сэрвіс дзейнічае адразу: Вы можаце ўвайсці і карыстацца ўсімі функцыямі свайго плана, як толькі атрымаеце гэты ліст.",
  s3Rinnovo: "Наступнае падаўжэнне запланавана на {data}.",
  s4Titolo: "Тэрмін, падаўжэнне і скасаванне",
  s4DurataMensile: "Дагавор дзейнічае адзін месяц і аўтаматычна падаўжаецца кожны месяц, пакуль Вы яго не скасуеце.",
  s4DurataAnnuale: "Дагавор дзейнічае адзін год і аўтаматычна падаўжаецца кожны год, пакуль Вы яго не скасуеце.",
  s4NessunVincolo: "Мінімальнага тэрміну няма: Вы не звязаны ніякім перыядам.",
  s4Disdetta: "Вы можаце скасаваць падпіску ў любы момант у наладах свайго акаўнта ({url}), у адзін клік і без тлумачэння прычын. Скасаванне дзейнічае з канца ўжо аплачанага перыяду: да таго дня Вы карыстаецеся ўсім, як раней.",
  s5Titolo: "Ваша права на адмову ад дагавора",
  s5Diritto: "Калі Вы купляеце як спажывец, у Вас ёсць 14 дзён з моманту заключэння дагавора, каб перадумаць, без тлумачэння якіх-небудзь прычын.",
  s5Come: "Каб скарыстацца ім, дастаткова Вашай яўнай заявы: напішыце на {email} да заканчэння 14 дзён. Асаблівы бланк не патрэбны — падыдзе любая фраза, з якой зразумела, што Вы жадаеце адмовіцца ад дагавора.",
  s5Rimborso: "Мы вернем грошы на працягу 14 дзён з моманту Вашага паведамлення, тым самым спосабам аплаты, якім Вы карысталіся, без якіх-небудзь выдаткаў для Вас.",
  s5ConSpunta: "Вы папрасілі актываваць сэрвіс адразу, да заканчэння 14 дзён. Калі Вы адмовіцеся ад дагавора ў гэтыя дні, мы возьмем з Вас толькі суму, прапарцыйную колькасці дзён, на працягу якіх Вы мелі сэрвіс, разлічаную ад агульнай узгодненай цаны: астатняе мы Вам вернем.",
  s5SenzaSpunta: "Вы не прасілі нас актываваць сэрвіс да заканчэння 14 дзён. Мы ўсё роўна яго актывавалі, бо нам здаецца няправільным прымушаць Вас чакаць два тыдні пасля аплаты — але наступства на Вашу карысць: калі Вы адмовіцеся ад дагавора цягам 14 дзён, мы вернем усю суму цалкам, нічога не ўтрымліваючы за выкарыстаныя дні.",
  s5Continuativo: "Наш сэрвіс — гэта бесперапынная лічбавая паслуга, а не файл, які спампоўваюць адзін раз: права на адмову ад дагавора не губляецца праз тое, што сэрвіс ужо актываваны.",
  s6Titolo: "Тыпавы бланк адмовы ад дагавора",
  s6Avvertenza: "(запоўніце і дашліце нам яго толькі ў тым выпадку, калі жадаеце адмовіцца ад дагавора)",
  s6Destinatario: "Атрымальнік: {venditore}",
  s6Dichiarazione: "Гэтым самым я/мы (*) паведамляю/паведамляем пра адмову ад майго/нашага (*) дагавора на прадастаўленне наступнай паслугі:",
  s6Ordinato: "Заказана (*) / атрымана (*):",
  s6Nome: "Імя спажыўца(-оў):",
  s6Indirizzo: "Адрас спажыўца(-оў):",
  s6Firma: "Подпіс спажыўца(-оў) (толькі калі бланк дасылаецца на паперы):",
  s6Data: "Дата:",
  s6Nota: "(*) Непатрэбнае закрэсліць.",
  s7Titolo: "Што і калі Вы адзначылі",
  s7Spunta1: "{data} Вы адзначылі: «{spunta}»",
  s7Spunta2Si: "А таксама адзначылі: «{spunta}»",
  s7Spunta2No: "Вы не адзначылі просьбу пра неадкладную актывацыю: поле было пустое, і Вы пакінулі яго пустым.",
  s7Termini: "Вы прынялі Умовы абслугоўвання, версія {versione}. Яны дададзены да гэтага ліста тэкставым файлам: захавайце іх разам з ім, бо гэта тая версія, якая дзейнічае для Вашага дагавора.",
  s7TerminiAltraLingua: "Вы прынялі Умовы абслугоўвання, версія {versione}. Яны дададзены да гэтага ліста тэкставым файлам ({lingua}): дагавор існуе толькі на італьянскай і англійскай, і аўтэнтычнай з'яўляецца італьянская версія. Калі Вам патрэбна тлумачэнне на Вашай мове, напішыце нам — і мы яго дамо.",
  s8Titolo: "Заканадаўчая гарантыя адпаведнасці",
  s8Garanzia: "Як і для любой лічбавай паслугі, прададзенай спажыўцу, Вы маеце права на заканадаўчую гарантыю адпаведнасці, прадугледжаную артыкуламі 135-octies і наступнымі італьянскага Кодэкса спажывання (Codice del Consumo): калі сэрвіс не працуе так, як абяцана, Вы можаце запатрабаваць ад нас аднавіць яго, а калі ў нас не атрымаецца — атрымаць зніжку цаны або спыненне дагавора з вяртаннем грошай за нявыкарыстаную частку.",
  s8Aggiornamenti: "Абнаўленні, неабходныя для таго, каб сэрвіс заставаўся адпаведным, уключаны ў цану на ўвесь тэрмін падпіскі.",
  s9Titolo: "Як гэта працуе і з чым",
  s9Browser: "Immaginia працуе ў актуальным браўзеры (Chrome, Edge, Firefox або Safari) на камп'ютары, планшэце і тэлефоне: нічога ўсталёўваць не трэба, і асаблівая аперацыйная сістэма не патрабуецца.",
  s9Export: "Вы можаце экспартаваць свае праекты ў PNG, JPG, WebP, SVG і PDF, а таксама захаваць рабочы файл, каб потым загрузіць яго зноў. Мы не ставім вадзяныя знакі на экспарт у Вашым плане і не блакуем спампоўку.",
  s9Fine: "Калі аднойчы Вы скасуеце падпіску або пяройдзеце на бясплатны план, Вашы праекты застануцца Вашымі: Вы заўсёды зможаце адкрыць іх, змяніць і спампаваць. Зноў пачнуць дзейнічаць абмежаванні бясплатнага плана, але мы нічога не зачыняем на замок.",
  s10Titolo: "Скаргі і падтрымка",
  s10Reclami: "Пры любой праблеме або скарзе пішыце на {email} або стварыце запыт на {url}. Мы адказваем на працягу двух рабочых дзён.",
  s10Indirizzo: "Адрас для пісьмовых скаргаў той самы, што і адрас сядзібы: {indirizzo}.",
  s11Titolo: "Хто прадаў Вам сэрвіс",
  s11Societa: "{riga}.",
  s11Contatti: "Электронная пошта: {email}. Код атрымальніка для электроннага рахунку-фактуры: {sdi}.",
};
