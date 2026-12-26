for (const filters of document.querySelectorAll(".filters")) {
    filters.addEventListener("click", event => {
        const button = event.target.closest("button[data-kind]");
        if (!button) {
            return;
        }
        const reset = button.classList.contains("active");
        for (const filter of filters.querySelectorAll("button")) {
            const active = !reset && filter === button;
            filter.classList.toggle("active", active);
            filter.setAttribute("aria-pressed", String(active));
        }
        const group = filters.closest("section");
        for (const card of group.querySelectorAll(".dish")) {
            card.hidden = !reset && card.dataset.kind !== button.dataset.kind;
        }
    });
}
