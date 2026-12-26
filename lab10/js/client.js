// Идентификатор демопользователя не содержит сведений о заказчике.
function tabKey() {
    let key = sessionStorage.getItem("lunchbox-user");
    if (!key) {
        key = crypto.randomUUID();
        sessionStorage.setItem("lunchbox-user", key);
    }
    return key;
}

function getDemoKey() {
    if (!window.indexedDB) {
        return Promise.resolve(tabKey());
    }
    return new Promise((resolve, reject) => {
        const name = "lunchbox-user:" + apiBase.pathname;
        const request = indexedDB.open(name, 1);
        request.onerror = () => reject(request.error);
        request.onupgradeneeded = () => {
            request.result.createObjectStore("users");
        };
        request.onsuccess = () => {
            const db = request.result;
            const tx = db.transaction("users", "readwrite");
            const store = tx.objectStore("users");
            const read = store.get("current");
            let key;
            read.onsuccess = () => {
                key = read.result || crypto.randomUUID();
                if (!read.result) {
                    store.put(key, "current");
                }
            };
            tx.oncomplete = () => resolve(key);
            tx.onabort = () => reject(tx.error);
            db.close();
        };
    }).catch(tabKey);
}

async function prepareDemo() {
    const worker = navigator.serviceWorker;
    if (!worker) {
        throw new Error("Для демоверсии требуется поддержка Service Worker.");
    }
    await worker.register("../sw.js");
    await worker.ready;
    if (!worker.controller) {
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                reject(new Error("Обновите страницу для запуска демоверсии."));
            }, 5000);
            worker.addEventListener("controllerchange", () => {
                clearTimeout(timer);
                resolve();
            }, {once: true});
        });
    }
}

async function apiRequest(path, method = "GET", data) {
    if (staticHost) {
        await prepareDemo();
    }
    const url = new URL(path.slice(1), apiBase);
    url.searchParams.set("api_key", await getDemoKey());
    const options = {method};
    if (data) {
        options.headers = {"Content-Type": "application/json"};
        options.body = JSON.stringify(data);
    }
    return readJson(url, options);
}
