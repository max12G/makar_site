import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export type Coin = { id: string; owner_id: string; title: string; country: string; year: number | null; status: string; reason: string | null };

export async function photoUrl(coin: Coin, side: "obverse" | "reverse") {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("coins").createSignedUrl(`${coin.owner_id}/${coin.id}/${side}.jpg`, 3600);
  return data?.signedUrl;
}

export default async function CoinGrid({ coins }: { coins: Coin[] | null }) {
  if (!coins?.length) return <p>Здесь пока нет монет.</p>;
  const items = await Promise.all(coins.map(async (c) => ({ ...c, src: await photoUrl(c, "obverse") })));
  return (
    <ul className="grid">
      {items.map((c) => (
        <li key={c.id}>
          <Link href={`/coins/${c.id}`}>
            <img src={c.src} alt={c.title} />
            {c.title}
          </Link>
          <small>{c.country}{c.year ? `, ${c.year}` : ""}</small>
        </li>
      ))}
    </ul>
  );
}
