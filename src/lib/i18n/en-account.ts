// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELL'ACCOUNT, FUORI DAL PACCHETTO INIZIALE (7/8, voce 32).
//
// `en.ts` e' l'unico dizionario dentro il pacchetto iniziale — e' il fallback
// SINCRONO di `t()` — quindi ogni chiave che vive li' la pagano tutte le
// pagine, editor compreso. Queste le mostra solo `/account`: i metodi di
// accesso, le chiavi per i programmi esterni, la verifica dell'email, la
// cancellazione. Chi sta disegnando quella pagina non la apre.
//
// ── ⚠️ NESSUNO LE IMPORTA DA `en.ts`, NEMMENO COME TIPO ──
// Un `import type` basta a far tenere insieme i due file a webpack, e il
// risparmio sparisce. Il tipo si compone in `chiavi.ts`, che a runtime non c'e'.
//
// ── CHI LE REGISTRA ──
// `account/page.tsx`, al momento dell'import. I tre riquadri figli
// (`metodi-accesso`, `mcp-access-panel`, `email-verify-prompt`) sono importati
// solo da lui, quindi la registrazione li copre: e' la stessa transitivita' che
// il controllo in `check-quality-budgets.mjs` calcola sul grafo degli import.
// ──────────────────────────────────────────────────────────────────────────────
export const enAccount = {
  "account.profile": "Profile",
  "account.subscription": "Subscription",
  "account.language": "Language",
  "account.mcpTitle": "AI and MCP access",
  "account.mcpDesc": "Create a 90-day key for the local Immaginia MCP server. It only works on your own things: it reads and creates your projects, uploads your images and queues validated editor commands. It cannot read other people's data. If you are an administrator, it also carries the console tools. You can revoke it at any time.",
  "account.mcpName": "Key name",
  "account.mcpCreate": "Create key",
  "account.mcpCopyOnce": "Copy this key now: it will not be shown again.",
  "account.mcpCopy": "Copy",
  "account.mcpEmpty": "No active MCP keys.",
  "account.mcpExpires": "Expires {date}",
  "account.mcpRevoke": "Revoke",
  "account.mcpCopied": "Key copied",
  "account.mcpLimit": "You can keep up to 5 active keys. Revoke one first.",
  "account.mcpConfirmRevoke": "Revoke this MCP key? Connected agents will stop working immediately.",
  "account.planFree": "Free plan",
  "account.planPro": "Pro plan",
  "account.manageBilling": "Manage subscription",
  "account.recesso": "Withdrawal and refunds",
  "account.freeDesc": "You're on the free plan. Upgrade to Pro to unlock everything.",
  "account.proDesc": "You're a Pro member. Thank you!",
  "account.firstName": "First name",
  "account.lastName": "Last name",
  "account.usageTitle": "What do you use Immaginia for?",
  "account.usage.small": "Small business",
  "account.usage.student": "Student",
  "account.usage.teacher": "Teacher",
  "account.usage.big": "Large company",
  "account.usage.nonprofit": "Non-profit or charity",
  "account.usage.personal": "Personal use",
  "account.usage.none": "Prefer not to say",
  "account.save": "Save changes",
  "account.saved": "Profile saved!",
  "account.changePhoto": "Change photo",
  "account.birthdate": "Date of birth",
  "account.birthMin": "You'll need to be at least 14 to use the social features.",
  "account.genderTitle": "Gender",
  "account.gender.none": "Prefer not to say",
  "account.gender.female": "Woman",
  "account.gender.male": "Man",
  "account.gender.nonbinary": "Non-binary",
  "account.gender.other": "Other",
  "account.privateNote": "These details stay private — only you can see them.",
  "account.publicTitle": "Public profile",
  "account.publicNote": "Shown on your public profile when you publish it. Everything is optional.",
  "account.handle": "Username",
  "account.handleHint": "Your profile will be at {url}",
  "account.handleOk": "Available!",
  "account.handleTaken": "Already taken",
  "account.handleReserved": "Not available",
  "account.handleFormat": "3–30 lowercase letters, numbers or _",
  "account.bio": "Bio",
  "account.bioPlaceholder": "A short line about you and what you create…",
  "account.publicEmail": "Public contact email",
  "account.publicEmailPlaceholder": "name@example.com",
  "account.publicEmailWarn": "Visible to everyone — keep your private login email separate.",
  "account.country": "Country",
  "account.website": "Website",
  "account.links": "Social links (up to 3)",
  "account.birthInvalid": "Invalid date of birth.",
  "account.email.verified": "Email verified",
  "account.email.unverified": "Your email isn’t verified yet.",
  "account.email.verifyCta": "Send verification link",
  "account.email.sent": "Verification link sent — check your inbox.",
  "account.email.notConfigured": "Email sending isn’t set up yet. Try again later.",
  "account.avatarUploadFailed": "The photo could not be uploaded. Try again in a moment.",
  "account.linked.title": "Linked sign-in methods",
  "account.linked.desc": "Connect Google or GitHub so you can also sign in with one click. Your email and password keep working.",
  "account.linked.connect": "Connect {p}",
  "account.linked.done": "{p} connected",
  "account.linked.ok": "{p} is now connected to your account.",
  "account.linked.disconnect": "Disconnect {p}",
  "account.linked.confirmQ": "Disconnect {p} from your account?",
  "account.linked.confirmHint": "You’ll still be able to sign in with the other methods, and you can reconnect {p} whenever you like.",
  "account.linked.confirmYes": "Yes, disconnect {p}",
  "account.linked.working": "Disconnecting {p}…",
  "account.linked.removed": "{p} is no longer connected to your account.",
  "account.linked.already": "{p} was already disconnected.",
  "account.linked.lastOne": "This is your only way to sign in, so it can’t be removed. Add a password or connect another provider first.",
  "account.linked.lastRefused": "It can’t be removed: it’s your only way to sign in.",
  "account.linked.failed": "{p} couldn’t be disconnected. Try again in a moment.",
  "account.contatti.titolo": "Who can contact you",
  "account.contatti.desc": "Requests arrive here, without anyone seeing your email address. A conversation starts only when you accept.",
  "account.contatti.tutti": "Anyone with an account",
  "account.contatti.seguo": "Only people I follow",
  "account.contatti.nessuno": "No one — contacts off",
  "account.contatti.salvato": "Choice saved",
  "account.contatti.errore": "It didn't work. Try again.",
} as const;
