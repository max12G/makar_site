import { notFound } from "next/navigation";
import { photoUrl, type Coin } from "@/components/CoinGrid";
import { createClient } from "@/lib/supabase/server";
import { decide } from "./actions";

export default async function Moderation() {
  const supabase = await createClient();
  const { data: isMod } = await supabase.rpc("is_moderator");
  if (!isMod) notFound();
  const { data } = await supabase.from("coins").select("*").eq("status", "pending").order("created_at");
  const coins = (data ?? []) as Coin[];
  return (
    <>
      <h1>Очередь на проверку</h1>
      {!coins.length && <p>Очередь пуста.</p>}
      {coins.map(async (c) => (
        <article key={c.id}>
          <h2>{c.title}, {c.country} {c.year}</h2>
          <div className="photos">
            <img src={await photoUrl(c, "obverse")} alt="Аверс" />
            <img src={await photoUrl(c, "reverse")} alt="Реверс" />
          </div>
          <form action={decide}>
            <input type="hidden" name="id" value={c.id} />
            <input name="reason" placeholder="Причина (для отказа и доработки)" />{" "}
            <button name="status" value="approved">Одобрить</button>{" "}
            <button name="status" value="revision">На доработку</button>{" "}
            <button name="status" value="rejected">Отклонить</button>
          </form>
        </article>
      ))}
    </>
  );
}
