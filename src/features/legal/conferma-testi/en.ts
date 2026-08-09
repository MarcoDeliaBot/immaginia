import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// INGLESE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · s6* — I used the wording of the model withdrawal form as it appears in the English text of Annex I(B) of Directive 2011/83/EU. The official English form says "contract of sale of the following goods (*)/for the provision of the following service (*)"; since Immaginia only ever supplies a service, I 
//  · s6Ordinato — the official English form reads "Ordered on (*)/received on (*)"; the "received on" leg is meaningless for a service but it is part of the statutory wording, so I kept it, as the Italian does.
//  · s8Garanzia — "articoli 135-octies e seguenti del Codice del Consumo" is left in Italian as instructed, with an English gloss in brackets so an English-speaking consumer knows what is being cited. If the client prefers the citation bare, drop the parenthesis.
//  · s8Garanzia — for "la fine del contratto" I wrote "termination of the contract", the term used in the English text of Directive (EU) 2019/770; "rescission" or "cancellation" would also be defensible but are less standard in EU consumer law English.
//  · s5Diritto / s5Titolo — "recesso" is rendered as "withdrawal", the EU directive term, not the more colloquial "cancellation", which is reserved here for ending the subscription (s4Disdetta). The two must stay distinct: they are different rights with different effects.
//  · s7Spunta1 / s7Spunta2Si — the Italian guillemets are rendered as straight double quotes, which means the JSON value contains escaped quotes. If the email template escapes HTML, prefer curly quotes to avoid double-escaping.
// ───────────────────────────────────────────────────────────────────────────
export const en: TestiConferma = {
  oggetto: "Order confirmation — {piano}, {periodo}",
  periodoMensile: "monthly",
  periodoAnnuale: "annual",
  titolo: "Your order is confirmed",
  salutoCon: "Hi {nome},",
  salutoSenza: "Hi,",
  intro: "{saluto} thank you. Below is the confirmation of the contract you have just entered into. Keep it: it contains the information we are required by law to give you in a form you can read again whenever you like, and the Terms you accepted are attached to this email.",
  pulsante: "Open Immaginia",
  piede: "You are receiving this email because you bought a subscription on Immaginia: it is your order confirmation, not a marketing message. Attached you will find the Terms of Service in the version you accepted.",
  s1Titolo: "What you bought",
  s1Cosa: "{piano}, {periodo} subscription.",
  s1Descrizione: "Immaginia is a graphic editor that runs in your browser. The {livello} plan includes: {caratteristiche}.",
  carSpazio: "{valore} of storage for your projects",
  carAi: "{valore} artificial intelligence operations per month",
  carBrand: "{valore} brand kits",
  carMusica: "{valore} music tracks per month",
  s2Titolo: "What it costs",
  s2Prezzo: "€{importo} {perPeriodo}, VAT included. There are no additional charges.",
  perPeriodoMensile: "per month",
  perPeriodoAnnuale: "per year",
  s2OggiZero: "We did not charge you anything today: you are using the months you earned through rewards. The price above is what you will pay once they run out.",
  s2OggiMeno: "Today we charged you €{importo}, because you used a discount. The price above is the contract price.",
  s2Rincaro: "After twelve months the renewal price becomes €{importo} {perPeriodo}. We are telling you now because it is part of the contract: it is not an increase decided later.",
  s2Primi500: "You are among the first 500 customers: this price stays yours at renewal too, for as long as you keep your subscription.",
  s3Titolo: "When it starts and how you paid",
  s3Data: "Order placed on {data}.",
  s3Pagamento: "You paid by card or PayPal through Stripe, which handles the payment for us: your card details never pass through our servers.",
  s3Attivo: "The service is active straight away: you can sign in and use every feature of your plan as soon as you receive this email.",
  s3Rinnovo: "Your next renewal is scheduled for {data}.",
  s4Titolo: "Duration, renewal and cancellation",
  s4DurataMensile: "The contract lasts one month and renews automatically every month, until you cancel it.",
  s4DurataAnnuale: "The contract lasts one year and renews automatically every year, until you cancel it.",
  s4NessunVincolo: "There is no minimum term: you are not tied in for any period.",
  s4Disdetta: "You can cancel whenever you like from your account settings ({url}), with one click and without having to give a reason. Cancellation takes effect at the end of the period you have already paid for: until that day you keep using everything.",
  s5Titolo: "Your right of withdrawal",
  s5Diritto: "If you are buying as a consumer, you have 14 days from the conclusion of the contract to change your mind, without having to give any reason.",
  s5Come: "To exercise it, an explicit statement from you is enough: write to {email} before the 14 days are up. No particular form is needed — any wording that makes clear you want to withdraw will do.",
  s5Rimborso: "We refund you within 14 days of your notice, using the same payment method you used, at no cost to you.",
  s5ConSpunta: "You asked us to activate the service straight away, before the 14 days were up. If you withdraw during those days, we only charge you an amount proportionate to the days you had the service, calculated on the total agreed price: we give the rest back to you.",
  s5SenzaSpunta: "You did not ask us to activate the service before the 14 days were up. We activated it anyway, because it seems wrong to us to make you wait two weeks after you have paid — but the consequence is in your favour: if you withdraw within the 14 days we give you back the full amount, keeping nothing for the days you used.",
  s5Continuativo: "Ours is an ongoing digital service, not a file you download once: the right of withdrawal is not lost merely because the service is already active.",
  s6Titolo: "Model withdrawal form",
  s6Avvertenza: "(complete and return this form only if you wish to withdraw from the contract)",
  s6Destinatario: "To: {venditore}",
  s6Dichiarazione: "I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale for the supply of the following service:",
  s6Ordinato: "Ordered on (*) / received on (*):",
  s6Nome: "Name of consumer(s):",
  s6Indirizzo: "Address of consumer(s):",
  s6Firma: "Signature of consumer(s) (only if this form is notified on paper):",
  s6Data: "Date:",
  s6Nota: "(*) Delete as appropriate.",
  s7Titolo: "What you ticked, and when",
  s7Spunta1: "On {data} you ticked: \"{spunta}\"",
  s7Spunta2Si: "And you also ticked: \"{spunta}\"",
  s7Spunta2No: "You did not tick the request for immediate activation: the box was empty and you left it empty.",
  s7Termini: "You accepted the Terms of Service, version {versione}. You will find them attached to this email as a text file: keep them together with this message, because they are the version that applies to your contract.",
  s7TerminiAltraLingua: "You accepted the Terms of Service, version {versione}. You will find them attached to this email as a text file, in {lingua}: the contract exists only in Italian and in English, and the Italian version is the authoritative one. If you need an explanation in your own language, write to us and we will give you one.",
  s8Titolo: "The legal guarantee of conformity",
  s8Garanzia: "As with every digital service sold to a consumer, you are entitled to the legal guarantee of conformity provided for by articoli 135-octies e seguenti del Codice del Consumo (articles 135-octies and following of the Italian Consumer Code): if the service does not work as promised, you can ask us to bring it back into conformity and, if we fail, obtain a price reduction or the termination of the contract with a refund of the part you did not enjoy.",
  s8Aggiornamenti: "The updates needed to keep the service in conformity are included in the price, for the whole duration of the subscription.",
  s9Titolo: "How it works, and what you need",
  s9Browser: "Immaginia runs in an up-to-date browser (Chrome, Edge, Firefox or Safari), on computers, tablets and phones: there is nothing to install and you do not need a particular operating system.",
  s9Export: "You can export your projects as PNG, JPG, WebP, SVG and PDF, and save the working file to load it again later. We do not put watermarks on exports from your plan and we do not block downloads.",
  s9Fine: "If one day you cancel or move to the free plan, your projects stay yours: you can always open them, edit them and download them. The limits of the free plan apply again, but we do not lock anything away.",
  s10Titolo: "Complaints and support",
  s10Reclami: "For any problem or complaint, write to {email}, or open a request at {url}. We reply within two working days.",
  s10Indirizzo: "The address for written complaints is the same as our registered office: {indirizzo}.",
  s11Titolo: "Who sold you the service",
  s11Societa: "{riga}.",
  s11Contatti: "Email: {email}. Recipient code for electronic invoicing: {sdi}.",
};
