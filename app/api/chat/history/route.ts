import { NextResponse } from "next/server";
import { getAuthorizedSession } from "@/lib/supabase/auth";
import type { ChatLog } from "@/lib/finance/types";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 50;

export async function GET(request: Request) {
  const session = await getAuthorizedSession();
  if (!session) return NextResponse.json({ error: "ابتدا وارد شوید." }, { status: 401 });
  const before = new URL(request.url).searchParams.get("before");
  if (!before || Number.isNaN(Date.parse(before))) {
    return NextResponse.json({ error: "نشانگر پیام معتبر نیست." }, { status: 400 });
  }

  const { data, error } = await session.supabase
    .from("chat_logs")
    .select("id, role, message, timestamp, context")
    .eq("user_id", session.userId)
    .lt("timestamp", before)
    .order("timestamp", { ascending: false })
    .limit(PAGE_SIZE);
  if (error) {
    console.error("[chat.history] query failed", error);
    return NextResponse.json({ error: "پیام‌های قدیمی‌تر بارگذاری نشدند." }, { status: 503 });
  }
  const logs = (data ?? []) as Pick<ChatLog, "id" | "role" | "message" | "timestamp" | "context">[];
  return NextResponse.json({
    items: logs.reverse(),
    hasMore: logs.length === PAGE_SIZE,
  }, { headers: { "cache-control": "private, no-store" } });
}
