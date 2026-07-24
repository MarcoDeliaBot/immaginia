import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureProductAnalyticsTables } from "@/db/ensure-product-tables";
import type {
  ProductEventInput,
  ProductEventProperty,
} from "@/lib/product-events-shared";

interface ServerProductEvent extends ProductEventInput {
  userId?: string | null;
  anonymousId?: string | null;
  sessionId?: string;
  occurredAt?: Date;
}

const safeProperties = (
  properties: Record<string, ProductEventProperty> | undefined,
): string | null => {
  if (!properties) return null;
  const compact = Object.fromEntries(
    Object.entries(properties)
      .slice(0, 12)
      .map(([key, value]) => [
        key.slice(0, 40),
        typeof value === "string" ? value.slice(0, 120) : value,
      ]),
  );
  return JSON.stringify(compact).slice(0, 2_000);
};

export const recordProductEvent = async (
  event: ServerProductEvent,
): Promise<void> => {
  try {
    await ensureProductAnalyticsTables();
    await db.execute(sql`
      INSERT INTO "product_event"
        ("id", "userId", "anonymousId", "sessionId", "name",
         "entityType", "entityId", "source", "rankingVersion",
         "position", "properties", "occurredAt")
      VALUES
        (${crypto.randomUUID()}, ${event.userId ?? null},
         ${event.anonymousId ?? null}, ${event.sessionId ?? "server"},
         ${event.name}, ${event.entityType ?? null},
         ${event.entityId?.slice(0, 100) ?? null},
         ${event.source?.slice(0, 60) ?? null},
         ${event.rankingVersion ?? null}, ${event.position ?? null},
         ${safeProperties(event.properties)}, ${event.occurredAt ?? new Date()})
    `);
  } catch {
    // La telemetria non deve mai interrompere l'azione dell'utente.
  }
};
