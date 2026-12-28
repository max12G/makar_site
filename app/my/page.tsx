import { redirect } from "next/navigation";
import CoinGrid, { type Coin } from "@/components/CoinGrid";
import { createClient } from "@/lib/supabase/server";

const labels: Record<string, string> = { pending: "На проверке", approved: "Опубликованы", revision: "На доработку", rejected: "Отклонены" };

export default async function My() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("coins").select("*").eq("owner_id", user.id);
  const coins = (data ?? []) as Coin[];
  return (
    <>
      <h1>Моя коллекция</h1>
      {!coins.length && <p>Монет пока нет. <a href="/coins/new">Добавьте первую</a>.</p>}
      {Object.entries(labels).map(([status, label]) => {
        const list = coins.filter((c) => c.status === status);
        if (!list.length) return null;
        return (
          <section key={status}>
            <h2>{label}</h2>
            {list.filter((c) => c.reason).map((c) => <p key={c.id}>{c.title}: {c.reason}</p>)}
            <CoinGrid coins={list} />
          </section>
        );
      })}
    </>
  );
}
