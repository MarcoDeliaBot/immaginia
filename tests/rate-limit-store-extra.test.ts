import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createMemoryRateLimitStore,
  describeRateLimitStore,
  getRateLimitStore,
  setRateLimitStore,
  type RateLimitStore,
} from "../src/lib/rate-limit-store";
import { clearRateLimit, consumeRateLimit, getClientIp } from "../src/lib/rate-limit";

describe("adapter del rate-limit", () => {
  it("si può sostituire lo store senza toccare le rotte", () => {
    const original = getRateLimitStore();
    const calls: string[] = [];
    const fake: RateLimitStore = {
      name: "finto-condiviso",
      distributed: true,
      consume(key) {
        calls.push(key);
        return { allowed: false, remaining: 0, retryAfter: 42 };
      },
      reset(key) {
        calls.push(`reset:${key}`);
      },
    };
    try {
      setRateLimitStore(fake);
      // `consumeRateLimit` è ciò che chiamano le rotte: deve passare dallo
      // store attivo senza sapere quale sia.
      const decision = consumeRateLimit("social:like:user:1", 10, 1_000);
      assert.equal(decision.allowed, false);
      assert.equal(decision.retryAfter, 42);
      clearRateLimit("social:like:user:1");
      assert.deepEqual(calls, [
        "social:like:user:1",
        "reset:social:like:user:1",
      ]);
      // e la diagnostica Admin deve dire la verità sul nuovo store
      const described = describeRateLimitStore();
      assert.equal(described.store, "finto-condiviso");
      assert.equal(described.distributed, true);
      assert.match(described.note, /condiviso/);
    } finally {
      setRateLimitStore(original);
    }
  });

  it("di default lo store è quello in memoria e lo dichiara", () => {
    const described = describeRateLimitStore();
    assert.equal(described.store, "memoria");
    assert.equal(described.distributed, false);
    assert.match(described.note, /istanza/);
  });

  it("sfratta le chiavi scadute invece di crescere all'infinito", () => {
    let now = 0;
    const store = createMemoryRateLimitStore(() => now);
    for (let index = 0; index < 12_000; index += 1) {
      store.consume(`k${index}`, 5, 1_000);
    }
    now = 5_000; // tutte scadute
    // la prossima consume deve trovare posto e ripartire da zero
    assert.equal(store.consume("nuova", 1, 1_000).allowed, true);
  });

  it("legge l'IP del client dalle intestazioni giuste, in ordine", () => {
    assert.equal(
      getClientIp(new Headers({ "x-vercel-forwarded-for": "1.1.1.1" })),
      "1.1.1.1",
    );
    assert.equal(
      getClientIp(new Headers({ "x-forwarded-for": "2.2.2.2, 3.3.3.3" })),
      "2.2.2.2",
    );
    assert.equal(getClientIp(new Headers({ "x-real-ip": "4.4.4.4" })), "4.4.4.4");
    assert.equal(getClientIp(new Headers()), "unknown");
    // un valore assurdo non deve diventare una chiave gigante
    assert.ok(
      getClientIp(new Headers({ "x-forwarded-for": "x".repeat(500) })).length <=
        64,
    );
  });
});
