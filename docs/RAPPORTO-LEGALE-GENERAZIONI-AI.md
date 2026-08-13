# Generazioni AI di Immaginia — archivio, Gallery e regole legali

> Ricerca del 12 agosto 2026. Documento di prodotto e di preparazione legale,
> non parere professionale. Prima di pubblicare nuove Condizioni, Privacy o
> regole della Gallery serve una revisione di un legale abilitato in Italia.

## Conclusione esecutiva

Immaginia può ottenere molto più controllo di oggi, ma non con una clausola
generica del tipo «tutto ciò che crei è nostro» o «possiamo cancellarti per
qualunque motivo». Nel mercato esistono condizioni molto aggressive, ma per un
servizio europeo rivolto anche a consumatori sono fragili: il GDPR impone uno
scopo e una durata per i dati; le clausole non negoziate non possono creare uno
squilibrio contrario alla buona fede; la cessazione di un servizio digitale e
l'uso successivo dei contenuti hanno limiti; la moderazione di contenuti
pubblici richiede motivazioni e possibilità di contestazione.

La soluzione più favorevole a Immaginia e insieme difendibile è questa:

1. **Due archivi distinti e dichiarati.** La raccolta del cliente conserva le
   generazioni finché restano nel suo spazio. Il comando «Rimuovi dalla mia
   raccolta» le rende subito invisibili e non più utilizzabili dal servizio
   ordinario; un archivio separato può conservarne immagine e ricetta per
   sicurezza, contestazioni, obblighi o richieste valide delle autorità soltanto
   con finalità, base giuridica, durata e accessi dichiarati. Non è una
   cancellazione segreta né un «per sempre, forse un giorno servirà».
2. **Gallery separata e volontaria.** Il contenuto è privato per impostazione
   predefinita. Solo il comando esplicito «Proponi alla Gallery» rende una
   generazione candidabile. L'Admin sceglie cosa pubblicare, rifiuta o ritira
   liberamente per ragioni editoriali senza cancellare il progetto o l'account.
3. **Licenze a strati.** Sul privato, licenza stretta per erogare il servizio,
   sicurezza e obblighi di legge. Sulla candidatura pubblica, licenza più ampia
   ma leggibile per mostrare, adattare e promuovere la Gallery. Addestramento AI,
   vendita come stock o campagne esterne richiedono una seconda scelta distinta.
4. **Poteri forti con procedura.** Immaginia può rimuovere contenuti, limitare
   funzioni e sospendere account per regole pubbliche, illegalità, frode,
   sicurezza o rischio serio. Per i casi non urgenti dà motivo, preavviso,
   possibilità di correggere e ricorso. «Non ci piace questa persona» non è un
   criterio sicuro per chiudere un account di un consumatore; «questa opera non
   rispetta la linea editoriale della Gallery» è invece una scelta editoriale
   lecita e molto più ampia.
5. **Autorità: collaborazione, non consegna informale.** Si valida una richiesta
   giuridica, si consegnano solo account, intervallo e categorie richieste, si
   registra tutto e si avvisa la persona quando la legge lo permette. Le urgenze
   senza provvedimento sono limitate al pericolo imminente di morte o grave danno
   fisico. Segnalazioni obbligatorie previste dalla legge restano obbligatorie.

## Che cosa esiste davvero oggi

| Area | Oggi | Che cosa resta fuori |
|---|---|---|
| Immagine | Solo le ultime 100 immagini di ciascun abbonato reale | Tutte le immagini gratuite, quelle oltre 100 e quelle anonime; non sono recuperabili dopo la cancellazione |
| Prompt | Un solo testo ricevuto dall'API, tagliato a 500 caratteri | Prompt originale, lingua, traduzione/ottimizzazione e prompt finale non sono separati |
| Stile | Incorporato come frase inglese nel prompt finale | Identificativo e scelta esplicita: nessuno, Fotografia, Illustrazione, Acquerello, Render 3D, Minimal, Disegno a matita |
| Formato | Arriva all'API come rapporto e diventa larghezza/altezza | Identificativo e etichetta scelti non restano come evento: quadrato 1:1, orizzontale 16:9, verticale 9:16, ritratto 3:4, cartolina 4:3 |
| Motore | Il codice usa FLUX.1-schnell, 4 passaggi, con percorso principale e Space gratuito di riserva | Fornitore effettivo, modello/versione, percorso principale/ripiego, passaggi, seme e versione della ricetta non sono uno storico consultabile |
| Esito | L'immagine riuscita viene restituita | Tentativo, durata, costo stimato, errore, blocco di sicurezza e ragione non formano un registro unico |
| Admin | Nessuna rotta e nessuna Gallery globale | Ricerca, filtri, audit delle aperture, revisione e conservazione legale |
| Privacy | Le pagine legali parlano soprattutto di AI nel browser | Generazione server, fornitori, prompt, immagini, parametri, accesso Admin e candidatura alla Gallery non sono descritti in modo sufficiente |

Quindi la risposta «sì, le immagini restano in memoria» era **parziale**. Restano
solo per gli abbonati, solo le ultime cento e con una ricetta incompleta. Per una
persona gratuita l'immagine vive nella pagina come `data:` URL e sparisce alla
chiusura; il browser ricorda il testo della ricetta ma non il file. La storia
gratuita già perduta non può essere ricostruita retroattivamente.

## Registro completo da costruire

Ogni tentativo autenticato deve avere un `generationId` immutabile e registrare:

- persona, piano, sessione, superficie di origine e data/ora;
- prompt originale integrale entro un limite dichiarato, lingua rilevata,
  eventuale prompt ottimizzato/tradotto e prompt finale mandato al modello;
- stile con ID e etichetta, rapporto con ID e etichetta, dimensioni richieste e
  dimensioni reali lette dal file;
- snapshot versionato di **tutte** le opzioni presenti e future, non un elenco
  scritto a mano che perde il prossimo interruttore aggiunto;
- modello e versione, fornitore effettivo, percorso principale o ripiego,
  passaggi, seme quando esiste e identificativo della richiesta esterna;
- stato (`in_coda`, `riuscita`, `fallita`, `bloccata`), motivo di errore o
  sicurezza, durata, costo stimato, hash e chiave del file;
- stato di conservazione, cancellazione, blocco legale e Gallery;
- per l'Admin: chi ha aperto, esportato, moderato o sottoposto a conservazione
  legale il record, con motivo e data.

Lo snapshot delle opzioni è la garanzia contro il prossimo difetto. Oggi deve
comprendere almeno `nessuno/foto/illustrazione/acquerello/3d/minimal/disegno` e
`1:1/16:9/9:16/3:4/4:3`; domani conserva automaticamente anche nuovi controlli.

La demo anonima resta esclusa per coerenza con la voce 105: può creare nella
sessione, ma non salva, condivide o pubblica. Una persona deve registrarsi prima
di ottenere un archivio o candidare un lavoro alla Gallery.

## Durata: il massimo controllo che ha uno scopo difendibile

| Categoria | Durata proposta | Perché |
|---|---:|---|
| Generazioni nella raccolta di account attivi | Per tutta la vita dell'account, finché la persona non le rimuove | È lo storico cloud visibile; base contrattuale, esportazione e rimozione dalla raccolta |
| Archivio separato dopo «Rimuovi dalla mia raccolta» | Durata massima da fissare con valutazione documentata e revisione legale; scadenza automatica, salvo legal hold specifico | Sicurezza, contestazioni e obblighi non rendono lecito un archivio eterno o nascosto; accesso ristretto, motivato e registrato |
| Account gratuito inattivo | 24 mesi di inattività, poi preavviso di 60 giorni | Evita una banca dati eterna senza uso; il rientro annulla la scadenza |
| Account pagante | Finché account e rapporto restano attivi | Lo spazio fa parte del servizio; eventuali quote devono essere visibili, mai cancellazioni silenziose |
| Rimozione volontaria dalla raccolta | Invisibile subito nel servizio cliente; copie operative escluse entro il termine dichiarato | Il record passa, se applicabile, all'archivio separato e non torna consultabile dal cliente o dall'assistenza ordinaria |
| Cancellazione definitiva alla scadenza dell'archivio | Automatizzata; backup entro il termine dichiarato | Eccezione soltanto per legal hold o obbligo specifico, con revisione e sblocco documentati |
| Tentativi falliti non segnalati | 90 giorni | Diagnosi e contestazioni senza conservare per sempre prompt inutili |
| Evidenze di abuso, sicurezza e ricorso | 24 mesi dalla decisione finale | Difesa da recidiva e contestazioni; accesso molto ristretto e motivato |
| Registro degli accessi Admin | 24 mesi | Responsabilità interna e indagini su accessi impropri |
| Dati fiscali e contrattuali obbligatori | Periodo imposto dalla legge applicabile, separato dal contenuto creativo | Non è una scusa per conservare anche immagini e prompt |
| Contenuto pubblico in Gallery | Finché pubblico; ritiro rapido e rimozione operativa entro 30 giorni | Le copie tecniche e cache hanno una coda dichiarata; stop immediato a nuove campagne |
| Conservazione legale | Solo dati, persone e intervallo necessari, fino alla fine dell'obbligo o controversia | Nessun fermo globale o indefinito; revisione periodica e sblocco documentato |

Per contenere il costo senza cancellare la memoria si possono usare miniature
calde e originali in storage freddo, deduplicazione per hash e quota visibile per
piano. Se una quota viene raggiunta, il sistema blocca nuove memorizzazioni o
propone un aumento: non elimina in silenzio le opere più vecchie.

## Gallery dei prompt migliori

### Tre stati, senza ambiguità

1. **Privata** — stato iniziale. Visibile alla persona e agli amministratori
   solo per assistenza richiesta, sicurezza, moderazione automatica o obbligo
   legale. Mai usata nel marketing e mai candidata di nascosto.
2. **Candidata** — la persona preme «Proponi alla Gallery», vede immagine,
   prompt e opzioni che diventeranno pubblici e accetta una licenza separata.
   Nessuna casella preselezionata. Può ritirare la candidatura.
3. **Pubblicata** — un curatore Admin accetta. La pagina mostra «Creato con AI»,
   prompt esatto o versione approvata dalla persona, stile, rapporto, modello e
   data. Attribuzione e permesso di remix sono due scelte distinte.

### Licenza della candidatura consigliata

La persona mantiene i diritti sull'input e riceve da Immaginia, nei limiti in
cui esistano, qualunque diritto che Immaginia possa vantare sull'output. La
persona garantisce di poter concedere i diritti sul materiale inserito.

Con la candidatura concede a Immaginia una licenza non esclusiva, mondiale,
gratuita e tecnicamente sublicenziabile ai soli fornitori necessari per
ospitare, riprodurre, ridimensionare, tradurre il prompt, mostrare e distribuire
il contenuto nella Gallery e promuovere la Gallery/Immaginia. Il testo deve dire
quanto dura, come si ritira e che cosa accade a cache e materiali già avviati.

La licenza **non** deve inglobare di nascosto:

- addestramento o miglioramento di modelli;
- vendita o licenza dell'opera come contenuto stock;
- campagne pubblicitarie esterne con volto, nome o testimonianza della persona;
- autorizzazione automatica al remix da parte di altri utenti.

Questi usi possono essere preziosi, ma ognuno richiede un comando separato,
comprensibile e revocabile. Una licenza smisurata inserita nelle Condizioni
generali dà più contenzioso che potere. La selezione editoriale, invece, può
restare interamente di Immaginia: candidare non garantisce pubblicazione e la
Gallery può rimuovere un'opera per qualità, linea editoriale, rischio o reclamo
senza chiudere il progetto privato o l'account.

## Proprietà dell'immagine: che cosa si può promettere

Il diritto d'autore europeo resta legato all'apporto creativo umano. Le
Condizioni non possono creare un copyright dove l'output puramente automatico
non soddisfa i requisiti di originalità umana. La formula prudente è:

> Nei rapporti tra la persona e Immaginia, la persona conserva i diritti sui
> propri input e riceve, nella misura consentita dalla legge, gli eventuali
> diritti di Immaginia sull'output. Gli output possono non essere esclusivi,
> possono essere simili a quelli di altre persone e possono richiedere verifiche
> su marchi, persone, opere o altri diritti di terzi prima di un uso commerciale.

È una posizione competitiva: non confisca l'opera, non promette un'esclusiva che
il modello non può garantire e lascia a Immaginia le licenze operative e
pubbliche scelte separatamente.

## Moderazione, rimozione e chiusura account

Immaginia può proteggersi meglio con una politica d'uso accettabile precisa che
con «possiamo fare quello che vogliamo». Deve poter intervenire per contenuti
illegali, sfruttamento minorile, minacce credibili, frode, malware, elusione dei
limiti, violazione ripetuta di proprietà intellettuale, impersonificazione,
abuso sessuale non consensuale e rischi seri per persone o infrastruttura.

Scala consigliata:

1. rifiuto della singola generazione;
2. rimozione dalla Gallery o limitazione della condivisione;
3. avvertimento e richiesta di correzione;
4. sospensione temporanea di una funzione o dell'account;
5. chiusura per violazioni gravi o ripetute.

Illegalità grave, rischio imminente, sicurezza o frode consentono intervento
immediato. Negli altri casi: motivo specifico, regola violata, durata,
possibilità di replica/ricorso e accesso o esportazione dei contenuti quando non
crea un rischio. La chiusura senza colpa deve gestire periodo pagato e rimborso.

Questo dà a Immaginia due poteri distinti:

- **potere editoriale molto ampio** sulla Gallery: accetta, ordina, mette in
  evidenza o rimuove per qualità e linea editoriale;
- **potere contrattuale proporzionato** sull'account: chiude per motivi
  pubblicati e difendibili, non per antipatia non dichiarata.

Per i contenuti pubblici servono inoltre segnalazione, decisione motivata e
ricorso coerenti con il Digital Services Act, con una verifica formale delle
eventuali esenzioni applicabili a una micro o piccola impresa.

## Richieste della polizia e di altre autorità

Una clausola nelle Condizioni non trasforma una richiesta informale in un
obbligo legale. Il procedimento interno deve prevedere:

- canale dedicato per autorità e verifica di identità, competenza e base legale;
- richiesta riferita a account, periodo e categorie di dati specifici;
- controllo giuridico, rifiuto o restringimento delle richieste troppo ampie;
- consegna del minimo necessario, in formato protetto, con registro immutabile;
- conservazione temporanea dei soli dati richiesti quando arriva un ordine
  valido di preservazione;
- avviso alla persona prima della consegna, salvo divieto di legge, rischio
  grave o pregiudizio all'indagine; avviso differito quando il divieto termina;
- percorso di emergenza solo per morte o grave danno fisico imminente;
- rapporto periodico aggregato sul numero di richieste, accolte e respinte;
- rispetto delle segnalazioni obbligatorie previste dalla legge, da definire con
  il legale e con procedure specialistiche.

L'Admin non deve avere un pulsante generico «Invia alla polizia». Una
esportazione per autorità nasce da un caso numerato, motivo, approvazione e log.

## Confronto con il mercato

| Servizio | Proprietà e licenza | Privacy/pubblicazione | Che cosa prendere, che cosa evitare |
|---|---|---|---|
| Canva | La persona possiede input/output nei limiti di legge; licenza di servizio, sicurezza e applicazione delle regole; impostazioni per l'uso nell'AI | Controlli privacy per addestramento; moderazione automatica di input/output; collaborazione con autorità | Prendere proprietà utente, impostazioni separate e sicurezza; non usare una formula generica sulle autorità |
| Adobe | La persona possiede il contenuto; la licenza cloud non autorizza marketing; niente addestramento generativo salvo canale Stock/consenso | Revisione umana limitata a supporto, pubblico, segnalato o scelta esplicita | È il riferimento privacy-first più coerente con il posizionamento di Immaginia |
| OpenAI | La persona conserva input e possiede output; uso per servizio/sicurezza/miglioramento con opt-out | Cancellazione normalmente entro 30 giorni, eccezioni motivate; moderazione; procedura autorità molto dettagliata | Prendere cancellazione, legal hold delimitato, avviso e ricorso |
| Microsoft | Non rivendica la proprietà degli input/output; responsabilità diritti alla persona | Può sospendere per regole, frode e illegalità; dati eliminati o dissociati salvo legge | Utile come base sobria, poco differenziante |
| Freepik | Per abbonati assegna i diritti che può avere; gratis ha condizioni più limitate; licenza generale dei contenuti molto ampia | AI dichiarata confidenziale salvo pubblicazione; niente addestramento dei propri modelli dichiarato nelle condizioni AI | Prendere la chiarezza per piano; evitare licenza generale perpetua e promozionale indistinta |
| Leonardo | Pagante possiede; privato con licenza stretta; contenuto pubblico con licenza molto ampia; output free attribuito a Leonardo | Forte separazione pubblico/privato | Prendere la separazione a stati; evitare di confiscare gli output gratuiti |
| Midjourney | Proprietà alla persona nei limiti di legge ma licenza perpetua, irrevocabile e sublicenziabile a Midjourney | Pubblico/remix per impostazione normale; Stealth a pagamento | Potere massimo ma incompatibile con la promessa privacy-first; non copiare default pubblico e irrevocabilità |
| Ideogram | Persona proprietaria e uso commerciale; ampio potere di rimozione e chiusura | Pubblico remixabile, privato come eccezione; chiusura anche senza motivo dichiarato | Prendere il remix opzionale; evitare «qualsiasi motivo o nessun motivo» per consumatori UE |
| Stability AI | Input alla persona e assegnazione dei diritti sull'output nei limiti di legge | Chiusura account inattivi e adempimento a richieste pubbliche | Prendere il preavviso di inattività e l'assegnazione limitata dalla legge |

La scelta consigliata per Immaginia è più vicina ad Adobe sul privato, a
Leonardo nella separazione degli stati e a OpenAI nella procedura per autorità e
cancellazione. Il potere editoriale sulla Gallery può essere molto forte senza
trasformare ogni generazione privata in materiale promozionale dell'azienda.

## Trasparenza AI da preparare nel 2026

Dal 2 agosto 2026 l'articolo 50 dell'AI Act porta obblighi di trasparenza per
determinati contenuti generati o manipolati. Il registro deve quindi conservare
provenienza, modello e trasformazioni; l'export deve studiare un marcatore
leggibile dalla macchina, preferibilmente interoperabile (per esempio C2PA), e
la Gallery deve mostrare in modo evidente «Creato con AI». Deepfake e contenuti
di interesse pubblico richiedono regole e indicazioni specifiche.

## Modifiche legali necessarie prima dell'attivazione

- Privacy Policy: generazione server, categorie di dati e ricette, fornitori e
  regione, distinzione fra raccolta cliente e archivio separato dopo la
  rimozione, finalità/basi giuridiche, durate, Admin, moderazione, autorità,
  trasferimenti, diritti, rimozione dalla raccolta, cancellazione definitiva e
  Gallery.
- Condizioni: proprietà nei limiti di legge, output non esclusivi, licenza
  privata, servizio e cessazione, quota storage, esportazione e ricorso.
- Regole AI/AUP: contenuti vietati, misure graduate, errori e ricorsi.
- Condizioni Gallery separate: candidatura, licenza, ritiro, attribuzione,
  prompt mostrato, remix e marketing.
- Informativa breve davanti a «Genera» e riepilogo davanti a «Proponi alla
  Gallery», in tutte le lingue supportate.
- Procedura interna non pubblica: ruoli Admin, revisione umana, incidenti,
  legal hold, richieste autorità e registro delle decisioni.
- Valutazione d'impatto privacy se la scala, il monitoraggio sistematico o il
  trattamento di immagini/volti lo rendono necessario.

## Fonti primarie consultate

### Concorrenti

- Canva: [Terms of Use](https://www.canva.com/policies/terms-of-use/),
  [AI Product Terms](https://www.canva.com/policies/ai-product-terms/),
  [Privacy Policy](https://www.canva.com/policies/privacy-policy/),
  [AI Safety](https://www.canva.com/policies/ai-safety/) e
  [Intellectual Property Policy](https://www.canva.com/policies/intellectual-property-policy/).
- Adobe: [General Terms](https://www.adobe.com/legal/terms.html),
  [Privacy Policy](https://www.adobe.com/privacy/policy.html),
  [Generative AI User Guidelines](https://www.adobe.com/legal/licenses-terms/adobe-gen-ai-user-guidelines.html)
  e [Transparency Center](https://www.adobe.com/uk/legal/lawenforcementrequests.html).
- OpenAI: [Europe Terms of Use](https://openai.com/policies/terms-of-use/),
  [Privacy Policy](https://openai.com/policies/privacy-policy/) e
  [Law Enforcement Policy, 1 gennaio 2026](https://cdn.openai.com/pdf/openai-law-enforcement-policy-v.2025-12.pdf).
- Microsoft: [Services Agreement](https://www.microsoft.com/en-us/servicesagreement).
- Freepik: [Terms of Use e AI Product Terms](https://www.freepik.com/legal/terms-of-use)
  e [Privacy Policy](https://www.freepik.com/legal/privacy).
- Leonardo AI: [Terms of Service](https://leonardo.ai/terms-of-service) e
  [Privacy Policy](https://leonardo.ai/privacy-policy).
- Midjourney: [Terms of Service](https://docs.midjourney.com/hc/en-us/articles/32083055291277-Terms-of-Service).
- Ideogram: [Terms of Service](https://ideogram.ai/legal/tos).
- Stability AI: [Terms of Service](https://stability.ai/terms-of-service).

### Norme e autorità europee

- GDPR: [principi e basi giuridiche](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
  e [articolo 17](https://eur-lex.europa.eu/eli/reg/2016/679/art_17/oj/eng).
- EDPB: [consenso valido](https://www.edpb.europa.eu/sme-data-protection-guide/faq-frequently-asked-questions/answer/how-can-i-obtain-valid-consent_it)
  e [trattamento lecito/interesse legittimo](https://www.edpb.europa.eu/sme/be-compliant/process-personal-data-lawfully_en).
- [Direttiva 93/13/CEE sulle clausole abusive](https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX%3A31993L0013).
- [Direttiva (UE) 2019/770 su contenuti e servizi digitali](https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX%3A32019L0770).
- [Digital Services Act](https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX%3A32022R2065)
  e [FAQ della Commissione sulla trasparenza](https://digital-strategy.ec.europa.eu/en/faqs/dsa-transparency-database-questions-and-answers).
- Commissione europea: [obblighi di trasparenza dell'articolo 50 AI Act](https://digital-strategy.ec.europa.eu/en/news/commission-publishes-guidelines-transparency-obligations-providers-and-deployers-certain-ai-systems)
  e [codice sui contenuti generati dall'AI](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content).
- Parlamento europeo: [Copyright and generative artificial intelligence](https://www.europarl.europa.eu/doceo/document/A-10-2026-0019_EN.html)
  e [briefing EPRS 2025](https://www.europarl.europa.eu/thinktank/en/document/EPRS_BRI%282025%29782585).
- Corte di giustizia UE: [originalità e libere scelte creative](https://eur-lex.europa.eu/legal-content/IT/ALL/?uri=CELEX%3A62017CJ0683).

## Traduzione nella roadmap

- **117 — Registro completo e console Admin:** ogni immagine autenticata futura
  con prompt e opzioni complete, non solo i file storici parziali.
- **129 — Gallery dei prompt migliori:** privata all'origine, candidatura
  volontaria, curatela di Immaginia, licenza separata e ritiro.
- **130 — Patto legale e conservazione:** proprietà/licenze, matrice delle
  durate, moderazione/ricorso, autorità, DSA, AI Act e revisione legale.
