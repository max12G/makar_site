"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const [signup, setSignup] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")), password = String(f.get("password"));
    const auth = createClient().auth;
    const { error } = signup
      ? await auth.signUp({ email, password, options: { data: { username: f.get("username") }, emailRedirectTo: `${location.origin}/auth/callback` } })
      : await auth.signInWithPassword({ email, password });
    if (error) setMessage(`Не получилось: ${error.message}`);
    else if (signup) setMessage("Проверьте почту и подтвердите адрес.");
    else location.href = "/my";
  }

  return (
    <>
      <h1>{signup ? "Регистрация" : "Вход"}</h1>
      <form className="stack" onSubmit={submit}>
        {signup && <input name="username" placeholder="Ник: a-z, 0-9, _" pattern="[a-z0-9_]{3,20}" required />}
        <input name="email" type="email" placeholder="Почта" required />
        <input name="password" type="password" placeholder="Пароль" minLength={8} required />
        <button>{signup ? "Зарегистрироваться" : "Войти"}</button>
      </form>
      <p role="status">{message}</p>
      <button onClick={() => setSignup(!signup)}>{signup ? "У меня есть аккаунт" : "Создать аккаунт"}</button>
    </>
  );
}
