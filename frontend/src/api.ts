import { useEffect, useState } from "react";

export type User = { id: number; username: string; role: "user" | "moderator" };
export type Coin = { id: number; owner: string; title: string; country: string; year: number | null;
  status: "pending" | "approved" | "rejected" | "revision"; reason: string };

export async function api<T>(path: string, body?: FormData, method = body ? "POST" : "GET"): Promise<T> {
  const res = await fetch("/api" + path, { method, body });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(typeof data?.detail === "string" ? data.detail : "Не получилось, проверьте поля");
  return data as T;
}

export function useLoad<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    setData(undefined); setError("");
    api<T>(path).then((d) => active && setData(d)).catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [path, version]);
  return { data, error, reload: () => setVersion((v) => v + 1) };
}
