import hmac, io, re, secrets, sqlite3
from fastapi import Cookie, Depends, FastAPI, File, Form, HTTPException, Response, UploadFile
from fastapi.responses import FileResponse
from PIL import Image, ImageOps
from db import PHOTOS, get_db, hash_password, init

init()
app = FastAPI(title="Coins API")
SELECT = "SELECT c.*, u.username AS owner FROM coins c JOIN users u ON u.id=c.owner_id "

def current_user(session: str | None = Cookie(None), db=Depends(get_db)):
    row = db.execute("SELECT u.id,u.username,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE token=?", (session,)).fetchone()
    return dict(row) if row else None

def require_user(user=Depends(current_user)):
    if not user:
        raise HTTPException(401, "Войдите в аккаунт")
    return user

def require_moderator(user=Depends(require_user)):
    if user["role"] != "moderator":
        raise HTTPException(403, "Только для модератора")
    return user

def start_session(response: Response, db, user_id: int):
    token = secrets.token_urlsafe(32)
    db.execute("INSERT INTO sessions VALUES(?,?)", (token, user_id))
    response.set_cookie("session", token, httponly=True, samesite="lax", max_age=60 * 60 * 24 * 14)

@app.post("/api/register")
def register(response: Response, username: str = Form(), password: str = Form(), db=Depends(get_db)):
    if not re.fullmatch(r"[a-z0-9_]{3,20}", username) or len(password) < 8:
        raise HTTPException(400, "Ник: 3–20 символов a-z, 0-9, _. Пароль: от 8 символов")
    try:
        cur = db.execute("INSERT INTO users(username,password) VALUES(?,?)", (username, hash_password(password)))
    except sqlite3.IntegrityError:
        raise HTTPException(409, "Этот ник уже занят")
    start_session(response, db, cur.lastrowid)

@app.post("/api/login")
def login(response: Response, username: str = Form(), password: str = Form(), db=Depends(get_db)):
    row = db.execute("SELECT * FROM users WHERE username=?", (username,)).fetchone()
    if not row or not hmac.compare_digest(row["password"], hash_password(password, bytes.fromhex(row["password"].split(":")[0]))):
        raise HTTPException(401, "Неверный ник или пароль")
    start_session(response, db, row["id"])

@app.post("/api/logout")
def logout(response: Response, session: str | None = Cookie(None), db=Depends(get_db)):
    db.execute("DELETE FROM sessions WHERE token=?", (session,))
    response.delete_cookie("session")

@app.get("/api/me")
def me(user=Depends(current_user)):
    return user

@app.get("/api/coins")
def catalog(db=Depends(get_db)):
    return [dict(r) for r in db.execute(SELECT + "WHERE status='approved' ORDER BY c.id DESC")]

@app.get("/api/coins/mine")
def mine(user=Depends(require_user), db=Depends(get_db)):
    return [dict(r) for r in db.execute(SELECT + "WHERE owner_id=? ORDER BY c.id DESC", (user["id"],))]

def visible_coin(coin_id: int, user, db):
    row = db.execute(SELECT + "WHERE c.id=?", (coin_id,)).fetchone()
    allowed = row and (row["status"] == "approved" or (user and (user["id"] == row["owner_id"] or user["role"] == "moderator")))
    if not allowed:
        raise HTTPException(404, "Монета не найдена")
    return dict(row)

@app.get("/api/coins/{coin_id}")
def coin(coin_id: int, user=Depends(current_user), db=Depends(get_db)):
    return visible_coin(coin_id, user, db)

@app.get("/api/photos/{coin_id}/{side}")
def photo(coin_id: int, side: str, user=Depends(current_user), db=Depends(get_db)):
    visible_coin(coin_id, user, db)
    if side not in ("obverse", "reverse"):
        raise HTTPException(404)
    return FileResponse(PHOTOS / f"{coin_id}_{side}.jpg")

def clean_photo(upload: UploadFile) -> Image.Image:
    raw = upload.file.read(10 * 1024 * 1024 + 1)
    if len(raw) > 10 * 1024 * 1024:
        raise HTTPException(400, "Фото больше 10 МБ")
    try:
        img = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
    except Exception:
        raise HTTPException(400, "Не удалось прочитать фото")
    if min(img.size) < 1000:
        raise HTTPException(400, "Фото должно быть не меньше 1000×1000")
    img.thumbnail((2000, 2000))
    clean = Image.new("RGB", img.size)  # без EXIF и геолокации
    clean.paste(img)
    return clean

@app.post("/api/coins", status_code=201)
def add_coin(title: str = Form(min_length=2, max_length=100), country: str = Form(min_length=2, max_length=60),
             year: int | None = Form(None), obverse: UploadFile = File(), reverse: UploadFile = File(),
             user=Depends(require_user), db=Depends(get_db)):
    images = {"obverse": clean_photo(obverse), "reverse": clean_photo(reverse)}
    cur = db.execute("INSERT INTO coins(owner_id,title,country,year) VALUES(?,?,?,?)", (user["id"], title, country, year))
    for side, img in images.items():
        img.save(PHOTOS / f"{cur.lastrowid}_{side}.jpg", "JPEG", quality=90)
    return {"id": cur.lastrowid}

@app.get("/api/users")
def users(db=Depends(get_db)):
    return [dict(r) for r in db.execute("""SELECT username, COUNT(c.id) AS coins FROM users u
        LEFT JOIN coins c ON c.owner_id=u.id AND c.status='approved' GROUP BY u.id ORDER BY username""")]

@app.get("/api/users/{username}")
def user_coins(username: str, db=Depends(get_db)):
    if not db.execute("SELECT 1 FROM users WHERE username=?", (username,)).fetchone():
        raise HTTPException(404, "Нет такого коллекционера")
    return [dict(r) for r in db.execute(SELECT + "WHERE u.username=? AND status='approved'", (username,))]

@app.get("/api/moderation")
def queue(_=Depends(require_moderator), db=Depends(get_db)):
    return [dict(r) for r in db.execute(SELECT + "WHERE status='pending' ORDER BY c.id")]

@app.post("/api/moderation/{coin_id}")
def decide(coin_id: int, status: str = Form(), reason: str = Form(""), _=Depends(require_moderator), db=Depends(get_db)):
    if status not in ("approved", "rejected", "revision"):
        raise HTTPException(400, "Неизвестное решение")
    if status != "approved" and not reason.strip():
        raise HTTPException(400, "Укажите причину")
    db.execute("UPDATE coins SET status=?, reason=? WHERE id=? AND status='pending'",
               (status, "" if status == "approved" else reason.strip(), coin_id))
