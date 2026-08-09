import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// TEDESCO — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 5 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · Höflichkeitsform: durchgehend „Sie", obwohl das Original duzt. Im deutschen Geschäftsverkehr wäre das Duzen eines unbekannten Vertragspartners in einem Rechtsdokument unpassend; der Ton bleibt aber bewusst kurz und unbürokratisch.
//  · s6Avvertenza: übernommen ist der amtliche Wortlaut aus Anhang I Teil B (deutsche Fassung der RL 2011/83/EU, wie in Art. 246a EGBGB Anlage 2 umgesetzt) — deshalb hier ausnahmsweise die vollständige amtliche Satzform statt der kürzeren italienischen Klammerbemerkung.
//  · s6Dichiarazione: Der amtliche deutsche Mustertext lautet „…über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)". Da hier nur eine Dienstleistung verkauft wird, wurde die Warenvariante weggelassen und das (*) nach „Dienstleistung" gestrichen — sonst hätte die Fußnote
//  · s6Ordinato: amtliche deutsche Fassung ist „Bestellt am (*)/erhalten am (*)"; bei einer reinen Dienstleistung ist „erhalten am" faktisch gegenstandslos, wurde aber beibehalten, weil das Muster gesetzlich vorgegeben ist.
//  · s8Titolo/s8Garanzia: „garanzia legale di conformità" ist als „gesetzliche Gewährleistung für Vertragsmäßigkeit" wiedergegeben (Terminologie der Digitale-Inhalte-Richtlinie 2019/770). Eine gleichwertige Variante wäre „gesetzliche Mängelhaftung", die für deutsche Verbraucher vertrauter klingt, sich ab
//  · Die Normzitierung „articoli 135-octies e seguenti del Codice del Consumo" bleibt unübersetzt italienisch, wie vorgegeben; ein Übersetzer, der Lesbarkeit vorzieht, würde eine Klammererläuterung („italienisches Verbrauchergesetzbuch") ergänzen wollen.
// ───────────────────────────────────────────────────────────────────────────
export const de: TestiConferma = {
  oggetto: "Auftragsbestätigung — {piano} {periodo}",
  periodoMensile: "monatlich",
  periodoAnnuale: "jährlich",
  titolo: "Ihre Bestellung ist bestätigt",
  salutoCon: "Hallo {nome},",
  salutoSenza: "Hallo,",
  intro: "{saluto} vielen Dank. Unten finden Sie die Bestätigung des soeben geschlossenen Vertrags. Bewahren Sie sie auf: Sie enthält die Informationen, die wir Ihnen von Gesetzes wegen in einer Form geben müssen, in der Sie sie jederzeit nachlesen können. Die von Ihnen akzeptierten Nutzungsbedingungen sind dieser E-Mail beigefügt.",
  pulsante: "Immaginia öffnen",
  piede: "Sie erhalten diese E-Mail, weil Sie ein Abonnement bei Immaginia gekauft haben: Sie ist die Bestätigung Ihrer Bestellung, keine Werbung. Im Anhang finden Sie die Nutzungsbedingungen in der Fassung, die Sie akzeptiert haben.",
  s1Titolo: "Was Sie gekauft haben",
  s1Cosa: "{piano}, Abonnement ({periodo}).",
  s1Descrizione: "Immaginia ist ein Grafikeditor, der im Browser läuft. Der Tarif {livello} umfasst: {caratteristiche}.",
  carSpazio: "{valore} Speicherplatz für Ihre Projekte",
  carAi: "{valore} KI-Vorgänge pro Monat",
  carBrand: "{valore} Marken-Kits",
  carMusica: "{valore} Musiktitel pro Monat",
  s2Titolo: "Was es kostet",
  s2Prezzo: "{importo} € {perPeriodo}, inklusive Mehrwertsteuer. Es fallen keine zusätzlichen Kosten an.",
  perPeriodoMensile: "pro Monat",
  perPeriodoAnnuale: "pro Jahr",
  s2OggiZero: "Heute haben wir Ihnen nichts berechnet: Sie nutzen die Monate, die Sie sich über die Prämien verdient haben. Der oben genannte Preis ist der, den Sie zahlen, wenn diese Monate aufgebraucht sind.",
  s2OggiMeno: "Heute haben wir Ihnen {importo} € berechnet, weil Sie einen Rabatt genutzt haben. Der oben genannte Preis ist der vertraglich vereinbarte Preis.",
  s2Rincaro: "Nach zwölf Monaten beträgt der Verlängerungspreis {importo} € {perPeriodo}. Wir sagen es Ihnen jetzt, weil es Teil des Vertrags ist: Es handelt sich nicht um eine nachträglich beschlossene Erhöhung.",
  s2Primi500: "Sie gehören zu den ersten 500 Kundinnen und Kunden: Dieser Preis bleibt auch bei den Verlängerungen Ihr Preis, solange Sie das Abonnement nicht beenden.",
  s3Titolo: "Wann es startet und wie Sie bezahlt haben",
  s3Data: "Bestellung vom {data}.",
  s3Pagamento: "Sie haben mit Karte oder PayPal über Stripe bezahlt, das die Zahlung für uns abwickelt: Ihre Kartendaten laufen nicht über unsere Server.",
  s3Attivo: "Der Dienst ist sofort aktiv: Sie können sich anmelden und alle Funktionen Ihres Tarifs nutzen, sobald Sie diese E-Mail erhalten.",
  s3Rinnovo: "Die nächste Verlängerung ist für den {data} vorgesehen.",
  s4Titolo: "Laufzeit, Verlängerung und Kündigung",
  s4DurataMensile: "Der Vertrag läuft einen Monat und verlängert sich automatisch jeden Monat, bis Sie ihn kündigen.",
  s4DurataAnnuale: "Der Vertrag läuft ein Jahr und verlängert sich automatisch jedes Jahr, bis Sie ihn kündigen.",
  s4NessunVincolo: "Es gibt keine Mindestlaufzeit: Sie sind an keinen Zeitraum gebunden.",
  s4Disdetta: "Sie können jederzeit in den Einstellungen Ihres Kontos kündigen ({url}), mit einem Klick und ohne Angabe von Gründen. Die Kündigung wird zum Ende des bereits bezahlten Zeitraums wirksam: Bis dahin können Sie alles weiter nutzen.",
  s5Titolo: "Ihr Widerrufsrecht",
  s5Diritto: "Wenn Sie als Verbraucher kaufen, haben Sie ab Vertragsschluss 14 Tage Zeit, es sich anders zu überlegen, ohne Angabe von Gründen.",
  s5Come: "Für die Ausübung genügt eine ausdrückliche Erklärung von Ihnen: Schreiben Sie an {email}, bevor die 14 Tage ablaufen. Ein bestimmtes Formular ist nicht nötig — jede Formulierung reicht, aus der hervorgeht, dass Sie widerrufen möchten.",
  s5Rimborso: "Wir erstatten Ihnen den Betrag innerhalb von 14 Tagen nach Ihrer Mitteilung über dasselbe Zahlungsmittel, das Sie verwendet haben, ohne Kosten für Sie.",
  s5ConSpunta: "Sie haben verlangt, dass der Dienst sofort aktiviert wird, noch vor Ablauf der 14 Tage. Wenn Sie innerhalb dieser Frist widerrufen, berechnen wir Ihnen nur einen anteiligen Betrag für den Zeitraum, in dem Ihnen der Dienst zur Verfügung stand, berechnet auf der Grundlage des vereinbarten Gesamtpreises: Den Rest erstatten wir Ihnen.",
  s5SenzaSpunta: "Sie haben uns nicht darum gebeten, den Dienst vor Ablauf der 14 Tage zu aktivieren. Wir haben ihn trotzdem aktiviert, weil wir es nicht richtig finden, Sie nach der Zahlung zwei Wochen warten zu lassen — die Folge ist aber zu Ihren Gunsten: Wenn Sie innerhalb der 14 Tage widerrufen, erstatten wir Ihnen den vollen Betrag, ohne etwas für die genutzten Tage einzubehalten.",
  s5Continuativo: "Unser Dienst ist eine fortlaufende digitale Dienstleistung, keine Datei, die man einmal herunterlädt: Das Widerrufsrecht geht nicht dadurch verloren, dass der Dienst bereits aktiv ist.",
  s6Titolo: "Muster-Widerrufsformular",
  s6Avvertenza: "(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)",
  s6Destinatario: "An: {venditore}",
  s6Dichiarazione: "Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über die Erbringung der folgenden Dienstleistung:",
  s6Ordinato: "Bestellt am (*) / erhalten am (*):",
  s6Nome: "Name des/der Verbraucher(s):",
  s6Indirizzo: "Anschrift des/der Verbraucher(s):",
  s6Firma: "Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier):",
  s6Data: "Datum:",
  s6Nota: "(*) Unzutreffendes streichen.",
  s7Titolo: "Was Sie angekreuzt haben, und wann",
  s7Spunta1: "Am {data} haben Sie angekreuzt: «{spunta}»",
  s7Spunta2Si: "Und Sie haben außerdem angekreuzt: «{spunta}»",
  s7Spunta2No: "Sie haben die Bitte um sofortige Aktivierung nicht angekreuzt: Das Kästchen war leer und Sie haben es leer gelassen.",
  s7Termini: "Sie haben die Nutzungsbedingungen in der Fassung {versione} akzeptiert. Sie finden sie dieser E-Mail als Textdatei beigefügt: Bewahren Sie beides zusammen auf, denn das ist die für Ihren Vertrag geltende Fassung.",
  s7TerminiAltraLingua: "Sie haben die Nutzungsbedingungen in der Fassung {versione} akzeptiert. Sie finden sie dieser E-Mail als Textdatei beigefügt, auf {lingua}: Den Vertrag gibt es nur auf Italienisch und auf Englisch, und maßgeblich ist die italienische Fassung. Wenn Sie eine Erklärung in Ihrer Sprache brauchen, schreiben Sie uns und wir geben sie Ihnen.",
  s8Titolo: "Die gesetzliche Gewährleistung für Vertragsmäßigkeit",
  s8Garanzia: "Wie bei jeder digitalen Dienstleistung, die an einen Verbraucher verkauft wird, haben Sie Anspruch auf die gesetzliche Gewährleistung nach den Artikeln 135-octies ff. des italienischen Verbrauchergesetzbuchs (Codice del Consumo): Wenn der Dienst nicht wie versprochen funktioniert, können Sie von uns verlangen, dass wir den vertragsgemäßen Zustand wiederherstellen; gelingt uns das nicht, können Sie eine Minderung des Preises oder die Beendigung des Vertrags mit Erstattung des nicht genutzten Teils verlangen.",
  s8Aggiornamenti: "Die Aktualisierungen, die nötig sind, um den Dienst vertragsgemäß zu halten, sind für die gesamte Dauer des Abonnements im Preis enthalten.",
  s9Titolo: "Wie es funktioniert und womit",
  s9Browser: "Immaginia läuft in einem aktuellen Browser (Chrome, Edge, Firefox oder Safari), auf Computer, Tablet und Smartphone: Es gibt nichts zu installieren und es ist kein bestimmtes Betriebssystem nötig.",
  s9Export: "Sie können Ihre Projekte als PNG, JPG, WebP, SVG und PDF exportieren und die Arbeitsdatei speichern, um sie wieder zu laden. Wir setzen keine Wasserzeichen auf die Exporte Ihres Tarifs und blockieren den Download nicht.",
  s9Fine: "Wenn Sie eines Tages kündigen oder zum kostenlosen Tarif wechseln, gehören Ihre Projekte weiterhin Ihnen: Sie können sie nach wie vor öffnen, bearbeiten und herunterladen. Es gelten dann wieder die Grenzen des kostenlosen Tarifs, aber wir sperren nichts weg.",
  s10Titolo: "Beschwerden und Support",
  s10Reclami: "Bei Problemen oder Beschwerden schreiben Sie an {email} oder stellen Sie eine Anfrage über {url}. Wir antworten innerhalb von zwei Werktagen.",
  s10Indirizzo: "Die Anschrift für schriftliche Beschwerden ist dieselbe wie die des Firmensitzes: {indirizzo}.",
  s11Titolo: "Wer Ihnen den Dienst verkauft hat",
  s11Societa: "{riga}.",
  s11Contatti: "E-Mail: {email}. Empfängerkennung für die elektronische Rechnung: {sdi}.",
};
