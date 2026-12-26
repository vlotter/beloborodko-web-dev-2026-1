"""Учебный сервер ЛанчБокс. Запуск из корня проекта: python server.py."""

import argparse
from contextlib import closing
from datetime import datetime, timedelta, timezone
from email import policy
from email.parser import BytesParser
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
from pathlib import Path
import re
import sqlite3
from urllib.parse import parse_qs, unquote, urlsplit


ROOT = Path(__file__).resolve().parent
MOSCOW = timezone(timedelta(hours=3))
AUTH_MESSAGE = (
    "Для получения доступа к API необходимо пройти процедуру авторизации. "
    "Для этого нужно передать в запросе персональный API Key."
)
CATEGORIES = ("soup", "main_course", "salad", "drink", "dessert")
TEXT = ("full_name", "email", "phone", "delivery_address", "delivery_type")
EDITABLE = {*TEXT, "delivery_time", "comment", "subscribe"}
DISH_KEYS = {name + "_id" for name in CATEGORIES}
PUBLIC = {".html", ".css", ".js", ".json", ".svg", ".jpg", ".jpeg", ".png",
          ".webp", ".ico", ".woff", ".woff2", ".avif", ".ttf"}
LAB = r"lab(?:[1-9]|10)"
ROUTE = re.compile(rf"/(?:{LAB}/)?labs/api/(dishes|orders)(?:/(\d{{1,12}}))?/?")


class Problem(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def now():
    return datetime.now(MOSCOW)


def validate(data, dishes):
    """Проверяем и нормализуем весь заказ, в том числе после частичного PUT."""
    for field in (*TEXT, "comment"):
        value = data.get(field, "")
        if not isinstance(value, str) or len(value) > 2000:
            raise Problem(400, f"Проверьте поле {field}.")
        data[field] = value.strip()
        if not data[field] and field != "comment":
            raise Problem(400, f"Заполните поле {field}.")
    if not re.fullmatch(r"[^\s@]+@[^\s@]+", data["email"]):
        raise Problem(400, "Проверьте адрес электронной почты.")
    subscribe = data.get("subscribe", 0)
    if subscribe not in (0, 1, "0", "1"):
        raise Problem(400, "Для подписки допустимы только 0 и 1.")
    data["subscribe"] = int(subscribe)

    if data["delivery_type"] == "now":
        data["delivery_time"] = None
    elif data["delivery_type"] == "by_time":
        t = data.get("delivery_time")
        if not isinstance(t, str) or not re.fullmatch(r"[0-2]\d:[0-5][05]", t):
            raise Problem(400, "Укажите время в формате ЧЧ:ММ с шагом 5 минут.")
        if not "07:00" <= t <= "23:00" or t < now().strftime("%H:%M"):
            raise Problem(400, "Время доставки должно быть с 07:00 до 23:00 "
                               "и не раньше текущего времени в Москве.")
    else:
        raise Problem(400, "Укажите вариант доставки now или by_time.")

    for category in CATEGORIES:
        field = category + "_id"
        value = data.get(field)
        if value in (None, ""):
            data[field] = None
            continue
        if not re.fullmatch(r"[1-9][0-9]{0,11}", str(value)):
            raise Problem(400, f"Некорректный идентификатор {field}.")
        dish = dishes.get(int(value))
        if not dish or dish["category"].replace("-", "_") != category:
            raise Problem(400, f"Проверьте блюдо в поле {field}.")
        data[field] = int(value)

    # Все пять вариантов содержат напиток и либо главное, либо суп с салатом.
    if not data["drink_id"]:
        raise Problem(400, "Выберите напиток.")
    if not data["main_course_id"] and not (data["soup_id"] and data["salad_id"]):
        raise Problem(400, "Выберите главное блюдо или суп с салатом.")
    return data


def parse_form(content_type, content):
    media = content_type.split(";")[0].strip().lower()
    if media == "application/json":
        data = json.loads(content.decode("utf-8"))
        if isinstance(data, dict):
            return data
        raise Problem(400, "Ожидается JSON-объект.")
    if media == "multipart/form-data":
        header = f"Content-Type: {content_type}\r\n\r\n".encode("ascii")
        msg = BytesParser(policy=policy.default).parsebytes(header + content)
        if not msg.is_multipart():
            raise Problem(400, "Некорректная форма.")
        fields = {}
        for part in msg.iter_parts():
            key = part.get_param("name", header="Content-Disposition")
            if not key or part.get_filename() is not None or key in fields:
                raise Problem(400, "Ожидаются только именованные текстовые поля.")
            fields[key] = part.get_payload(decode=True).decode("utf-8")
        return fields
    raise Problem(415, "Используйте application/json или multipart/form-data.")


def init_database(path):
    with closing(sqlite3.connect(path)) as db, db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY, digest TEXT NOT NULL UNIQUE
            );
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL, payload TEXT NOT NULL
            );
        """)


def order_action(db, method, key, order_id, fields, dishes):
    if fields.keys() - (EDITABLE | DISH_KEYS):
        raise Problem(400, "В запросе есть неизвестное или защищённое поле.")
    # Одна транзакция на проверку лимита и создание заказа.
    db.execute("BEGIN IMMEDIATE")
    digest = sha256(key.encode()).hexdigest()
    row = db.execute("SELECT id FROM users WHERE digest=?", (digest,)).fetchone()
    if row:
        student = row[0]
    elif method == "POST":
        student = db.execute("INSERT INTO users(digest) VALUES(?)",
                             (digest,)).lastrowid
    else:
        student = -1

    query = "SELECT id, payload FROM orders WHERE student_id=? "
    stamp = now().isoformat(timespec="milliseconds")
    if method == "POST":
        count = db.execute("SELECT count(*) FROM orders WHERE student_id=?",
                           (student,)).fetchone()[0]
        if count >= 10:
            raise Problem(409, "Можно хранить не больше 10 заказов.")
        order = validate(fields, dishes)
        order.update(created_at=stamp, updated_at=stamp, student_id=student)
        order_id = db.execute("INSERT INTO orders(student_id,payload) "
                              "VALUES(?,?)", (student, json.dumps(order))).lastrowid
        return dict(order, id=order_id)
    if order_id is None:
        rows = db.execute(query + "ORDER BY id DESC", (student,))
        return [dict(json.loads(body), id=oid) for oid, body in rows]

    row = db.execute(query + "AND id=?", (student, order_id)).fetchone()
    if not row:
        raise Problem(404, "Заказ не найден.")
    order = json.loads(row[1])
    if method == "DELETE":
        db.execute("DELETE FROM orders WHERE student_id=? AND id=?",
                   (student, order_id))
    if method == "PUT":
        order.update(fields)
        validate(order, dishes)
        order["updated_at"] = stamp
        db.execute("UPDATE orders SET payload=? WHERE student_id=? AND id=?",
                   (json.dumps(order), student, order_id))
    return dict(order, id=order_id)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        # Строка запроса может содержать api_key.
        pass

    def send_data(self, data, status=200, mime="application/json; charset=utf-8"):
        if not isinstance(data, bytes):
            data = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def serve_file(self, path):
        if path == "/":
            path = "/index.html"
        if re.fullmatch(rf"/{LAB}", path):
            self.send_response(301)
            self.send_header("Location", path + "/")
            self.end_headers()
            return
        if re.fullmatch(rf"/{LAB}/", path):
            path += "index.html"
        if path.startswith("/images/"):
            image = self.server.images.get(path.removeprefix("/images/"))
            if not image:
                raise Problem(404, "Изображение не найдено.")
            path = image
        parts = path.strip("/").split("/")
        if (any(not part or part.startswith(".") for part in parts)
                or any(c in path for c in ("\\", ":", "\x00"))
                or not (path in ("/index.html", "/api.json", "/favicon.svg", "/sw.js")
                        or re.match(rf"/(?:assets|{LAB})/", path))):
            raise Problem(404, "Страница не найдена.")
        target = self.server.root.joinpath(*parts).resolve()
        if (not target.is_relative_to(self.server.root)
                or target.suffix.lower() not in PUBLIC or not target.is_file()):
            raise Problem(404, "Файл не найден.")
        mime = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if target.suffix == ".js":
            mime = "text/javascript"
        self.send_data(target.read_bytes(), mime=mime)

    def dispatch(self):
        url = urlsplit(self.path)
        path = unquote(url.path)
        method = "GET" if self.command == "HEAD" else self.command
        match = ROUTE.fullmatch(path)
        if not match:
            if method != "GET":
                raise Problem(405, "Метод недоступен.")
            if path == "/health":
                return self.send_data({"status": "ok"})
            return self.serve_file(path)

        group, raw_id = match.groups()
        item_id = int(raw_id) if raw_id else None
        if group == "dishes":
            if method != "GET":
                raise Problem(405, "Меню доступно только для чтения.")
            if item_id is None:
                return self.send_data(list(self.server.dishes.values()))
            if item_id not in self.server.dishes:
                raise Problem(404, "Блюдо не найдено.")
            return self.send_data(self.server.dishes[item_id])

        keys = parse_qs(url.query, keep_blank_values=True).get("api_key", [])
        if len(keys) != 1 or not keys[0].strip():
            raise Problem(401, AUTH_MESSAGE)
        if self.server.key and keys[0] != self.server.key:
            raise Problem(403, "Неверный ключ.")
        valid = {"GET", "POST"} if item_id is None else {"GET", "PUT", "DELETE"}
        if method not in valid:
            raise Problem(405, "Метод недоступен для этого адреса.")
        fields = {}
        if method in {"POST", "PUT"}:
            size = int(self.headers.get("Content-Length", "0"))
            if size < 1 or size > 65536:
                raise Problem(400, "Проверьте размер данных.")
            fields = parse_form(self.headers.get("Content-Type", ""),
                                self.rfile.read(size))
        with closing(sqlite3.connect(self.server.db)) as db, db:
            result = order_action(db, method, keys[0], item_id, fields,
                                  self.server.dishes)
        self.send_data(result, 201 if method == "POST" else 200)

    def handle_request(self):
        try:
            self.dispatch()
        except Problem as exc:
            self.send_data({"error": str(exc)}, exc.status)
        except (ValueError, RecursionError):
            self.send_data({"error": "Не удалось разобрать запрос."}, 400)
        except ConnectionError:
            pass
        except (OSError, sqlite3.Error):
            self.send_data({"error": "Ошибка доступа к данным сервера."}, 500)

    do_GET = do_HEAD = do_POST = do_PUT = do_DELETE = handle_request


def create_server(root, data_dir, port=8000, key=None):
    root = Path(root).resolve()
    data_dir = Path(data_dir).resolve()
    if data_dir.is_relative_to(root):
        raise ValueError("Храните базу данных вне каталога сайта.")
    dishes = json.loads((root / "assets/dishes.json").read_text(encoding="utf-8-sig"))
    data_dir.mkdir(parents=True, mode=0o700, exist_ok=True)
    db = data_dir / "orders.sqlite3"
    init_database(db)
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.root, server.db, server.key = root, db, key
    server.dishes = {int(d["id"]): d for d in dishes}
    server.images = {}
    for dish in dishes:
        image = dish["image"].removeprefix("../").lstrip("/")
        name = image.removeprefix("assets/menu/")
        stem = name.rsplit(".", 1)[0]
        group = dish["category"].replace("-", "_") + "s"
        aliases = {stem, Path(stem).name, dish["keyword"],
                   group + "/" + Path(stem).name, group + "/" + dish["keyword"]}
        if dish["category"] == "soup" and "гаспачо" in dish["name"].lower():
            aliases.add("soups/gazpacho")
        for alias in aliases:
            server.images[alias] = "/" + image
            server.images[alias + Path(name).suffix] = "/" + image
    return server


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000, help="Порт HTTP")
    parser.add_argument("--key", help="Принимать только указанный учебный ключ")
    parser.add_argument("--data-dir", type=Path,
                        default=Path.home() / ".foodconstruct-labs",
                        help="Каталог базы заказов вне сайта")
    args = parser.parse_args()
    with create_server(ROOT, args.data_dir, args.port, args.key) as app:
        print(f"ЛанчБокс: http://127.0.0.1:{app.server_port}/", flush=True)
        print("Используйте только учебные данные. Остановка — Ctrl+C.", flush=True)
        try:
            app.serve_forever()
        except KeyboardInterrupt:
            pass
