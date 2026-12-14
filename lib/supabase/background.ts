import { createClient } from "@supabase/supabase-js";
import { after } from "next/server";
import type { FinanceClient } from "@/lib/finance/queries";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublishableKey, getSupabaseUrl } from "@/lib/supabase/env";
import { perfSpan } from "@/lib/perf/temporary";

export type UserAccess = {
  accessToken: string;
};

/**
 * Reads the request JWT while `cookies()` is still allowed.
 * `after()` rejects `cookies()`, and the SSR client calls it on every query.
 */
export async function captureUserAccess(supabase: FinanceClient): Promise<UserAccess | null> {
  const { data, error } = await perfSpan("auth.captureUserAccess", () => supabase.auth.getSession(),
    (result) => ({ status: result.error ? "error" : "ok" }));
  if (error) {
    console.error(error);
    return null;
  }
  const accessToken = data.session?.access_token;
  if (!accessToken) return null;
  return { accessToken };
}

export function deferAsUser(access: UserAccess, task: (client: FinanceClient) => Promise<void>): void {
  const accessToken = access.accessToken;
  after(async () => {
    const client = createClient<Database>(getSupabaseUrl(), getSupabasePublishableKey(), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      accessToken: async () => accessToken,
    });
    try {
      await task(client);
    } catch (error) {
      console.error(error);
    }
  });
}
