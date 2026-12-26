// На локальном сервере работает Python API, на Pages — учебный эмулятор.
const staticHost = location.hostname.endsWith(".github.io");
const apiBase = new URL("../labs/api/", location.href);

async function readJson(url, options) {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || data.error) {
        const message = data?.error || "Не удалось получить ответ сервера.";
        throw new Error(message);
    }
    return data;
}

async function loadDishes() {
    if (location.protocol === "file:") {
        throw new Error("Запустите сайт через start.cmd или python server.py.");
    }
    const source = staticHost ? "../assets/dishes.json" :
        new URL("dishes", apiBase);
    const dishes = await readJson(source);
    if (!Array.isArray(dishes) || !dishes.length) {
        throw new Error("Сейчас меню недоступно. Обновите страницу.");
    }
    return dishes;
}
