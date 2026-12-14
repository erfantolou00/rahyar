import { syncAllocationDeviationAlerts } from "@/lib/finance/allocation-alerts";
import type { AllocationDeviation } from "@/lib/finance/allocation-deviation";
import type { BasketSummary } from "@/lib/finance/portfolio";
import { storeBookClose } from "@/lib/finance/snapshots";
import { deferAsUser, type UserAccess } from "@/lib/supabase/background";

/**
 * Upserts today's close after the response.
 * The write is idempotent on (user, day) and (user, asset, day).
 * The 17:00 UTC cron repeats the same close if this invocation is dropped.
 * Today's chart point is the live value overlaid on the history read, so the page does not wait.
 */
export function deferBookClose(access: UserAccess, userId: string, summary: BasketSummary, now = Date.now()): void {
  deferAsUser(access, async (client) => {
    const saved = await storeBookClose(client, userId, summary, now);
    if (!saved.ok) console.error("book close was not stored");
  });
}

/**
 * Persists deviation rows and delivers due notices after the response.
 * Inserts ignore a unique conflict, and delivery marks only rows still unsent.
 * The next overview visit retries anything this invocation does not finish.
 * Weekly publish also stores the same deviations.
 */
export function deferAllocationDeviationAlerts(
  access: UserAccess,
  userId: string,
  deviations: AllocationDeviation[],
): void {
  const pending = deviations.slice();
  deferAsUser(access, async (client) => {
    const saved = await syncAllocationDeviationAlerts(client, userId, pending);
    if (!saved.ok) console.error("allocation alerts were not stored");
  });
}
