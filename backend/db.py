import hashlib, os, sqlite3
from pathlib import Path
from PIL import Image, ImageDraw

DATA = Path(__file__).parent / "data"
PHOTOS = DATA / "photos"

def connect():
    con = sqlite3.connect(DATA / "coins.db", check_same_thread=False)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys=ON")
    return con

def get_db():
    con = connect()
    try:
        with con:
            yield con
    finally:
        con.close()

def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return salt.hex() + ":" + digest.hex()

def draw_coin(path: Path, color: str, text: str):
    img = Image.new("RGB", (1000, 1000), "#e9e4d6")
    d = ImageDraw.Draw(img)
    d.ellipse((40, 40, 960, 960), fill=color, outline="#4a3b22", width=14)
    d.ellipse((110, 110, 890, 890), outline="#4a3b22", width=8)
    d.text((500, 500), text, fill="#2b2112", anchor="mm", font_size=230)
    img.save(path, "JPEG")

def init():
    PHOTOS.mkdir(parents=True, exist_ok=True)
    con = connect()
    con.executescript("""
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT, role TEXT DEFAULT 'user');
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER REFERENCES users ON DELETE CASCADE);
    CREATE TABLE IF NOT EXISTS coins(id INTEGER PRIMARY KEY, owner_id INTEGER REFERENCES users, title TEXT, country TEXT,
      year INTEGER, status TEXT DEFAULT 'pending', reason TEXT DEFAULT '');
    """)
    if not con.execute("SELECT 1 FROM users").fetchone():  # демо-данные
        con.execute("INSERT INTO users VALUES(1,'moderator',?,'moderator')", (hash_password("moderator123"),))
        con.execute("INSERT INTO users VALUES(2,'anna',?,'user')", (hash_password("anna12345"),))
        demo = [("1 рубль", "Россия", 1897, "#c9ccd1", "1", "approved"),
                ("5 марок", "Финляндия", 1952, "#c08a4e", "5", "approved"),
                ("2 кроны", "Швеция", 1938, "#b9bec4", "2", "approved"),
                ("10 пенни", "Финляндия", 1919, "#b87046", "10", "pending")]
        for i, (title, country, year, color, text, status) in enumerate(demo, 1):
            con.execute("INSERT INTO coins(id,owner_id,title,country,year,status) VALUES(?,2,?,?,?,?)",
                        (i, title, country, year, status))
            draw_coin(PHOTOS / f"{i}_obverse.jpg", color, text)
            draw_coin(PHOTOS / f"{i}_reverse.jpg", color, str(year))
    con.commit()
    con.close()
