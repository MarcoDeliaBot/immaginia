import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// POLACCO — tradotto dall'italiano il 9 agosto 2026.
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
//  · Forma zwracania się: użyłem formy na „Ty” (2. os. lp.), a nie obowiązkowego w polskich relacjach handlowych „Pan/Pani”. To świadoma decyzja pod punkt 7 (produkt mówi jak człowiek, marka cyfrowa dla twórców), ale recenzent może uznać ją za zbyt poufałą w dokumencie umownym — polska norma prawno-handl
//  · Rodzaj gramatyczny: polski czas przeszły odmienia się przez rodzaj („kupiłeś”/„kupiłaś”). Wybrałem formę męską, co jest częstą, ale krytykowaną praktyką. Gdyby recenzent chciał neutralności, trzeba przejść na konstrukcje bezosobowe („Twoje zamówienie obejmuje…”, „zakup obejmuje…”) — przy formie „Pan
//  · `ordine.pulsante`: polska ustawa o prawach konsumenta (art. 17 ust. 3) wymaga sformułowania „zamówienie z obowiązkiem zapłaty” albo innego równoważnego jednoznacznego sformułowania — nie narzuca jednego brzmienia jak niemieckie „Zahlungspflichtig bestellen”. Wybrałem „Zamawiam z obowiązkiem zapłaty”
//  · `s6*`: użyłem brzmienia z załącznika nr 2 do polskiej ustawy o prawach konsumenta (implementacja załącznika I część B dyrektywy 2011/83/UE), a nie tłumaczenia z włoskiego. Pominąłem tylko elementy, których nie ma w oryginale włoskim (adres, telefon i e-mail sprzedawcy są u nas zwinięte w {venditore}
//  · „Regulamin” zamiast dosłownego „Warunki świadczenia usług”: w Polsce dokument ten nazywa się regulaminem (pojęcie ustawowe, art. 8 ustawy o świadczeniu usług drogą elektroniczną) i konsument rozpozna go pod tą nazwą. Recenzent trzymający się litery oryginału może woleć „Warunki korzystania z usługi”
//  · „Odstąpienie od umowy” (prawo z 14 dni) i „rezygnacja/wypowiedzenie” (zakończenie abonamentu na przyszłość) to w polskim prawie dwie różne instytucje. Rozdzieliłem je konsekwentnie: sekcje s4 i `ordine.disdetta` mówią o rezygnacji/wypowiedzeniu, s5 i s6 wyłącznie o odstąpieniu. We włoskim oryginale 
// ───────────────────────────────────────────────────────────────────────────
export const pl: TestiConferma = {
  oggetto: "Potwierdzenie zamówienia — {piano} {periodo}",
  periodoMensile: "miesięczny",
  periodoAnnuale: "roczny",
  titolo: "Zamówienie zostało potwierdzone",
  salutoCon: "Dzień dobry, {nome},",
  salutoSenza: "Dzień dobry,",
  intro: "{saluto} dziękujemy. Poniżej znajduje się potwierdzenie zawartej właśnie umowy. Prosimy je zachować: zawiera informacje, które zgodnie z prawem musimy przekazać w formie umożliwiającej ponowne przeczytanie ich w dowolnym momencie, a zaakceptowany Regulamin jest załączony do tej wiadomości.",
  pulsante: "Otwórz Immaginia",
  piede: "Otrzymujesz tę wiadomość, ponieważ kupiłeś abonament w Immaginia: to potwierdzenie zamówienia, a nie wiadomość reklamowa. W załączniku znajduje się Regulamin w wersji, którą zaakceptowałeś.",
  s1Titolo: "Co kupiłeś",
  s1Cosa: "{piano}, abonament {periodo}.",
  s1Descrizione: "Immaginia to edytor graficzny działający w przeglądarce. Plan {livello} obejmuje: {caratteristiche}.",
  carSpazio: "{valore} miejsca na Twoje projekty",
  carAi: "{valore} operacji sztucznej inteligencji miesięcznie",
  carBrand: "{valore} zestawów marki",
  carMusica: "{valore} utworów muzycznych miesięcznie",
  s2Titolo: "Ile to kosztuje",
  s2Prezzo: "{importo} € {perPeriodo}, z VAT. Nie ma żadnych dodatkowych kosztów.",
  perPeriodoMensile: "miesięcznie",
  perPeriodoAnnuale: "rocznie",
  s2OggiZero: "Dziś nie pobraliśmy żadnej opłaty: korzystasz z miesięcy zdobytych w nagrodach. Cena powyżej to ta, którą zapłacisz, gdy się skończą.",
  s2OggiMeno: "Dziś pobraliśmy {importo} €, ponieważ skorzystałeś ze zniżki. Cena powyżej to cena umowna.",
  s2Rincaro: "Po dwunastu miesiącach cena odnowienia wyniesie {importo} € {perPeriodo}. Mówimy o tym już teraz, bo jest to część umowy: to nie jest podwyżka wprowadzona później.",
  s2Primi500: "Jesteś wśród pierwszych 500 klientów: ta cena pozostaje Twoja także przy odnowieniach, dopóki nie zrezygnujesz z abonamentu.",
  s3Titolo: "Kiedy się zaczyna i jak zapłaciłeś",
  s3Data: "Zamówienie z dnia {data}.",
  s3Pagamento: "Zapłaciłeś kartą lub przez PayPal za pośrednictwem Stripe, który obsługuje płatność w naszym imieniu: dane Twojej karty nie przechodzą przez nasze serwery.",
  s3Attivo: "Usługa jest aktywna od razu: możesz się zalogować i korzystać ze wszystkich funkcji swojego planu, gdy tylko otrzymasz tę wiadomość.",
  s3Rinnovo: "Kolejne odnowienie przewidziane jest na {data}.",
  s4Titolo: "Czas trwania, odnowienie i rezygnacja",
  s4DurataMensile: "Umowa trwa miesiąc i odnawia się automatycznie co miesiąc, dopóki jej nie wypowiesz.",
  s4DurataAnnuale: "Umowa trwa rok i odnawia się automatycznie co roku, dopóki jej nie wypowiesz.",
  s4NessunVincolo: "Nie ma żadnego minimalnego okresu: nie jesteś związany na żaden czas.",
  s4Disdetta: "Możesz zrezygnować w dowolnym momencie w ustawieniach swojego konta ({url}), jednym kliknięciem i bez podawania powodu. Rezygnacja działa od końca opłaconego już okresu: do tego dnia korzystasz ze wszystkiego.",
  s5Titolo: "Twoje prawo odstąpienia od umowy",
  s5Diritto: "Jeśli kupujesz jako konsument, masz 14 dni od zawarcia umowy na zmianę zdania, bez podawania jakiejkolwiek przyczyny.",
  s5Come: "Aby skorzystać z tego prawa, wystarczy Twoje wyraźne oświadczenie: napisz na {email} przed upływem 14 dni. Nie jest potrzebny żaden szczególny formularz — wystarczy każde zdanie, z którego wynika, że chcesz odstąpić od umowy.",
  s5Rimborso: "Zwrócimy pieniądze w ciągu 14 dni od Twojego zgłoszenia, tą samą metodą płatności, z której skorzystałeś, bez żadnych kosztów z Twojej strony.",
  s5ConSpunta: "Poprosiłeś o natychmiastowe uruchomienie usługi, przed upływem 14 dni. Jeśli odstąpisz od umowy w tym czasie, obciążymy Cię wyłącznie kwotą proporcjonalną do dni, w których miałeś usługę, obliczoną na podstawie uzgodnionej ceny całkowitej: resztę zwracamy.",
  s5SenzaSpunta: "Nie poprosiłeś nas o uruchomienie usługi przed upływem 14 dni. Uruchomiliśmy ją mimo to, bo wydaje nam się niesłuszne kazać Ci czekać dwa tygodnie po dokonaniu płatności — ale skutek jest na Twoją korzyść: jeśli odstąpisz od umowy w ciągu 14 dni, zwrócimy całą kwotę, nie potrącając nic za wykorzystane dni.",
  s5Continuativo: "Nasza usługa to ciągła usługa cyfrowa, a nie plik pobierany jednorazowo: prawo odstąpienia od umowy nie wygasa z tego powodu, że usługa jest już aktywna.",
  s6Titolo: "Wzór formularza odstąpienia od umowy",
  s6Avvertenza: "(formularz ten należy wypełnić i odesłać tylko w przypadku chęci odstąpienia od umowy)",
  s6Destinatario: "Adresat: {venditore}",
  s6Dichiarazione: "Ja/My(*) niniejszym informuję/informujemy(*) o moim/naszym odstąpieniu od umowy o świadczenie następującej usługi:",
  s6Ordinato: "Data zamówienia(*)/odbioru(*):",
  s6Nome: "Imię i nazwisko konsumenta(-ów):",
  s6Indirizzo: "Adres konsumenta(-ów):",
  s6Firma: "Podpis konsumenta(-ów) (tylko jeżeli formularz jest przesyłany w wersji papierowej):",
  s6Data: "Data:",
  s6Nota: "(*) Niepotrzebne skreślić.",
  s7Titolo: "Co zaznaczyłeś i kiedy",
  s7Spunta1: "Dnia {data} zaznaczyłeś: «{spunta}»",
  s7Spunta2Si: "Zaznaczyłeś także: «{spunta}»",
  s7Spunta2No: "Nie zaznaczyłeś prośby o natychmiastowe uruchomienie usługi: pole było puste i takie je zostawiłeś.",
  s7Termini: "Zaakceptowałeś Regulamin w wersji {versione}. Znajdziesz go w załączniku do tej wiadomości jako plik tekstowy: zachowaj go razem z nią, ponieważ jest to wersja mająca zastosowanie do Twojej umowy.",
  s7TerminiAltraLingua: "Zaakceptowałeś Regulamin w wersji {versione}. Znajdziesz go w załączniku do tej wiadomości jako plik tekstowy, w języku {lingua}: umowa istnieje wyłącznie po włosku i po angielsku, a wersją wiążącą jest wersja włoska. Jeśli potrzebujesz wyjaśnień w swoim języku, napisz do nas, a ich udzielimy.",
  s8Titolo: "Ustawowa gwarancja zgodności",
  s8Garanzia: "Tak jak w przypadku każdej usługi cyfrowej sprzedawanej konsumentowi, przysługuje Ci ustawowa gwarancja zgodności przewidziana w articoli 135-octies e seguenti del Codice del Consumo: jeśli usługa nie działa tak, jak obiecaliśmy, możesz zażądać przywrócenia jej zgodności, a jeśli nam się to nie uda — uzyskać obniżenie ceny albo zakończenie umowy wraz ze zwrotem za niewykorzystaną część.",
  s8Aggiornamenti: "Aktualizacje niezbędne do utrzymania zgodności usługi są wliczone w cenę przez cały czas trwania abonamentu.",
  s9Titolo: "Jak to działa i na czym",
  s9Browser: "Immaginia działa w aktualnej przeglądarce (Chrome, Edge, Firefox lub Safari), na komputerze, tablecie i telefonie: nie trzeba niczego instalować ani mieć określonego systemu operacyjnego.",
  s9Export: "Możesz eksportować swoje projekty do PNG, JPG, WebP, SVG i PDF oraz zapisywać plik roboczy, by wczytać go ponownie. Nie umieszczamy znaków wodnych na eksportach w Twoim planie i nie blokujemy pobierania.",
  s9Fine: "Jeśli kiedyś zrezygnujesz albo przejdziesz na plan darmowy, Twoje projekty pozostają Twoje: zawsze możesz je otworzyć, edytować i pobrać. Wracają wtedy limity planu darmowego, ale niczego nie zamykamy na klucz.",
  s10Titolo: "Reklamacje i pomoc",
  s10Reclami: "W razie jakiegokolwiek problemu lub reklamacji napisz na {email} albo zgłoś sprawę przez {url}. Odpowiadamy w ciągu dwóch dni roboczych.",
  s10Indirizzo: "Adres do reklamacji pisemnych jest taki sam jak adres siedziby: {indirizzo}.",
  s11Titolo: "Kto sprzedał Ci usługę",
  s11Societa: "{riga}.",
  s11Contatti: "Poczta elektroniczna: {email}. Kod odbiorcy do faktury elektronicznej: {sdi}.",
};
