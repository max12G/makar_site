import { notFound } from "next/navigation";
import { photoUrl } from "@/components/CoinGrid";
import { createClient } from "@/lib/supabase/server";

export default async function CoinPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: coin } = await supabase.from("coins").select("*, profiles(username)").eq("id", id).single();
  if (!coin) notFound();
  return (
    <>
      <h1>{coin.title}</h1>
      <p>{coin.country}{coin.year ? `, ${coin.year}` : ""}. Коллекция <a href={`/u/${coin.profiles.username}`}>{coin.profiles.username}</a></p>
      <div className="photos">
        <img src={await photoUrl(coin, "obverse")} alt="Аверс" />
        <img src={await photoUrl(coin, "reverse")} alt="Реверс" />
      </div>
    </>
  );
}
