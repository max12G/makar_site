import CoinGrid from "@/components/CoinGrid";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.from("coins").select("*").eq("status", "approved").order("created_at", { ascending: false }).limit(24);
  return <><h1>Новые монеты</h1><CoinGrid coins={data} /></>;
}
