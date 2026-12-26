"""Автономные проверки API. Сервер запускается только на адресе 127.0.0.1."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from http.client import HTTPConnection
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import unittest
from unittest.mock import patch

import server


ORDER = {
    "full_name": "Учебный заказ", "email": "demo@example.org",
    "phone": "+7 000 000-00-00", "delivery_address": "Тестовая улица, 1",
    "delivery_type": "now", "drink_id": 4, "main_course_id": 2,
}
ORDERS = "/labs/api/orders"


class TestAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = TemporaryDirectory(dir=Path.cwd())
        cls.addClassCleanup(cls.temp.cleanup)
        cls.folder = Path(cls.temp.name)
        cls.root = cls.folder / "site"
        for section in ("lab1", "lab10", "assets/menu", ".git", "lab1/.git"):
            (cls.root / section).mkdir(parents=True)
        for file in ("index.html", "lab1/index.html", "lab10/index.html",
                     "sw.js", "lab1/.git/hidden.html", ".git/hidden.html"):
            (cls.root / file).write_bytes(b"example")
        (cls.root / "assets/menu/gazpacho.jpg").write_bytes(b"image")
        categories = ("soup", "main-course", "salad", "drink", "dessert")
        dishes = [
            {"id": i, "name": kind, "category": kind, "keyword": kind,
             "image": "../assets/menu/" + ("gazpacho" if i == 1 else kind) + ".jpg"}
            for i, kind in enumerate(categories, 1)
        ]
        (cls.root / "assets/dishes.json").write_text(json.dumps(dishes), "utf-8")
        cls.app = server.create_server(cls.root, cls.folder / "data", port=0)
        cls.thread = Thread(target=cls.app.serve_forever, daemon=True)
        cls.thread.start()
        cls.addClassCleanup(cls.app.server_close)
        cls.addClassCleanup(cls.thread.join)
        cls.addClassCleanup(cls.app.shutdown)

    def call(self, path, method="GET", body=None, key=None, status=200, ct=None):
        if key is not None:
            path += "?api_key=" + key
        headers = {}
        if body is not None:
            if ct is None:
                body = json.dumps(body, ensure_ascii=False).encode("utf-8")
                ct = "application/json"
            headers["Content-Type"] = ct
        conn = HTTPConnection(*self.app.server_address, timeout=10)
        try:
            conn.request(method, path, body=body, headers=headers)
            response = conn.getresponse()
            raw = response.read()
            self.assertEqual(response.status, status, raw)
            if method == "HEAD" or "json" not in response.getheader("Content-Type", ""):
                return raw
            data = json.loads(raw)
            if status >= 400:
                self.assertTrue(data["error"])
            return data
        finally:
            conn.close()

    def test_static_and_health(self):
        self.assertEqual(self.call("/health"), {"status": "ok"})
        for url in ("/", "/lab1/", "/lab10/index.html", "/sw.js"):
            self.assertEqual(self.call(url), b"example")
        self.call("/lab1", status=301)
        self.assertEqual(self.call("/index.html", "HEAD"), b"")
        for path in ("/.git/hidden.html", "/lab1/.git/hidden.html", "/assets/",
                     "/lab1/../.git/hidden.html", "/lab1/%2e%2e/index.html",
                     "/assets/%5c..%5cindex.html", "/server.py", "/lab11/",
                     "/assets/menu", "/data/orders.sqlite3", "/assets/%00.html"):
            self.call(path, status=404)

    def test_dishes(self):
        self.assertEqual(len(self.call("/labs/api/dishes")), 5)
        self.assertEqual(self.call("/lab7/labs/api/dishes/3")["category"], "salad")
        self.call("/labs/api/dishes/44", status=404)
        self.call("/labs/api/dishes", "POST", ORDER, status=405)
        for path in ("/images/soups/gazpacho", "/images/gazpacho.jpg"):
            self.assertEqual(self.call(path), b"image")
        self.call("/images/missing", status=404)

    def test_authentication(self):
        for key in (None, "", "%20"):
            self.call(ORDERS, key=key, status=401)
        with patch.object(self.app, "key", "example"):
            self.call(ORDERS, key="wrong", status=403)
            self.assertEqual(self.call(ORDERS, key="example"), [])

    def test_lifecycle(self):
        first = self.call(ORDERS, "POST", ORDER, "alpha", 201)
        second = self.call(ORDERS, "POST", ORDER, "alpha", 201)
        self.assertEqual(self.call(ORDERS, key="alpha"), [second, first])
        self.assertEqual(self.call(ORDERS, key="beta"), [])
        url = f"{ORDERS}/{first['id']}"
        self.assertEqual(self.call(url, key="alpha"), first)
        for method in ("GET", "PUT", "DELETE"):
            self.call(url, method, {} if method == "PUT" else None, "beta", 404)
        update = self.call(url, "PUT", {"comment": "Без соли"}, "alpha")
        self.assertEqual(update["full_name"], first["full_name"])
        self.assertEqual(update["comment"], "Без соли")
        self.call(url, "PUT", {"drink_id": None}, "alpha", 400)
        self.assertEqual(self.call(url, key="alpha"), update)
        self.assertEqual(self.call(url, "DELETE", key="alpha"), update)
        self.call(url, key="alpha", status=404)
        self.assertEqual(self.call(ORDERS, key="alpha"), [second])

    def test_form_data(self):
        fields = dict(ORDER, subscribe=1, comment="Без лука")
        data = "".join(
            f'--test\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n'
            f"{value}\r\n" for name, value in fields.items()
        ) + "--test--\r\n"
        order = self.call(ORDERS, "POST", data.encode("utf-8"), "form", 201,
                          "multipart/form-data; boundary=test")
        for field, value in fields.items():
            self.assertEqual(order[field], value)

    def test_combos(self):
        keys = ["soup_id", "main_course_id", "salad_id", "drink_id", "dessert_id"]
        for mask in range(32):
            data = dict(ORDER)
            for bit, name in enumerate(keys):
                data[name] = bit + 1 if mask & (1 << bit) else None
            valid = mask & 15 in (15, 11, 13, 14, 10)
            self.call(ORDERS, "POST", data, "combo", 201 if valid else 400)
        self.assertEqual(len(self.call(ORDERS, key="combo")), 10)

    def test_delivery_time(self):
        for hour, t, code in (
            (6, "06:55", 400), (6, "07:00", 201), (11, "10:55", 400),
            (11, "11:00", 201), (11, "11:04", 400), (11, "11:05", 201),
            (11, "23:00", 201), (11, "23:05", 400), (11, None, 400)
        ):
            with patch("server.now", return_value=datetime(2026, 1, 1, hour)):
                data = dict(ORDER, delivery_type="by_time", delivery_time=t)
                self.call(ORDERS, "POST", data, "time", code)

    def test_invalid_data(self):
        for fields in ({"student_id": 7}, {"email": "invalid"}, {"phone": " "},
                       {"subscribe": 2}, {"drink_id": True}, {"drink_id": 2},
                       {"delivery_type": "never"}, {"dessert_id": 99}):
            self.call(ORDERS, "POST", dict(ORDER, **fields), "check", 400)
        self.call(ORDERS, "POST", b"broken", "check", 400, "application/json")
        self.call(ORDERS, "POST", b"broken", "check", 415, "text/plain")
        self.assertEqual(self.call(ORDERS, key="check"), [])

    def test_limit(self):
        def create(_):
            return self.call(ORDERS, "POST", ORDER, "limit", 201)

        with ThreadPoolExecutor(max_workers=4) as pool:
            created = list(pool.map(create, range(10)))
        self.call(ORDERS, "POST", ORDER, "limit", 409)
        self.assertEqual(len(self.call(ORDERS, key="limit")), 10)
        self.call(ORDERS, "POST", ORDER, "another", 201)
        self.call(f"{ORDERS}/{created[0]['id']}", "DELETE", key="limit")
        create(0)


if __name__ == "__main__":
    unittest.main()
