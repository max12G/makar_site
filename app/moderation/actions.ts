"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function decide(form: FormData) {
  const status = String(form.get("status"));
  const reason = String(form.get("reason") ?? "").trim();
  if (status !== "approved" && !reason) return;
  const supabase = await createClient();
  // Права модератора проверяет база (RLS)
  const { error } = await supabase.from("coins")
    .update({ status, reason: status === "approved" ? null : reason })
    .eq("id", String(form.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/moderation");
}
