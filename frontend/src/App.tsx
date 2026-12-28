import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { api, User } from "./api";
import { AddCoin, Login } from "./pages/Forms";
import { Catalog, CoinPage, Collector, Collectors, Mine } from "./pages/Browse";
import Moderation from "./pages/Moderation";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const navigate = useNavigate();
  const refresh = () => api<User | null>("/me").then(setUser);
  useEffect(() => { refresh(); }, []);
  const logout = async () => { await api("/logout", undefined, "POST"); setUser(null); navigate("/"); };

  return (
    <>
      <header>
        <Link to="/" className="logo">Монетный кабинет</Link>
        <nav>
          <NavLink to="/collectors">Коллекционеры</NavLink>
          {user && <><NavLink to="/my">Моя коллекция</NavLink><NavLink to="/add">Добавить монету</NavLink></>}
          {user?.role === "moderator" && <NavLink to="/moderation">Модерация</NavLink>}
          {user ? <button className="quiet" onClick={logout}>Выйти</button> : <NavLink to="/login">Войти</NavLink>}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/coins/:id" element={<CoinPage />} />
          <Route path="/collectors" element={<Collectors />} />
          <Route path="/u/:name" element={<Collector />} />
          <Route path="/my" element={<Mine />} />
          <Route path="/add" element={<AddCoin />} />
          <Route path="/login" element={<Login onDone={refresh} />} />
          <Route path="/moderation" element={<Moderation />} />
          <Route path="*" element={<p>Такой страницы нет.</p>} />
        </Routes>
      </main>
    </>
  );
}
