import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { greetingKey, resumeStateKey } from "../src/app/(dashboard)/cockpit/resume-card";
import { firstName } from "../src/app/(dashboard)/cockpit/cockpit-header";
import { PRESETS } from "../src/app/(dashboard)/cockpit/create-card";
import type { ProjectItem } from "../src/app/(dashboard)/projects-view";

const project = (over: Partial<ProjectItem> = {}): ProjectItem => ({
  id: "p1",
  name: "Post «Nuovo arrivo»",
  width: 1080,
  height: 1350,
  updatedAt: "2026-07-27T10:24:00.000Z",
  ...over,
});

describe("il saluto segue l'ora di chi guarda", () => {
  it("mattina, pomeriggio e sera hanno confini espliciti", () => {
    assert.equal(greetingKey(0), "cockpit.greet.morning");
    assert.equal(greetingKey(11), "cockpit.greet.morning");
    assert.equal(greetingKey(12), "cockpit.greet.afternoon");
    assert.equal(greetingKey(17), "cockpit.greet.afternoon");
    assert.equal(greetingKey(18), "cockpit.greet.evening");
    assert.equal(greetingKey(23), "cockpit.greet.evening");
  });

  it("non esiste un'ora senza saluto", () => {
    for (let hour = 0; hour < 24; hour += 1) {
      assert.ok(greetingKey(hour).startsWith("cockpit.greet."), String(hour));
    }
  });
});

describe("il nome con cui si saluta", () => {
  it("è il nome di battesimo, non il nome completo", () => {
    assert.equal(firstName("Marco D'Elia"), "Marco");
    assert.equal(firstName("  Anna   Maria Rossi "), "Anna");
  });

  it("senza nome lo ricava dall'email, con l'iniziale maiuscola", () => {
    assert.equal(firstName(null, "marco.delia@gmail.com"), "Marco");
    assert.equal(firstName("", "giulia_bianchi@example.org"), "Giulia");
    assert.equal(firstName(undefined, "sara+news@example.org"), "Sara");
  });

  it("senza niente non inventa un nome", () => {
    // Meglio salutare senza nome che salutare la persona sbagliata.
    assert.equal(firstName(null, null), "");
    assert.equal(firstName("   ", ""), "");
  });
});

describe("la frase di stato del progetto", () => {
  it("un progetto pubblico lo dice", () => {
    assert.equal(
      resumeStateKey(project({ isPublic: true })),
      "cockpit.resume.state.public",
    );
  });

  it("un nome vuoto è «senza nome» in qualunque lingua", () => {
    assert.equal(resumeStateKey(project({ name: "" })), "cockpit.resume.state.untitled");
    assert.equal(
      resumeStateKey(project({ name: "   " })),
      "cockpit.resume.state.untitled",
    );
  });

  it("riconosce il nome predefinito TRADOTTO, non un prefisso indovinato", () => {
    // La prima versione usava `/^(untitled|senza titolo)/i`: sbagliava in
    // italiano (la stringa comincia con «Progetto») e in tutte le altre lingue
    // tranne l'inglese. Il nome predefinito arriva da `t("dash.untitled")`, e va
    // confrontato con quello.
    const cases = [
      ["Progetto senza titolo", "Progetto senza titolo"],
      ["Untitled project", "Untitled project"],
      ["Unbenanntes Projekt", "Unbenanntes Projekt"],
      ["proyecto sin título", "Proyecto sin título"], // maiuscole indifferenti
    ] as const;
    for (const [name, label] of cases) {
      assert.equal(
        resumeStateKey(project({ name }), label),
        "cockpit.resume.state.untitled",
        name,
      );
    }
  });

  it("un nome vero non viene preso per predefinito", () => {
    assert.equal(
      resumeStateKey(project({ name: "Post «Nuovo arrivo»" }), "Progetto senza titolo"),
      "cockpit.resume.state.draft",
    );
    // Contiene la parola, ma non è il nome predefinito: è un titolo scelto.
    assert.equal(
      resumeStateKey(project({ name: "Untitled project — bozza 2" }), "Untitled project"),
      "cockpit.resume.state.draft",
    );
  });

  it("«pubblico» viene prima di «senza nome»: è già fuori, e conta di più", () => {
    assert.equal(
      resumeStateKey(project({ name: "", isPublic: true })),
      "cockpit.resume.state.public",
    );
  });

  it("altrimenti invita a finirlo", () => {
    assert.equal(resumeStateKey(project()), "cockpit.resume.state.draft");
  });
});

describe("i formati rapidi", () => {
  it("sono ancora tutti e sei, con misure sensate", () => {
    assert.equal(PRESETS.length, 6);
    for (const preset of PRESETS) {
      assert.ok(preset.w > 0 && preset.h > 0, preset.key);
      assert.ok(preset.key.startsWith("dash.preset."), preset.key);
    }
  });

  it("nessun formato è duplicato", () => {
    const sizes = PRESETS.map((preset) => `${preset.w}x${preset.h}`);
    assert.equal(new Set(sizes).size, sizes.length);
  });
});
