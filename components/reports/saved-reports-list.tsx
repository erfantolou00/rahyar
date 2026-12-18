"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SavedReportItem } from "@/lib/finance/report-list";

const rowHeight = 100;
const overscan = 4;

export function SavedReportsList({ items, hasMore: initiallyHasMore, nextOffset: initialOffset }: {
  items: SavedReportItem[];
  hasMore: boolean;
  nextOffset: number;
}) {
  const viewport = useRef<HTMLUListElement>(null);
  const loading = useRef(false);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(480);
  const [loaded, setLoaded] = useState(items);
  const [hasMore, setHasMore] = useState(initiallyHasMore);
  const [offset, setOffset] = useState(initialOffset);
  const [loadError, setLoadError] = useState(false);

  async function loadNext() {
    if (loading.current || !hasMore) return;
    loading.current = true;
    setLoadError(false);
    try {
      const response = await fetch(`/api/reports/list?offset=${offset}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Report page failed");
      const page = await response.json() as { items: SavedReportItem[]; hasMore: boolean; nextOffset: number };
      setLoaded((current) => [...current, ...page.items]);
      setHasMore(page.hasMore);
      setOffset(page.nextOffset);
    } catch {
      setLoadError(true);
    } finally {
      loading.current = false;
    }
  }

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => setViewportHeight(element.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const count = Math.ceil(viewportHeight / rowHeight) + overscan * 2;
  const visible = loaded.slice(first, first + count);
  const topSpace = first * rowHeight;
  const bottomSpace = Math.max(0, (loaded.length - first - visible.length) * rowHeight);

  return (
    <ul
      ref={viewport}
      onScroll={(event) => {
        const element = event.currentTarget;
        setScrollTop(element.scrollTop);
        if (element.scrollTop + element.clientHeight >= element.scrollHeight - rowHeight * 3) void loadNext();
      }}
      className="h-[34rem] overflow-y-auto overscroll-contain pe-1"
      aria-label="فهرست گزارش‌های ذخیره‌شده"
    >
      {topSpace > 0 ? <li aria-hidden style={{ height: topSpace }} /> : null}
      {visible.map((item) => (
        <li key={item.id} className="h-[100px]">
          <Link href={item.href} className="flex h-[88px] min-w-0 flex-col justify-center rounded-2xl border border-line bg-background/70 px-4 transition hover:border-primary/35 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 font-semibold">
              <span>{item.typeLabel}</span>
              <time className="numeric text-xs font-normal text-muted-foreground" dateTime={item.dateTime}>{item.createdAt}</time>
            </p>
            <p className="mt-2 truncate text-sm text-muted-foreground">{item.summary}</p>
          </Link>
        </li>
      ))}
      {loadError ? <li className="p-3 text-center"><button type="button" onClick={() => void loadNext()} className="text-sm text-primary underline">بارگذاری دوباره</button></li> : null}
      {bottomSpace > 0 ? <li aria-hidden style={{ height: bottomSpace }} /> : null}
    </ul>
  );
}
