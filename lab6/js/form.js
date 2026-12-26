const form = document.querySelector("#order-form");
const timeField = form.elements.delivery_time;

function syncTime() {
    const byTime = form.elements.delivery_type.value === "by_time";
    timeField.disabled = !byTime;
    timeField.required = byTime;
    timeField.setCustomValidity("");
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


// Сначала проверяем состав, затем ограничения полей.
form.noValidate = true;
form.addEventListener("submit", event => {
    const error = comboError(currentDishes());
    if (error) {
        event.preventDefault();
        notify(error);
    } else if (!form.reportValidity()) {
        event.preventDefault();
    }
});
