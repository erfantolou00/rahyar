export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="min-h-dvh bg-background text-foreground"
    >
      <div className="border-b border-line px-6 py-4 sm:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="size-9 animate-pulse rounded-xl bg-muted" />
            <div className="space-y-2">
              <div className="h-4 w-16 animate-pulse rounded bg-muted" />
              <div className="h-3 w-28 animate-pulse rounded bg-muted" />
            </div>
          </div>
          <div className="hidden h-8 w-28 animate-pulse rounded-xl bg-muted sm:block" />
        </div>
        <div className="mx-auto mt-4 flex max-w-7xl gap-2 overflow-hidden" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-8 w-20 shrink-0 animate-pulse rounded-full bg-muted" />
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8 sm:px-10" aria-label="در حال بارگذاری صفحه">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">در حال آماده‌سازی صفحه…</p>
          <div className="h-7 w-48 animate-pulse rounded bg-muted" aria-hidden="true" />
          <div className="h-4 w-2/3 max-w-lg animate-pulse rounded bg-muted" aria-hidden="true" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl border border-line bg-card" />
          ))}
        </div>
      </main>
    </div>
  );
}
