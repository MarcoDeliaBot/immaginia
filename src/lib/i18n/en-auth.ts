// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELL'ACCESSO, FUORI DAL PACCHETTO INIZIALE (7/8, voce 32).
//
// ── PERCHE' ESISTONO QUI ──
// `en.ts` e' l'unico dizionario che sta nel pacchetto iniziale: e' il fallback
// SINCRONO di `t()`, quindi non si puo' caricare pigramente come gli altri 31.
// Ogni chiave che vive li' dentro la pagano TUTTE le pagine, editor compreso.
//
// Queste le mostrano solo le schermate di accesso, registrazione, password
// dimenticata, verifica dell'email e consenso OAuth: chi sta disegnando non le
// vedra' mai.
//
// ── ⚠️ COSA HA BLOCCATO QUESTA ESTRAZIONE FINO AL 7/8 ──
// `src/app/error.tsx` — il confine d'errore di TUTTE le rotte, editor compreso —
// scriveva `t("auth.error.generic")` come sottotitolo: la stringa della
// schermata di accesso, prestata a una pagina che con l'accesso non c'entra.
// Finche' stava li', il prefisso `auth.` viaggiava nel pacchetto di ogni
// pagina e far uscire il gruppo non serviva a niente. Ora quella pagina ha la
// sua (`toast.errorRetry`), che e' anche la cosa giusta a prescindere dai byte.
//
// ── ⚠️ `auth.error.generic` E' RIMASTA IN `en.ts`, ED E' VOLUTO ──
// E' il caso di riserva di `chiaveErroreAuth`: il testo che si mostra quando il
// codice d'errore non e' fra quelli previsti. Un caso di riserva che dipende da
// una registrazione avvenuta e' un caso di riserva che puo' mancare, e
// mancherebbe proprio nel momento in cui serve.
//
// ── ⚠️ NESSUNO LE IMPORTA DA `en.ts`, NEMMENO COME TIPO ──
// Finche' il file che sta nel pacchetto iniziale TOCCA questo modulo — anche
// solo con `import type` — webpack li tiene insieme e il risparmio sparisce. Il
// tipo si compone in `chiavi.ts`, che a runtime non esiste.
//
// ── CHI LE REGISTRA ──
// Le schermate che le mostrano, al momento dell'import: nessun `import()`
// dinamico, quindi nessun istante con le chiavi grezze sullo schermo.
// ──────────────────────────────────────────────────────────────────────────────
export const enAuth = {
  "auth.signin.title": "Sign in to continue",
  "auth.signin.desc": "Use your email or another provider",
  "auth.signup.title": "Create your account",
  "auth.signup.desc": "Free forever. No credit card needed.",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.name": "Full name",
  "auth.continue": "Continue",
  "auth.signin": "Sign in",
  "auth.signup": "Sign up",
  "auth.noAccount": "No account yet?",
  "auth.haveAccount": "Already have an account?",
  "auth.forgot": "Forgot your password?",
  "auth.error.invalid": "Invalid email or password",
  "auth.error.exists": "An account with this email already exists",
  "auth.continueWith": "Continue with {provider}",
  "auth.forgot.desc": "It happens to everyone. Enter your email and we'll send you a secure link to choose a new one.",
  "auth.forgot.sent": "If the email is registered, the reset link is on its way. Check your inbox (spam folder too): it's valid for 30 minutes.",
  "auth.forgot.notConfigured": "Email sending will be up and running very soon. In the meantime, write to us at info@immaginia.com and we'll help you out.",
  "auth.forgot.submit": "Send me the reset link",
  "auth.forgot.remembered": "Remembered it after all?",
  "auth.backToSignin": "Back to sign in",
  "auth.reset.mismatch": "The two passwords don't match.",
  "auth.reset.tooShort": "The password is too short (minimum 8 characters).",
  "auth.reset.invalidLink": "Invalid or expired link. Request a new reset link.",
  "auth.reset.invalidTitle": "Invalid link",
  "auth.reset.invalidDesc": "This reset link is incomplete or expired.",
  "auth.reset.requestNew": "Request a new link",
  "auth.reset.title": "Choose a new password",
  "auth.reset.desc": "One moment and you're back in.",
  "auth.reset.done": "Password updated! Taking you to sign in…",
  "auth.reset.newPassword": "New password",
  "auth.reset.confirmPassword": "Repeat the new password",
  "auth.reset.submit": "Save the new password",
  "auth.welcome": "Welcome to Immaginia! ✨",
  "auth.consent": "By signing up you accept our",
  "auth.verify.title": "Email verification",
  "auth.verify.checking": "Verifying your email…",
  "auth.verify.okDesc": "All done.",
  "auth.verify.okMsg": "Your email is verified. Thank you!",
  "auth.verify.errDesc": "The link is invalid or has expired.",
  "auth.verify.errMsg": "We couldn’t verify this link. Request a new one from your account.",
  "auth.verify.goDashboard": "Go to dashboard",
  "auth.verify.goAccount": "Go to account",
  "auth.error.oauthNotLinked": "This email already belongs to an Immaginia account. Sign in with your email and password, then connect Google or GitHub from your settings.",
  "auth.error.oauth": "That sign-in did not go through. Try again, or use your email and password.",
  "auth.valore.titolo": "Your creative studio. Smart, collaborative, truly yours.",
  "auth.valore.sottotitolo": "Create, collaborate and automate with an AI that truly understands your project.",
  "auth.valore.uno": "The full editor, with no project limits",
  "auth.valore.due": "500 MB of storage for your projects",
  "auth.valore.tre": "Every template and every font, with no watermark on export",
  "oauth.title": "Allow access?",
  "oauth.asking": "{client} is asking to connect to your Immaginia account.",
  "oauth.account": "Signed in as",
  "oauth.willBeAble": "What it will be able to do",
  "oauth.scopeRead": "Read your projects: names, sizes and content.",
  "oauth.scopeWrite": "Create new projects and templates in your account.",
  "oauth.wontBeAble": "What it will never be able to do",
  "oauth.neverList": "Read your support tickets, see other people's accounts, propose moderation, change your settings, or delete anything.",
  "oauth.revokeNote": "You can revoke this access at any time from Account.",
  "oauth.allow": "Allow",
  "oauth.deny": "No, cancel",
  "oauth.working": "One moment…",
  "oauth.failed": "It did not work. Go back to the app that sent you here and try again.",
  "oauth.stopTitle": "This request cannot be completed",
  "oauth.stopClient": "The app that sent you here is not registered with Immaginia. Nothing was shared.",
  "oauth.stopRedirect": "The return address does not match the one the app registered. This is the check that stops a stolen authorisation, so we stop here. Nothing was shared.",
  "footer.terms": "Terms",
  "footer.privacy": "Privacy",
} as const;

