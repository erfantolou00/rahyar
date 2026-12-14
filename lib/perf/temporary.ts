import { headers } from "next/headers";

/** Temporary diagnostics. Enable on the server with RAHYAR_PERF=1. */
export type PerfMeta = { rowCount?: number; fallback?: boolean; status?: "ok" | "error" };

type PerfContext = { requestId: string; route: string };

export function perfNow(): number {
  return performance.now();
}

export async function perfContext(defaultRoute?: string): Promise<PerfContext | null> {
  if (process.env.RAHYAR_PERF !== "1") return null;
  try {
    const requestHeaders = await headers();
    const requestId = requestHeaders.get("x-rahyar-perf-id");
    if (!requestId || !/^[0-9a-f-]{36}$/i.test(requestId)) return null;
    const route = requestHeaders.get("x-rahyar-perf-route") || defaultRoute || "unknown";
    return { requestId, route };
  } catch {
    return null;
  }
}

function emit(
  context: PerfContext,
  operation: string,
  startedAt: number,
  startedIso: string,
  status: "ok" | "error",
  meta?: PerfMeta,
) {
  console.info("[RAHYAR_PERF]", JSON.stringify({
    request_id: context.requestId,
    route: context.route,
    operation,
    started_at: startedIso,
    duration_ms: Number((performance.now() - startedAt).toFixed(2)),
    status,
    ...(meta?.rowCount === undefined ? {} : { row_count: meta.rowCount }),
    ...(meta?.fallback === undefined ? {} : { fallback: meta.fallback }),
  }));
}

export async function perfSince(operation: string, startedAt: number, defaultRoute?: string, meta?: PerfMeta) {
  const context = await perfContext(defaultRoute);
  if (context) emit(context, operation, startedAt, new Date(startedAt + performance.timeOrigin).toISOString(), "ok", meta);
}

export async function perfSpan<T>(
  operation: string,
  run: () => T | PromiseLike<T>,
  meta?: (value: T) => PerfMeta | undefined,
  defaultRoute?: string,
): Promise<T> {
  const context = await perfContext(defaultRoute);
  if (!context) return await run();
  const startedAt = performance.now();
  const startedIso = new Date().toISOString();
  try {
    const value = await run();
    const details = meta?.(value);
    emit(context, operation, startedAt, startedIso, details?.status ?? "ok", details);
    return value;
  } catch (error) {
    emit(context, operation, startedAt, startedIso, "error");
    throw error;
  }
}

export async function perfCompute<T>(operation: string, run: () => T, defaultRoute?: string): Promise<T> {
  return perfSpan(operation, () => run(), undefined, defaultRoute);
}

export async function perfParallel<T extends readonly unknown[]>(
  operation: string,
  run: () => Promise<T>,
  defaultRoute?: string,
): Promise<T> {
  return perfSpan(operation, run, undefined, defaultRoute);
}
