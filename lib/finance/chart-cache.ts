export function chartCacheKey(id: string, mark: string): string {
  return `${id}:${mark}`;
}

const ready = new Map<string, unknown>();
const inflight = new Map<string, Promise<unknown>>();

export function peekReadyChart<T>(key: string): T | undefined {
  return ready.get(key) as T | undefined;
}

export function loadCachedChart<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = ready.get(key);
  if (hit !== undefined) return Promise.resolve(hit as T);
  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;
  const request = load().then(
    (value) => {
      ready.set(key, value);
      inflight.delete(key);
      return value;
    },
    (error: unknown) => {
      inflight.delete(key);
      throw error;
    },
  );
  inflight.set(key, request);
  return request;
}

export function resetChartCache(): void {
  ready.clear();
  inflight.clear();
}
