// Десерт — дополнение, он не меняет допустимость набора.
function comboError(items) {
    if (!items.length) {
        return "Ничего не выбрано. Выберите блюда для заказа";
    }
    const has = type => items.some(dish => dish.category === type);
    if (has("main-course") || (has("soup") && has("salad"))) {
        return has("drink") ? "" : "Выберите напиток";
    }
    if (has("soup")) {
        return "Выберите главное блюдо/салат/стартер";
    }
    if (has("salad")) {
        return "Выберите суп или главное блюдо";
    }
    return "Выберите главное блюдо";
}

function notify(message) {
    const dialog = document.createElement("dialog");
    dialog.className = "notice";
    dialog.setAttribute("aria-label", "Уведомление");
    const text = document.createElement("p");
    text.textContent = message;
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Окей";
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => dialog.remove());
    dialog.append(text, close);
    document.body.append(dialog);
    dialog.showModal();
}
