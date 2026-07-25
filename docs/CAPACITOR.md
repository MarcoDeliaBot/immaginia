# App mobile con Capacitor — preparazione e checklist negozi

> Stato al **25/7/2026**: preparazione completa **lato repository**. Il
> progetto nativo non è ancora creato perché servono account che solo Marco può
> aprire (Apple Developer 99 €/anno, Google Play 25 € una tantum). Tutto ciò che
> si poteva fare senza quegli account è fatto ed è qui.

---

## 1. Che cosa c'è già nel repository

| Cosa | Dove | A che serve |
|---|---|---|
| Regole dei collegamenti profondi | `src/lib/deep-links.ts` | Decide quali link aprono l'app e quali no. Modulo puro, 18 test |
| Configurazione Capacitor | `mobile/capacitor.config.json` | Identificativo, avvio, barra di stato, tastiera |
| Icone e schermate di avvio | `node scripts/gen-app-icons.mjs` | Genera i sorgenti in `mobile/resources/` dal marchio vero |
| Link universali | `npx tsx scripts/gen-app-links.ts` | Genera `apple-app-site-association` e `assetlinks.json` dalla stessa lista di percorsi che usa l'app |
| Modelli dei due file | `mobile/well-known/` | Diventano pubblicabili quando ci sono Team ID e impronta di firma |

**Perché i file dei link universali non sono già in `public/.well-known/`:** iOS
scarica l'`apple-app-site-association`, lo mette in cache e non lo ricontrolla
per giorni. Pubblicarne uno con un Team ID finto significa avere i collegamenti
rotti anche dopo averlo corretto. Restano modelli finché non ci sono le identità
vere — allora una riga di comando li mette al posto giusto:

```bash
APPLE_TEAM_ID=XXXXXXXXXX ANDROID_SHA256=AA:BB:... npx tsx scripts/gen-app-links.ts
```

---

## 2. La scelta di fondo: app che carica il sito

`mobile/capacitor.config.json` punta a `https://www.immaginia.com`
(`server.url`). L'app **non** impacchetta una copia del sito: mostra quello
vero. Conseguenze da conoscere prima di partire:

**A favore.** Ogni deploy su Vercel aggiorna anche l'app, senza passare dalla
revisione dei negozi. Nessuna seconda versione del codice da mantenere. Il
progetto è Next.js con rendering sul server: una copia statica non
funzionerebbe comunque.

**Contro, e va affrontato.** Apple respinge le app che sono solo un sito dentro
una cornice (linea guida **4.2 — Minimum Functionality**). Serve valore nativo
vero. Quello che Immaginia può offrire, e che il sito da solo non fa:

1. **fotocamera** per fotografare e ritagliare al volo (plugin `Camera`);
2. **condivisione di sistema** verso WhatsApp/Instagram (plugin `Share`);
3. **salvataggio nel rullino** delle grafiche esportate (`Filesystem`);
4. **notifiche** quando un progetto passa in revisione o viene approvato;
5. **collegamenti profondi**, che è la parte già pronta qui.

Senza almeno i primi tre, la prima revisione Apple va rifiutata. Non è un
rischio teorico: è la causa più comune di rigetto per le app costruite così.

> Su iOS, `limitsNavigationsToAppBoundDomains: true` insieme a `server.url`
> richiede la chiave `WKAppBoundDomains` in `Info.plist` con i due domini
> (`www.immaginia.com`, `immaginia.com`). Se manca, il webview blocca i cookie
> e **l'accesso non funziona**.

---

## 3. Da zero all'app installata (quando ci saranno gli account)

```bash
npm i @capacitor/core @capacitor/cli @capacitor/app @capacitor/camera @capacitor/share @capacitor/filesystem
npx cap init Immaginia com.immaginia.app --web-dir=www
cp mobile/capacitor.config.json capacitor.config.json
mkdir -p www && echo "app" > www/index.html   # cornice: il contenuto viene dal sito
npx cap add ios
npx cap add android

node scripts/gen-app-icons.mjs
npx @capacitor/assets generate \
  --iconBackgroundColor '#7C3AED' \
  --splashBackgroundColor '#FFFFFF' \
  --splashBackgroundColorDark '#1A1533' \
  --assetPath mobile/resources

npx cap sync
npx cap open ios       # richiede macOS + Xcode
npx cap open android   # Android Studio, anche su Windows
```

**Nota per Marco:** iOS si compila **solo su macOS**. Senza un Mac restano due
strade: un servizio di build in cloud (Codemagic e Ionic Appflow hanno un piano
gratuito limitato) oppure pubblicare prima Android e rimandare iOS.

### Collegare i link profondi nell'app

```ts
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { resolveDeepLink } from "@/lib/deep-links";

App.addListener("appUrlOpen", ({ url }) => {
  const target = resolveDeepLink(url);
  if (target.kind === "internal") window.location.assign(target.path);
  else if (target.kind === "external") void Browser.open({ url: target.url });
  // "ignore": non si apre nulla, ed è voluto
});
```

Il perché di quel `external`: un link che arriva da fuori è dato non fidato. Se
l'app aprisse qualunque indirizzo nel proprio webview, una pagina straniera
potrebbe comparire dentro la cornice di Immaginia, con la sessione dell'utente
intorno. Fuori dal nostro dominio si esce nel browser di sistema, dove la barra
degli indirizzi si vede.

---

## 4. Checklist Apple App Store

- [ ] Account Apple Developer attivo (99 €/anno) e **Team ID** annotato
- [ ] Identificativo `com.immaginia.app` registrato con **Associated Domains**
- [ ] `applinks:www.immaginia.com` e `applinks:immaginia.com` fra i domini associati
- [ ] `apple-app-site-association` pubblicato su `https://www.immaginia.com/.well-known/` — **senza estensione**, servito come `application/json`, **senza redirect**
- [ ] `WKAppBoundDomains` in `Info.plist` (altrimenti niente accesso)
- [ ] Icona 1024×1024 **senza trasparenza e senza angoli arrotondati**
- [ ] Schermate: 6,7" (1290×2796) e 6,5" (1242×2688) obbligatorie; iPad 12,9" se si dichiara il supporto
- [ ] Descrizione delle **funzioni native** nelle note per la revisione (contro il rifiuto 4.2)
- [ ] Etichette privacy compilate: dati raccolti = email, contenuti creati, identificativi; **nessun tracciamento pubblicitario**
- [ ] Motivazioni d'uso in `Info.plist`: `NSCameraUsageDescription`, `NSPhotoLibraryAddUsageDescription`, `NSMicrophoneUsageDescription` (video)
- [ ] URL di supporto (`/support`) e di privacy (`/privacy`) raggiungibili
- [ ] Account di prova per i revisori (email + password) — **da creare a mano**
- [ ] Fascia d'età: contenuti generati dagli utenti → serve moderazione dichiarata (c'è: coda antifrode + segnalazioni)

## 5. Checklist Google Play

- [ ] Account sviluppatore (25 € una tantum) e **verifica identità** completata (obbligatoria dal 2024, richiede documento)
- [ ] Pacchetto `com.immaginia.app`, formato **AAB** (l'APK non è più accettato)
- [ ] Firma dell'app con Play App Signing; **impronta SHA-256 annotata**
- [ ] `assetlinks.json` pubblicato su `https://www.immaginia.com/.well-known/assetlinks.json`
- [ ] Icona 512×512 e immagine in evidenza 1024×500 (le genera `gen-app-icons.mjs`)
- [ ] Almeno 2 schermate per telefono (min. 320 px di lato corto)
- [ ] Modulo **Sicurezza dei dati** compilato coerentemente con `/privacy`
- [ ] Informativa privacy raggiungibile: `https://www.immaginia.com/privacy`
- [ ] Dichiarazione contenuti generati dagli utenti + strumenti di segnalazione
- [ ] Test chiuso con **12 tester per 14 giorni** prima della pubblicazione (regola per i nuovi account personali) — è il vincolo che allunga di più i tempi
- [ ] `targetSdk` aggiornato al livello richiesto dell'anno in corso

## 6. Cosa serve da Marco (nessuno può farlo al posto suo)

1. Aprire i due account e comunicare **Team ID** e **impronta SHA-256**;
2. decidere se iOS parte subito (serve un Mac o un servizio di build in cloud);
3. creare l'account di prova per i revisori Apple;
4. avviare il test chiuso su Play con 12 persone reali (14 giorni);
5. approvare i testi delle schede (nome, sottotitolo, descrizione).

Fino ad allora la preparazione resta questa, e non è poco: le regole dei link
sono scritte e verificate, le icone si generano con un comando, e la checklist
qui sopra è già ordinata nella sequenza in cui va eseguita.
