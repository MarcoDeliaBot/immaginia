import assert from "node:assert/strict";
import { describe, it } from "node:test";

process.env.AUTH_SECRET ??= "segreto-di-prova-per-gli-inviti";

import {
  INVITE_TTL_HOURS,
  canAcceptInvite,
  createInviteToken,
  inviteUrl,
  readInviteToken,
} from "../src/lib/team-invite";

const invito = {
  projectId: "p-123",
  email: "bea@example.com",
  role: "editor" as const,
};

describe("token di invito", () => {
  it("va e torna: quello che si scrive è quello che si legge", () => {
    const read = readInviteToken(createInviteToken(invito));
    assert.ok(read.ok);
    assert.deepEqual(read.invite, invito);
  });

  it("l'email si normalizza in minuscolo: gli inviti non sono maiuscoli", () => {
    const read = readInviteToken(
      createInviteToken({ ...invito, email: "  BEA@Example.COM " }),
    );
    assert.ok(read.ok && read.invite.email === "bea@example.com");
  });

  it("scade, e lo dice", () => {
    const read = readInviteToken(createInviteToken(invito, -1));
    assert.ok(!read.ok);
    assert.equal(read.motivo, "scaduto");
  });

  it("la scadenza predefinita è una settimana: sopravvive a un fine settimana", () => {
    assert.equal(INVITE_TTL_HOURS, 168);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Questi test valgono più degli altri: un invito è una chiave. Devono restare
// severi anche il giorno in cui daranno fastidio.
// ─────────────────────────────────────────────────────────────────────────────
describe("un token non si falsifica", () => {
  it("cambiare il ruolo invalida la firma", () => {
    const buono = createInviteToken(invito);
    const [p64] = buono.split(".");
    const payload = Buffer.from(p64, "base64url").toString();
    const truccato = payload.replace("|editor|", "|approver|");
    const falso = `${Buffer.from(truccato).toString("base64url")}.${buono.split(".")[1]}`;

    const read = readInviteToken(falso);
    assert.ok(!read.ok);
    assert.equal(read.motivo, "manomesso");
  });

  it("cambiare il progetto invalida la firma", () => {
    const buono = createInviteToken(invito);
    const [p64, sig] = buono.split(".");
    const payload = Buffer.from(p64, "base64url").toString().replace("p-123", "p-999");
    const read = readInviteToken(
      `${Buffer.from(payload).toString("base64url")}.${sig}`,
    );
    assert.ok(!read.ok && read.motivo === "manomesso");
  });

  it("allungare la scadenza invalida la firma", () => {
    const scaduto = createInviteToken(invito, -1);
    const [p64, sig] = scaduto.split(".");
    const payload = Buffer.from(p64, "base64url").toString();
    const allungato = payload.replace(/\|\d+$/, `|${Date.now() + 999_999_999}`);
    const read = readInviteToken(
      `${Buffer.from(allungato).toString("base64url")}.${sig}`,
    );
    // «manomesso» e non «scaduto»: la firma si controlla prima della scadenza,
    // altrimenti si confermerebbe a un estraneo di aver indovinato il formato.
    assert.ok(!read.ok && read.motivo === "manomesso");
  });

  it("un token inventato non riceve «scaduto», che sarebbe un indizio", () => {
    const read = readInviteToken("qualcosa.dicasuale");
    assert.ok(!read.ok);
    assert.notEqual(read.motivo, "scaduto");
  });

  it("il ruolo «owner» non passa nemmeno con firma valida", () => {
    // La proprietà di un progetto non si regala con un link. Vale nel pannello
    // ruoli e vale a maggior ragione qui, dove il link può essere inoltrato.
    const read = readInviteToken(
      createInviteToken({ ...invito, role: "owner" as never }),
    );
    assert.ok(!read.ok && read.motivo === "manomesso");
  });

  it("spazzatura e vuoto non fanno cadere niente", () => {
    for (const brutto of ["", ".", "a.b.c", "!!!", "eyJ.x"]) {
      const read = readInviteToken(brutto);
      assert.ok(!read.ok, brutto);
    }
  });
});

describe("chi può accettare", () => {
  it("solo l'indirizzo a cui l'invito è stato scritto", () => {
    assert.ok(canAcceptInvite(invito, "bea@example.com"));
    assert.ok(canAcceptInvite(invito, "  BEA@EXAMPLE.com  "));
  });

  it("un altro account, anche legittimo, non basta", () => {
    // Il caso vero: il link finisce in una chat di gruppo. Senza questo
    // controllo chiunque lo apra entra nel progetto col ruolo scritto dentro.
    assert.ok(!canAcceptInvite(invito, "altro@example.com"));
  });

  it("senza sessione non si accetta", () => {
    assert.ok(!canAcceptInvite(invito, null));
    assert.ok(!canAcceptInvite(invito, undefined));
    assert.ok(!canAcceptInvite(invito, ""));
  });
});

describe("indirizzo del link", () => {
  it("include il token, e lo codifica", () => {
    const token = createInviteToken(invito);
    const url = inviteUrl(token, "https://www.immaginia.com");
    assert.ok(url.startsWith("https://www.immaginia.com/invito/"));
    assert.ok(url.includes(encodeURIComponent(token)));
  });

  it("senza dominio resta relativo, invece di inventarne uno", () => {
    assert.ok(inviteUrl("abc").startsWith("/invito/"));
  });

  it("una barra finale nel dominio non produce un doppio slash", () => {
    assert.ok(
      inviteUrl("abc", "https://www.immaginia.com/").startsWith(
        "https://www.immaginia.com/invito/",
      ),
    );
  });
});
