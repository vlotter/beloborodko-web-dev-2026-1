const form = document.querySelector("#order-form");
const timeField = form.elements.delivery_time;

function syncTime() {
    const byTime = form.elements.delivery_type.value === "by_time";
    timeField.disabled = !byTime;
    timeField.required = byTime;
    timeField.setCustomValidity("");
}

function checkTime() {
    if (timeField.disabled || !timeField.value || !selection) {
        return;
    }
    const now = new Date().toLocaleTimeString("ru-RU", {
        timeZone: "Europe/Moscow",
        hour: "2-digit",
        minute: "2-digit"
    });
    timeField.setCustomValidity(timeField.value < now ?
        "Укажите время не раньше текущего по Москве." : "");
}

form.addEventListener("change", event => {
    if (event.target.name === "delivery_type") {
        syncTime();
    }
});
timeField.addEventListener("input", () => timeField.setCustomValidity(""));
form.addEventListener("reset", () => {
    if (!selection) {
        selected.clear();
        saveOrder();
    }
    queueMicrotask(syncTime);
});
syncTime();

async function sendOrder() {
    const payload = Object.fromEntries(new FormData(form));
    payload.subscribe = Number(form.elements.subscribe.checked);
    for (const dish of currentDishes()) {
        const field = dish.category.replace("-", "_") + "_id";
        payload[field] = dish.id;
    }
    const submit = form.querySelector("[type=submit]");
    submit.disabled = true;
    form.setAttribute("aria-busy", "true");
    const snapshot = localStorage.getItem(storageKey);
    try {
        const result = await apiRequest("/orders", "POST", payload);
        if (snapshot === localStorage.getItem(storageKey)) {
            selected.clear();
            saveOrder();
        }
        form.reset();
        notify("Заказ № " + result.id + " оформлен. Спасибо!");
    } catch (error) {
        notify("Не удалось оформить заказ. " + error.message);
    } finally {
        submit.disabled = false;
        form.removeAttribute("aria-busy");
    }
}

form.addEventListener("submit", event => {
    if (Number(lab) >= 6) {
        const error = comboError(currentDishes());
        if (error) {
            event.preventDefault();
            notify(error);
            return;
        }
    }
    checkTime();
    if (!form.reportValidity()) {
        event.preventDefault();
        return;
    }
    if (selection) {
        event.preventDefault();
        if (!form.hasAttribute("aria-busy")) {
            sendOrder();
        }
    }
});

// Сначала проверяем состав, затем стандартные ограничения полей.
form.noValidate = true;
