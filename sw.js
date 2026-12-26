// Учебный API для статического хостинга. Заказы остаются в этом браузере.
const scope = new URL(self.registration.scope);
const categories = ["soup", "main_course", "salad", "drink", "dessert"];
const required = [
    "full_name", "email", "phone", "delivery_address", "delivery_type"
];
const allowed = new Set([
    ...required, "comment", "subscribe", "delivery_time",
    ...categories.map(category => category + "_id")
]);

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => {
    event.waitUntil(self.clients.claim());
});

class Problem extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store"
        }
    });
}

async function ownerOf(key) {
    const bytes = new TextEncoder().encode(key);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), byte => {
        return byte.toString(16).padStart(2, "0");
    }).join("");
}

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("lunchbox:" + scope.pathname, 1);
        request.onupgradeneeded = () => {
            const store = request.result.createObjectStore("orders", {
                keyPath: "id", autoIncrement: true
            });
            store.createIndex("owner", "owner");
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function checkDelivery(order) {
    if (order.delivery_type === "now") {
        order.delivery_time = null;
        return;
    }
    if (order.delivery_type !== "by_time") {
        throw new Problem(400, "Выберите способ доставки.");
    }
    const time = order.delivery_time;
    const now = new Date().toLocaleTimeString("ru-RU", {
        timeZone: "Europe/Moscow", hour: "2-digit", minute: "2-digit"
    });
    if (typeof time !== "string" || !/^\d\d:[0-5][05]$/.test(time)) {
        throw new Problem(400, "Укажите время с шагом 5 минут.");
    }
    if (time < "07:00" || time > "23:00" || time < now) {
        throw new Problem(400, "Выберите время с 07:00 до 23:00 " +
            "и не раньше текущего времени в Москве.");
    }
}

function checkDishes(order, menu) {
    for (const category of categories) {
        const field = category + "_id";
        const value = order[field];
        if (value == null || value === "") {
            order[field] = null;
            continue;
        }
        const dish = menu.find(item => String(item.id) === String(value));
        if (!dish || dish.category.replace("-", "_") !== category ||
            !["string", "number"].includes(typeof value)) {
            throw new Problem(400, "Проверьте блюдо в поле " + field + ".");
        }
        order[field] = Number(value);
    }
    if (!order.drink_id) {
        throw new Problem(400, "Выберите напиток.");
    }
    if (!order.main_course_id && !(order.soup_id && order.salad_id)) {
        throw new Problem(400, "Выберите главное блюдо или суп с салатом.");
    }
}

function validate(order, menu) {
    for (const field of [...required, "comment"]) {
        const text = order[field] ?? "";
        if (typeof text !== "string" || text.length > 2000 ||
            (!text.trim() && field !== "comment")) {
            throw new Problem(400, "Проверьте поле " + field + ".");
        }
        order[field] = text.trim();
    }
    if (!/^[^\s@]+@[^\s@]+$/.test(order.email)) {
        throw new Problem(400, "Проверьте адрес электронной почты.");
    }
    const value = order.subscribe ?? 0;
    if (![0, 1, "0", "1"].includes(value)) {
        throw new Problem(400, "Для подписки допустимы только 0 и 1.");
    }
    order.subscribe = Number(value);
    checkDelivery(order);
    checkDishes(order, menu);
}

function publicOrder(record) {
    return {...record.data, id: record.id};
}

function processOrders(store, records, params, done) {
    const {method, owner, id, fields, menu} = params;
    const stamp = new Date().toISOString();
    if (method === "POST") {
        if (records.length >= 10) {
            throw new Problem(409, "Можно хранить не больше 10 заказов.");
        }
        validate(fields, menu);
        fields.created_at = stamp;
        fields.updated_at = stamp;
        fields.student_id = parseInt(owner.slice(0, 12), 16);
        const insert = store.add({owner, data: fields});
        insert.onsuccess = () => done({...fields, id: insert.result});
        return;
    }
    if (id === null) {
        done(records.reverse().map(publicOrder));
        return;
    }
    const record = records.find(item => item.id === id);
    if (!record) {
        throw new Problem(404, "Заказ не найден.");
    }
    if (method === "PUT") {
        Object.assign(record.data, fields);
        validate(record.data, menu);
        record.data.updated_at = stamp;
        store.put(record);
    } else if (method === "DELETE") {
        store.delete(id);
    }
    done(publicOrder(record));
}

// Получение списка и изменение заказа проходят в одной транзакции.
function transaction(db, params) {
    return new Promise((resolve, reject) => {
        const mode = params.method === "GET" ? "readonly" : "readwrite";
        const tx = db.transaction("orders", mode);
        const store = tx.objectStore("orders");
        const query = store.index("owner").getAll(params.owner);
        let result;
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(tx.error);
        query.onsuccess = () => {
            try {
                processOrders(store, query.result, params, data => {
                    result = data;
                });
            } catch (error) {
                reject(error);
                tx.abort();
            }
        };
    });
}

async function readFields(request) {
    const type = request.headers.get("Content-Type") || "";
    if (type.split(";")[0].trim().toLowerCase() !== "application/json") {
        throw new Problem(415, "Используйте application/json.");
    }
    let data;
    try {
        data = await request.json();
    } catch {
        throw new Problem(400, "Не удалось разобрать запрос.");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Problem(400, "Ожидается JSON-объект.");
    }
    if (Object.keys(data).some(key => !allowed.has(key))) {
        throw new Problem(400, "Неизвестное или защищённое поле.");
    }
    return data;
}

async function handleOrder(request, url, id) {
    try {
        const keys = url.searchParams.getAll("api_key");
        if (keys.length !== 1 || !keys[0].trim()) {
            throw new Problem(401, "Для получения доступа к API необходимо " +
                "пройти процедуру авторизации. Для этого нужно передать " +
                "в запросе персональный API Key.");
        }
        const method = request.method;
        const valid = id === null ? ["GET", "POST"] : ["GET", "PUT", "DELETE"];
        if (!valid.includes(method)) {
            throw new Problem(405, "Метод недоступен для этого адреса.");
        }
        const params = {owner: await ownerOf(keys[0]), method, id};
        if (method === "POST" || method === "PUT") {
            params.fields = await readFields(request);
            const response = await fetch(new URL("assets/dishes.json", scope));
            if (!response.ok) {
                throw new Problem(503, "Меню временно недоступно.");
            }
            params.menu = await response.json();
        }
        const db = await openDatabase();
        try {
            const result = await transaction(db, params);
            return json(result, method === "POST" ? 201 : 200);
        } finally {
            db.close();
        }
    } catch (error) {
        if (error instanceof Problem) {
            return json({error: error.message}, error.status);
        }
        return json({error: "Ошибка доступа к локальным данным."}, 500);
    }
}

self.addEventListener("fetch", event => {
    const url = new URL(event.request.url);
    if (url.origin !== scope.origin ||
        !url.pathname.startsWith(scope.pathname)) {
        return;
    }
    const path = url.pathname.slice(scope.pathname.length);
    const match = /^labs\/api\/orders(?:\/(\d{1,12}))?\/?$/.exec(path);
    if (match) {
        const id = match[1] ? Number(match[1]) : null;
        event.respondWith(handleOrder(event.request, url, id));
    }
});
