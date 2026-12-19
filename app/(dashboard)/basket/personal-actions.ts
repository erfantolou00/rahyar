"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseRequiredNumber, readString } from "@/lib/finance/parse";
import { requireSession } from "@/lib/supabase/auth";

export async function createPersonalItem(formData: FormData) {
  const { supabase, userId } = await requireSession();
  const kind = readString(formData, "kind");
  const name = readString(formData, "name").trim();
  const amount = parseRequiredNumber(readString(formData, "amount"), { min: 0 });
  if ((kind !== "asset" && kind !== "receivable" && kind !== "liability") || !name || name.length > 80 || amount == null) {
    redirect("/basket?error=invalid");
  }
  const { error } = await supabase.from("personal_wealth_items").insert({ user_id: userId, kind, name, amount });
  if (error) redirect("/basket?error=save");
  revalidatePath("/");
  revalidatePath("/basket");
}

export async function deletePersonalItem(formData: FormData) {
  const { supabase, userId } = await requireSession();
  const id = readString(formData, "id");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) redirect("/basket?error=invalid");
  const { error } = await supabase.from("personal_wealth_items").delete().eq("id", id).eq("user_id", userId);
  if (error) redirect("/basket?error=save");
  revalidatePath("/");
  revalidatePath("/basket");
}

export async function updatePersonalItem(formData: FormData) {
  const { supabase, userId } = await requireSession();
  const id = readString(formData, "id");
  const name = readString(formData, "name").trim();
  const amount = parseRequiredNumber(readString(formData, "amount"), { min: 0 });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || !name || name.length > 80 || amount == null) redirect("/basket?error=invalid");
  const { error } = await supabase.from("personal_wealth_items").update({ name, amount }).eq("id", id).eq("user_id", userId);
  if (error) redirect("/basket?error=save");
  revalidatePath("/");
  revalidatePath("/basket");
}
