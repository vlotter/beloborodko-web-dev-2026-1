const orderForm = document.querySelector("#order-form");
const selection = document.querySelector("#selection");
const summary = document.querySelector("#summary");
const lab = document.body.dataset.lab;
const selected = new Map();

function currentDishes() {
    return Array.from(selected.values());
}

function orderCost() {
    return currentDishes().reduce((sum, dish) => sum + dish.price, 0);
}

function renderCards() {
    for (const card of document.querySelectorAll(".dish")) {
        const dish = selected.get(card.closest("section").id);
        const active = dish?.keyword === card.dataset.dish;
        card.classList.toggle("selected", active);
        const button = card.querySelector("button");
        button.setAttribute("aria-pressed", String(active));
        button.textContent = active ? "Добавлено ✓" : "Добавить";
    }
}

function renderSummary() {
    const empty = selected.size === 0;
    summary.hidden = empty && !selection;
    document.querySelector("#no-dishes").hidden = !empty || Boolean(selection);
    for (const line of summary.querySelectorAll("[data-group]")) {
        const dish = selected.get(line.dataset.group);
        const info = line.querySelector("span");
        info.textContent = dish ? dish.name : line.dataset.placeholder;
        line.querySelector("b").textContent = dish ? dish.price + " ₽" : "";
        if (!selection) {
            const input = line.querySelector("input");
            input.value = dish?.keyword || "";
            input.disabled = !dish;
        }
    }
}

function renderOrder() {
    renderCards();
    document.querySelector("#total").textContent = orderCost() + " ₽";
    renderSummary();
}

function saveOrder() {
    renderOrder();
}

function listenForSelection(dishes) {
    document.querySelector("main").addEventListener("click", event => {
        const card = event.target.closest(".dish");
        if (!card) {
            return;
        }
        const dish = dishes.find(item => item.keyword === card.dataset.dish);
        if (!dish) {
            return;
        }
        if (selection || selected.get(dish.category) === dish) {
            selected.delete(dish.category);
        } else {
            selected.set(dish.category, dish);
        }
        saveOrder();
    });
    renderOrder();
}

async function initMenu() {
    const status = document.querySelector("#menu-status");
    try {
        const dishes = await loadDishes();
        if (!selection) {
            displayDishes(dishes);
        }
        listenForSelection(dishes);
        status.hidden = true;
    } catch (error) {
        status.textContent = "Не удалось загрузить меню. " + error.message;
        status.hidden = false;
    }
}

initMenu();
