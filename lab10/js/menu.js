function createCard(dish, remove = false) {
    const card = document.createElement("div");
    card.className = "dish";
    card.dataset.dish = dish.keyword;
    if (dish.kind) {
        card.dataset.kind = dish.kind;
    }
    const photo = document.createElement("img");
    photo.src = dish.image;
    photo.alt = dish.name;
    photo.loading = "lazy";
    card.append(photo);
    const lines = {
        price: dish.price + " ₽",
        name: dish.name,
        count: dish.count
    };
    for (const [key, value] of Object.entries(lines)) {
        const line = document.createElement("p");
        line.className = "dish-" + key;
        line.textContent = value;
        card.append(line);
    }
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = remove ? "Удалить" : "Добавить";
    card.append(button);
    return card;
}

function displayDishes(dishes) {
    const sorted = [...dishes];
    sorted.sort((a, b) => a.name.localeCompare(b.name, "ru"));
    for (const dish of sorted) {
        const group = document.getElementById(dish.category);
        if (group) {
            group.querySelector(".dish-grid").append(createCard(dish));
        }
    }
}
