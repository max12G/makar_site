import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Collectors() {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("username").order("username");
  return (
    <>
      <h1>Коллекционеры</h1>
      <ul>{data?.map((p) => <li key={p.username}><Link href={`/u/${p.username}`}>{p.username}</Link></li>)}</ul>
    </>
  );
}
