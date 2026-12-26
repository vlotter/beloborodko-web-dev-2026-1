const form = document.querySelector("#order-form");
const timeField = form.elements.delivery_time;

function syncForm() {
    timeField.required = form.elements.delivery_type.value === "by_time";
    timeField.disabled = !timeField.required;
    for (const section of document.querySelectorAll("main section")) {
        const selected = form.elements[section.id].value;
        for (const card of section.querySelectorAll(".dish")) {
            const active = selected === card.dataset.dish;
            card.classList.toggle("selected", active);
            const button = card.querySelector("button");
            button.textContent = active ? "Добавлено ✓" : "Добавить";
            button.setAttribute("aria-pressed", String(active));
        }
    }
}

document.querySelector("main").addEventListener("click", event => {
    const card = event.target.closest(".dish");
    if (card) {
        const field = form.elements[card.closest("section").id];
        field.value = card.dataset.dish;
        syncForm();
    }
});
form.addEventListener("change", syncForm);
form.addEventListener("reset", () => queueMicrotask(syncForm));
syncForm();
