# STUDIO — Campi profilo per Immaginia Social

> Richiesta di Marco (19/7): "Dato che dobbiamo trasformarlo in social credo
> che nell'account manca il gender e l'età, il telefono e l'email pubblica.
> Fai uno studio di cosa manca."
> Metodo: inventario di ciò che abbiamo → confronto coi social di
> riferimento (FB, Instagram, Pinterest, Behance/Dribbble) → gap campo per
> campo con verdetto, priorità e note privacy.

---

## A. Cosa abbiamo OGGI (dopo il giro del 19/7)

| Campo | Dove | Note |
|---|---|---|
| id, email (login), password | schema `user` | email SEMPRE privata |
| name | schema `user` | ora modificabile (nome+cognome in /account) |
| image (avatar) | schema `user` | ✅ upload con resize 256 fatto 19/7 |
| emailVerified | schema `user` | ⚠️ ESISTE MA NON USATO (vedi C.11) |
| createdAt, role, usage | colonne raw (migrate v2/v3/v5) | usage = "per cosa usi Immaginia" |

## B. Cosa fanno i social di riferimento

- **Facebook** (social di *persone*): raccoglie tanto — gender, compleanno,
  telefono, città, lavoro, relazioni. Modello NON adatto a noi: è il più
  invasivo e il suo centro sono le persone, non le opere.
- **Instagram**: username, bio, link; gender e compleanno FACOLTATIVI e
  PRIVATI (servono al servizio, non al pubblico); email/telefono pubblici
  SOLO per account business, in opt-in.
- **Pinterest**: username, bio, sito, paese; gender facoltativo e privato
  (personalizzazione).
- **Behance/Dribbble** (social di *design*, i più simili a noi): nome,
  username, avatar, COVER, bio, località, professione, sito+link social,
  email di contatto "hire me". NIENTE gender/telefono pubblici.

**Lezione:** i social di design mostrano poco anagrafico e molto
professionale. Dove gender/compleanno esistono, sono privati e facoltativi.

## C. GAP — campo per campo (verdetto)

### TRANCHE 1 — fondamentali, da fare PRIMA della Fase S1
1. **Username/handle (@marco)** — MANCA ed è il campo più importante di
   tutti: è l'URL del profilo pubblico (`/u/marco`). Unico, minuscolo,
   3-30 caratteri, validato, cambiabile con moderazione.
2. **Bio** (max ~200 caratteri) — MANCA. La riga di presentazione del profilo.
3. **Data di nascita** — MANCA. SÌ ma come COMPLIANCE, non come vetrina:
   serve per l'ETÀ MINIMA (in Italia il consenso digitale è a 14 anni;
   sotto, niente funzioni social). L'età NON si mostra pubblica di
   default (opzione "mostra età" se mai, spenta).
4. **Gender** — MANCA. FACOLTATIVO e PRIVATO di default: opzioni
   Donna / Uomo / Non binario / Preferisco non dirlo (default) /
   Personalizzato. Serve a statistiche (pannello admin) ed eventuale
   personalizzazione, NON al profilo pubblico (nessun social di design
   lo mostra).
5. **Email pubblica di contatto** — MANCA. Campo SEPARATO dall'email di
   login (che resta sempre privata), in OPT-IN esplicito con avviso
   ("sarà visibile a tutti"). Il caso d'uso è il creator che vuole essere
   contattato per lavori.
6. **Paese/località** — facoltativo, pubblico se l'utente vuole.
7. **Sito web + link social** (fino a 3: es. Instagram/TikTok/Behance) —
   tipico profilo creator.

### TRANCHE 2 — utili, dentro S1-S3
8. **Cover/banner del profilo** — l'immagine grande in testa al profilo
   pubblico (alla Behance). Con l'editor che abbiamo, un utente può
   DISEGNARSELA in Immaginia: bel tocco di prodotto.
9. **Professione/titolo** ("Graphic designer", "Social media manager").
10. **Interruttori privacy**: profilo pubblico sì/no (default NO finché
    non pubblichi qualcosa), mostra email pubblica sì/no, chi può
    commentare (tutti / chi segui / nessuno — per S3).
11. **VERIFICA EMAIL** — il campo `emailVerified` esiste già nello schema
    ma NON è mai stato attivato. Prima di aprire il social VA ACCESO
    (email con link di conferma): è la barriera anti-bot/anti-spam
    numero uno. Dipende da SMTP (🔑 mani di Marco).

### TELEFONO — verdetto: NON ORA (rimandato, con motivo)
Nessuna fase S1-S4 lo richiede. È il dato più delicato del lotto
(GDPR-minimizzazione, rischio SIM-swap, costi SMS) e i social lo usano
quasi solo per 2FA/verifica — quando vorremo la 2FA, la strada gratuita
e più sicura è TOTP con app di autenticazione, non gli SMS. Si rivaluta
SOLO se un giorno arriveranno account business/marketplace con esigenze
di verifica forte. → In roadmap come "futuro condizionale".

### NON raccogliere (minimizzazione)
Indirizzo fisico, documenti d'identità, dati fiscali: fuori scopo. Se un
domani ci sarà un marketplace con pagamenti, il KYC lo farà Stripe.

## D. Note privacy (promemoria, non consulenza legale)
- **Minori**: consenso digitale Italia = 14 anni → alla registrazione (o al
  primo uso social) chiedere la data di nascita e bloccare le funzioni
  social sotto i 14. Valutare con un legale se alzare a 16 per prudenza UE.
- **Gender**: facoltativo + privato di default = rischio minimo.
- **Telefono**: non raccolto = miglior protezione (art. 5 GDPR).
- **Email pubblica**: esposizione volontaria; avvisare del rischio spam.
- **Privacy policy**: da aggiornare PRIMA del lancio social (finalità,
  consenso, cancellazione). Default sempre al minimo indispensabile.

## E. Piano colonne DB (futura migrate v6, pattern soliti: raw + fallback)
`handle` (unique, indicizzato) · `bio` · `birthdate` (date) · `gender` ·
`publicEmail` · `country` · `website` · `links` (jsonb) · `coverUrl` ·
`jobTitle` · `profilePublic` (bool, default false) · `showPublicEmail`
(bool, default false)

## F. Ordine consigliato
1. **Tranche 1** in /account (+ migrate v6) — il "mattone identità" completo.
2. Attivazione **verifica email** (appena c'è SMTP).
3. Poi **Fase S1** del social (profili pubblici + /esplora) sopra queste
   fondamenta.
