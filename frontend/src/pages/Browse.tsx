import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Coin, useLoad } from "../api";

const status = { pending: "На проверке", approved: "Опубликована", revision: "На доработку", rejected: "Отклонена" };

function Grid({ coins, showStatus }: { coins?: Coin[]; showStatus?: boolean }) {
  if (!coins) return <p>Загружаем…</p>;
  if (!coins.length) return <p>Монет пока нет.</p>;
  return (
    <ul className="album">
      {coins.map((c) => (
        <li key={c.id} className="holder">
          <Link to={`/coins/${c.id}`}>
            <img src={`/api/photos/${c.id}/obverse`} alt="" />
            <strong>{c.title}</strong>
          </Link>
          <span>{c.country}{c.year ? `, ${c.year}` : ""}</span>
          {showStatus && <em className={c.status}>{status[c.status]}{c.reason && `: ${c.reason}`}</em>}
        </li>
      ))}
    </ul>
  );
}

export function Catalog() {
  const { data, error } = useLoad<Coin[]>("/coins");
  const [q, setQ] = useState("");
  const found = data?.filter((c) => `${c.title} ${c.country} ${c.year}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <h1>Монеты, у которых есть история</h1>
      <input className="search" aria-label="Поиск" placeholder="Страна, номинал или год" value={q} onChange={(e) => setQ(e.target.value)} />
      {error ? <p>{error}</p> : <Grid coins={found} />}
    </>
  );
}

export function Mine() {
  const { data, error } = useLoad<Coin[]>("/coins/mine");
  return <><h1>Моя коллекция</h1>{error ? <p>{error}</p> : <Grid coins={data} showStatus />}</>;
}

export function Collector() {
  const { name } = useParams();
  const { data, error } = useLoad<Coin[]>(`/users/${name}`);
  return <><h1>Коллекция {name}</h1>{error ? <p>{error}</p> : <Grid coins={data} />}</>;
}

export function Collectors() {
  const { data } = useLoad<{ username: string; coins: number }[]>("/users");
  return (
    <>
      <h1>Коллекционеры</h1>
      <ul className="people">{data?.map((u) => <li key={u.username}><Link to={`/u/${u.username}`}>{u.username}</Link> монет: {u.coins}</li>)}</ul>
    </>
  );
}

export function CoinPage() {
  const { id } = useParams();
  const { data: c, error } = useLoad<Coin>(`/coins/${id}`);
  if (!c) return <p>{error || "Загружаем…"}</p>;
  return (
    <>
      <h1>{c.title}</h1>
      <p>{c.country}{c.year ? `, ${c.year}` : ""}. Коллекция <Link to={`/u/${c.owner}`}>{c.owner}</Link></p>
      <div className="pair">
        <figure className="holder"><img src={`/api/photos/${c.id}/obverse`} alt="Аверс" /><figcaption>Аверс</figcaption></figure>
        <figure className="holder"><img src={`/api/photos/${c.id}/reverse`} alt="Реверс" /><figcaption>Реверс</figcaption></figure>
      </div>
    </>
  );
}
