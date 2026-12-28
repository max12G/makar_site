import { FormEvent, useState } from "react";
import { api, Coin, useLoad } from "../api";

export default function Moderation() {
  const { data, error, reload } = useLoad<Coin[]>("/moderation");
  const [message, setMessage] = useState("");
  async function decide(e: FormEvent<HTMLFormElement>, id: number) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.set("status", (e.nativeEvent as SubmitEvent).submitter!.getAttribute("value")!);
    try { await api(`/moderation/${id}`, form); setMessage(""); reload(); }
    catch (err) { setMessage((err as Error).message); }
  }
  return (
    <>
      <h1>Очередь на проверку</h1>
      <p role="alert">{error || message}</p>
      {data?.length === 0 && <p>Очередь пуста.</p>}
      {data?.map((c) => (
        <article key={c.id}>
          <h2>{c.title}, {c.country} {c.year}</h2>
          <p>Отправил: {c.owner}</p>
          <div className="pair">
            {["obverse", "reverse"].map((s) => <figure className="holder" key={s}><img src={`/api/photos/${c.id}/${s}`} alt={s} /></figure>)}
          </div>
          <form onSubmit={(e) => decide(e, c.id)}>
            <label>Причина (для отказа и доработки)<input name="reason" /></label>
            <div className="actions">
              <button value="approved">Одобрить</button>
              <button value="revision" className="quiet">На доработку</button>
              <button value="rejected" className="quiet">Отклонить</button>
            </div>
          </form>
        </article>
      ))}
    </>
  );
}
