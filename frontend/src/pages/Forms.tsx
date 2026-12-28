import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

function useSubmit(done: () => void) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(path: string, form: FormData) {
    setBusy(true); setError("");
    try { await api(path, form); done(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  return { error, busy, send };
}

export function Login({ onDone }: { onDone: () => Promise<void> }) {
  const [signup, setSignup] = useState(false);
  const navigate = useNavigate();
  const { error, busy, send } = useSubmit(async () => { await onDone(); navigate("/my"); });
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); send(signup ? "/register" : "/login", new FormData(e.currentTarget)); };
  return (
    <>
      <h1>{signup ? "Регистрация" : "Вход"}</h1>
      <form onSubmit={submit}>
        <label>Ник<input name="username" required /></label>
        <label>Пароль<input name="password" type="password" minLength={8} required /></label>
        <button disabled={busy}>{signup ? "Зарегистрироваться" : "Войти"}</button>
      </form>
      <p role="alert">{error}</p>
      <button className="quiet" onClick={() => setSignup(!signup)}>{signup ? "У меня есть аккаунт" : "Создать аккаунт"}</button>
    </>
  );
}

export function AddCoin() {
  const navigate = useNavigate();
  const { error, busy, send } = useSubmit(() => navigate("/my"));
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!form.get("year")) form.delete("year");
    send("/coins", form);
  };
  return (
    <>
      <h1>Добавить монету</h1>
      <p>Однотонный фон, ровный свет, съёмка строго сверху. Не меньше 1000×1000, до 10 МБ.</p>
      <form onSubmit={submit}>
        <label>Название<input name="title" minLength={2} maxLength={100} required /></label>
        <label>Страна<input name="country" minLength={2} maxLength={60} required /></label>
        <label>Год<input name="year" type="number" /></label>
        <label>Аверс<input name="obverse" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
        <label>Реверс<input name="reverse" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
        <button disabled={busy}>{busy ? "Отправляем…" : "Отправить на проверку"}</button>
      </form>
      <p role="alert">{error}</p>
    </>
  );
}
