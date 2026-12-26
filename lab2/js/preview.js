// Статические карточки. Форма заказа появится в следующей работе.
document.querySelector("main").addEventListener("click", event => {
    const dish = event.target.closest(".dish");
    if (!dish) {
        return;
    }
    const active = dish.classList.contains("selected");
    for (const card of dish.parentElement.children) {
        const selected = card === dish && !active;
        card.classList.toggle("selected", selected);
        const button = card.querySelector("button");
        button.textContent = selected ? "Добавлено ✓" : "Добавить";
        button.setAttribute("aria-pressed", String(selected));
    }
});
