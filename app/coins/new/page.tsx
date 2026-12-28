"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Пересохранение через canvas убирает EXIF, включая геолокацию
async function prepare(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  if (Math.min(img.width, img.height) < 1000) throw new Error("Фото должно быть не меньше 1000×1000.");
  const k = Math.min(1, 2000 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = img.width * k;
  canvas.height = img.height * k;
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok) => canvas.toBlob((b) => ok(b!), "image/jpeg", 0.9));
}

export default function NewCoin() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const db = createClient();
    setBusy(true);
    try {
      const { data: { user } } = await db.auth.getUser();
      if (!user) throw new Error("Сначала войдите в аккаунт.");
      const photos = {
        obverse: await prepare(f.get("obverse") as File),
        reverse: await prepare(f.get("reverse") as File),
      };
      const { data: coin, error } = await db.from("coins")
        .insert({ title: f.get("title"), country: f.get("country"), year: Number(f.get("year")) || null })
        .select().single();
      if (error) throw error;
      for (const [side, blob] of Object.entries(photos)) {
        const up = await db.storage.from("coins").upload(`${user.id}/${coin.id}/${side}.jpg`, blob, { contentType: "image/jpeg" });
        if (up.error) {
          await db.from("coins").delete().eq("id", coin.id);
          throw up.error;
        }
      }
      location.href = "/my";
    } catch (err) {
      setMessage((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Добавить монету</h1>
      <p>Однотонный фон, ровный свет, съёмка строго сверху, без фильтров.</p>
      <form className="stack" onSubmit={submit}>
        <input name="title" placeholder="Название" minLength={2} maxLength={100} required />
        <input name="country" placeholder="Страна" required />
        <input name="year" type="number" placeholder="Год" />
        <label>Аверс <input name="obverse" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
        <label>Реверс <input name="reverse" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
        <button disabled={busy}>{busy ? "Отправляем…" : "Отправить на проверку"}</button>
      </form>
      <p role="alert">{message}</p>
    </>
  );
}
