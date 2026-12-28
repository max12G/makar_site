import { notFound } from "next/navigation";
import CoinGrid from "@/components/CoinGrid";
import { createClient } from "@/lib/supabase/server";

export default async function Profile({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("id").eq("username", username).single();
  if (!profile) notFound();
  const { data } = await supabase.from("coins").select("*").eq("owner_id", profile.id).eq("status", "approved");
  return <><h1>Коллекция {username}</h1><CoinGrid coins={data} /></>;
}
