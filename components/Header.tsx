import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function logout() {
  "use server";
  await (await createClient()).auth.signOut();
  redirect("/");
}

export default async function Header() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: me } = user ? await supabase.from("profiles").select("role").eq("id", user.id).single() : { data: null };
  return (
    <header>
      <Link href="/">Монетный кабинет</Link>
      <Link href="/collectors">Коллекционеры</Link>
      {user ? (
        <>
          <Link href="/my">Моя коллекция</Link>
          <Link href="/coins/new">Добавить монету</Link>
          {me?.role === "moderator" && <Link href="/moderation">Модерация</Link>}
          <form action={logout}><button>Выйти</button></form>
        </>
      ) : <Link href="/login">Войти</Link>}
    </header>
  );
}
