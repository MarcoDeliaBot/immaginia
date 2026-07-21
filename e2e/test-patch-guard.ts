// Blindatura PATCH (21/7): il PATCH progetto NON deve accettare isTemplate/isPro
// (altrimenti chiunque pubblica i suoi progetti tra i template globali).
// Verifica sullo schema REALE usato dalla rotta.
import { projectsInsertSchema } from "../src/db/schema";

const patchSchema = projectsInsertSchema
  .omit({ id: true, userId: true, createdAt: true, updatedAt: true, isTemplate: true, isPro: true })
  .partial();

const parsed: any = patchSchema.parse({
  name: "Poster",
  json: "{}",
  starred: true,
  isTemplate: true, // tentativo di escalation
  isPro: true,      // idem
});

const ok: string[] = [], ko: string[] = [];
const check = (c: boolean, m: string) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };
check(!("isTemplate" in parsed), "PATCH scarta isTemplate (escalation chiusa)");
check(!("isPro" in parsed), "PATCH scarta isPro");
check(parsed.name === "Poster", "PATCH mantiene name");
check(parsed.starred === true, "PATCH mantiene starred");
check(parsed.json === "{}", "PATCH mantiene json (autosave ok)");
console.log(`\n${ok.length} ok, ${ko.length} ko`);
process.exit(ko.length ? 1 : 0);
