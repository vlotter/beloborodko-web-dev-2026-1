const orderForm = document.querySelector("#order-form");
const checkoutBar = document.querySelector("#checkout-bar");
const selection = document.querySelector("#selection");
const summary = document.querySelector("#summary");
const lab = document.body.dataset.lab;
const storageKey = "lunchbox-lab" + lab;
const selected = new Map();

function currentDishes() {
    return Array.from(selected.values());
}

function orderCost() {
    return currentDishes().reduce((sum, dish) => sum + dish.price, 0);
}

function renderCards() {
    if (selection) {
        const items = currentDishes();
        selection.replaceChildren(...items.map(dish => createCard(dish, true)));
        document.querySelector("#empty").hidden = items.length > 0;
        return;
    }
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

function renderBar() {
    checkoutBar.hidden = selected.size === 0;
    const error = comboError(currentDishes());
    const link = document.querySelector("#checkout-link");
    link.setAttribute("aria-disabled", String(Boolean(error)));
    if (error) {
        link.removeAttribute("href");
    } else {
        link.href = "checkout.html";
    }
    document.querySelector("#tip").textContent = error;
}

function renderOrder() {
    renderCards();
    document.querySelector("#total").textContent = orderCost() + " ₽";
    if (checkoutBar) {
        renderBar();
    } else {
        renderSummary();
    }
}

function saveOrder() {
    if (selection || checkoutBar) {
        const ids = currentDishes().map(dish => dish.id);
        if (ids.length) {
            localStorage.setItem(storageKey, JSON.stringify(ids));
        } else {
            localStorage.removeItem(storageKey);
        }
    }
    renderOrder();
}

function restoreOrder(dishes) {
    selected.clear();
    try {
        const ids = JSON.parse(localStorage.getItem(storageKey) || "[]");
        for (const id of ids) {
            const dish = dishes.find(item => item.id === id);
            if (dish) {
                selected.set(dish.category, dish);
            }
        }
    } catch {
        localStorage.removeItem(storageKey);
    }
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
    if (checkoutBar || selection) {
        restoreOrder(dishes);
        window.addEventListener("pageshow", () => restoreOrder(dishes));
        window.addEventListener("storage", event => {
            if (event.key === storageKey) {
                restoreOrder(dishes);
            }
        });
    } else {
        renderOrder();
    }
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
