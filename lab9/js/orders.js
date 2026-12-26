(() => {
    const section = document.querySelector(".history");
    const message = section.querySelector("#history-message");
    const retry = section.querySelector("#reload-orders");
    const empty = section.querySelector(".history-empty");
    const table = section.querySelector(".history-table");
    const body = table.tBodies[0];
    const actions = document.querySelector("#order-actions");
    const dialog = document.querySelector(".order-modal");
    const form = dialog.querySelector("form");
    const fields = form.querySelector("fieldset");
    const cancel = form.querySelector(".order-cancel");
    const confirm = form.querySelector("#order-confirm");
    const close = dialog.querySelector(".order-close");
    const info = dialog.querySelector("#order-info");
    const question = dialog.querySelector("#order-question");
    const warning = dialog.querySelector("#order-error");
    const type = form.elements.delivery_type;
    const time = form.elements.delivery_time;
    const categories = [
        "soup_id", "main_course_id", "salad_id", "drink_id", "dessert_id"
    ];
    const menu = new Map();
    const currency = new Intl.NumberFormat("ru-RU");
    let orders = [];
    let current;
    let mode;

    function price(value) {
        return currency.format(value) + " ₽";
    }

    function dateOf(order) {
        return new Date(order.created_at.replace(" ", "T"));
    }

    function dateText(order) {
        return dateOf(order).toLocaleString("ru-RU", {
            timeZone: "Europe/Moscow",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function delivery(order) {
        if (order.delivery_type === "by_time") {
            return order.delivery_time.slice(0, 5);
        }
        return "Как можно скорее (с 7:00 до 23:00)";
    }

    function dishesOf(order) {
        return categories.map(key => menu.get(Number(order[key])))
            .filter(Boolean);
    }

    function total(dishes) {
        return price(dishes.reduce((sum, dish) => sum + Number(dish.price), 0));
    }

    function addDetail(label, value) {
        const term = document.createElement("dt");
        const description = document.createElement("dd");
        term.textContent = label;
        description.textContent = value || "—";
        info.append(term, description);
    }

    function details(order) {
        addDetail("Дата оформления", dateText(order));
        addDetail("Имя", order.full_name);
        addDetail("Электронная почта", order.email);
        addDetail("Телефон", order.phone);
        addDetail("Адрес доставки", order.delivery_address);
        addDetail("Время доставки", delivery(order));
        addDetail("Комментарий", order.comment);
        addDetail("Рассылка", Number(order.subscribe) ? "Да" : "Нет");
        const dishes = dishesOf(order);
        for (const dish of dishes) {
            addDetail(dish.name, price(dish.price));
        }
        addDetail("Итого", total(dishes));
    }

    function setTimeState() {
        const timed = type.value === "by_time";
        time.disabled = !timed;
        time.required = timed;
        time.setCustomValidity("");
    }

    function openOrder(order, action) {
        current = order;
        mode = action;
        const names = {
            view: "Заказ №",
            edit: "Изменить заказ №",
            delete: "Удалить заказ №"
        };
        const labels = {view: "Ок", edit: "Сохранить", delete: "Да"};
        const title = dialog.querySelector("#order-title");
        title.textContent = names[mode] + order.id;
        confirm.textContent = labels[mode];
        cancel.hidden = mode === "view";
        info.hidden = mode !== "view";
        question.hidden = mode !== "delete";
        fields.disabled = mode !== "edit";
        fields.hidden = fields.disabled;
        warning.textContent = "";
        if (mode === "view") {
            details(order);
        } else if (mode === "edit") {
            for (const field of fields.elements) {
                field.value = order[field.name] ?? "";
            }
            time.value = (order.delivery_time || "").slice(0, 5);
            setTimeState();
        } else {
            question.textContent = "Вы уверены, что хотите удалить этот заказ?";
        }
        dialog.showModal();
        if (mode === "edit") {
            form.elements.full_name.focus();
        } else if (mode === "delete") {
            cancel.focus();
        } else {
            confirm.focus();
        }
    }

    function renderOrders() {
        body.replaceChildren();
        table.hidden = orders.length === 0;
        empty.hidden = !table.hidden;
        orders.sort((a, b) => dateOf(b) - dateOf(a) || b.id - a.id);
        orders.forEach((order, index) => {
            const dishes = dishesOf(order);
            const row = body.insertRow();
            const cells = [
                index + 1,
                dateText(order),
                dishes.map(dish => dish.name).join(", "),
                total(dishes),
                delivery(order),
                ""
            ];
            cells.forEach((value, i) => {
                const cell = row.insertCell();
                cell.dataset.label = table.tHead.rows[0].cells[i].textContent;
                cell.textContent = value;
            });
            const controls = actions.content.cloneNode(true);
            for (const button of controls.querySelectorAll("button")) {
                const label = button.title + ", заказ №" + order.id;
                button.setAttribute("aria-label", label);
                button.addEventListener("click", () => {
                    openOrder(order, button.dataset.action);
                });
            }
            row.lastElementChild.append(controls);
        });
    }

    async function loadOrders() {
        retry.hidden = true;
        message.textContent = "Загружаем заказы…";
        try {
            const [dishes, records] = await Promise.all([
                loadDishes(), apiRequest("/orders")
            ]);
            dishes.forEach(dish => menu.set(Number(dish.id), dish));
            orders = records;
            renderOrders();
            message.textContent = "";
        } catch (error) {
            message.textContent = "Не удалось загрузить заказы. " +
                error.message;
            retry.hidden = false;
        }
    }

    function validateTime() {
        if (time.disabled) {
            return true;
        }
        const now = new Date().toLocaleTimeString("ru-RU", {
            timeZone: "Europe/Moscow",
            hour: "2-digit",
            minute: "2-digit"
        });
        if (time.value < now) {
            time.setCustomValidity("Укажите будущее время по Москве.");
        }
        return time.reportValidity();
    }

    function setBusy(busy) {
        confirm.disabled = busy;
        cancel.disabled = busy;
        close.disabled = busy;
        fields.disabled = busy || mode !== "edit";
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (mode === "view") {
            dialog.close();
            return;
        }
        if (confirm.disabled || (mode === "edit" && !validateTime())) {
            return;
        }
        const path = "/orders/" + current.id;
        const data = Object.fromEntries(new FormData(form));
        setBusy(true);
        warning.textContent = "";
        try {
            if (mode === "delete") {
                await apiRequest(path, "DELETE");
                orders = orders.filter(order => order.id !== current.id);
                message.textContent = "Заказ успешно удалён.";
            } else {
                const result = await apiRequest(path, "PUT", data);
                Object.assign(current, data, result);
                message.textContent = "Заказ успешно изменён.";
            }
            dialog.close();
            renderOrders();
            message.focus();
        } catch (error) {
            warning.textContent = "Не удалось выполнить действие. " +
                error.message;
            warning.scrollIntoView({block: "center"});
        } finally {
            setBusy(false);
        }
    });

    dialog.addEventListener("cancel", event => {
        if (confirm.disabled) {
            event.preventDefault();
        }
    });
    dialog.addEventListener("close", () => {
        if (dialog.open) {
            return;
        }
        info.replaceChildren();
        form.reset();
        current = null;
    });
    close.addEventListener("click", () => dialog.close());
    cancel.addEventListener("click", () => dialog.close());
    retry.addEventListener("click", loadOrders);
    type.addEventListener("change", setTimeState);
    time.addEventListener("input", () => time.setCustomValidity(""));
    loadOrders();
})();
