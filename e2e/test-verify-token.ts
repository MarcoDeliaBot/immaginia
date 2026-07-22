import { createVerifyToken, verifyVerifyToken } from "../src/lib/verify-token";
import { createResetToken } from "../src/lib/reset-token";

// VERIFICA EMAIL ([A14]): token firmati HMAC (email + scadenza 48h). Qui la
// logica pura: round-trip, scadenza, manomissione, case-insensitive e il fatto
// che un token di RESET (dominio diverso) non valga come token di verifica.

const failures: string[] = [];
let total = 0;
const check = (c: boolean, m: string) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const email = "Marco.Delia@Gmail.com";

// round-trip: l'email torna in minuscolo
const tok = createVerifyToken(email);
check(verifyVerifyToken(tok) === "marco.delia@gmail.com", "token valido → email (minuscola)");

// manomissione della firma → null
check(verifyVerifyToken(tok + "x") === null, "firma manomessa → null");

// payload cambiato (stessa firma) → null
{
  const [p64, sig] = tok.split(".");
  const payload = Buffer.from(p64, "base64url").toString();
  const tampered =
    Buffer.from(payload.replace("marco", "altro")).toString("base64url") + "." + sig;
  check(verifyVerifyToken(tampered) === null, "payload cambiato con vecchia firma → null");
}

// scaduto → null
check(verifyVerifyToken(createVerifyToken(email, -1)) === null, "token scaduto → null");

// spazzatura → null (nessuna eccezione)
check(verifyVerifyToken("non-un-token") === null, "stringa a caso → null");
check(verifyVerifyToken("") === null, "stringa vuota → null");

// un token di RESET non deve valere come token di VERIFICA (domini separati)
const resetTok = createResetToken("marco.delia@gmail.com", "$2a$12$abcdefghijklmnopqrstuv");
check(verifyVerifyToken(resetTok) === null, "un token di reset NON è un token di verifica");

console.log(`\n${failures.length ? "✗" : "✓"} verify-token: ${total - failures.length}/${total}`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
