import { NextResponse } from "next/server";
import type { Report } from "@/lib/finance/types";
import { summarizeReport } from "@/lib/finance/report-list";
import { getAuthorizedSession } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 30;
const MAX_OFFSET = 100_000;

export async function GET(request: Request) {
  const session = await getAuthorizedSession();
  if (!session) return NextResponse.json({ error: "ابتدا وارد شوید." }, { status: 401 });

  const rawOffset = new URL(request.url).searchParams.get("offset") ?? "0";
  const offset = Number(rawOffset);
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > MAX_OFFSET) {
    return NextResponse.json({ error: "صفحهٔ درخواستی معتبر نیست." }, { status: 400 });
  }

  const { data, error } = await session.supabase
    .from("reports")
    .select("*")
    .eq("user_id", session.userId)
    .order("created_at", { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);
  if (error) {
    console.error("[reports.list] query failed", error);
    return NextResponse.json({ error: "گزارش‌ها بارگذاری نشدند." }, { status: 503 });
  }

  const rows = (data ?? []) as Report[];
  return NextResponse.json({
    items: rows.map(summarizeReport),
    hasMore: rows.length === PAGE_SIZE,
    nextOffset: offset + rows.length,
  }, { headers: { "cache-control": "private, no-store" } });
}
