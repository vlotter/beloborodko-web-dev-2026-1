const dishes = [
    {
        "id": 1,
        "keyword": "gazpacho",
        "name": "Гаспачо",
        "price": 195,
        "category": "soup",
        "count": "350 г",
        "image": "../assets/menu/soups/gazpacho.jpg",
        "kind": "veg"
    },
    {
        "id": 2,
        "keyword": "mushroom_soup",
        "name": "Грибной суп-пюре",
        "price": 185,
        "category": "soup",
        "count": "330 г",
        "image": "../assets/menu/soups/mushroom_soup.jpg",
        "kind": "veg"
    },
    {
        "id": 3,
        "keyword": "norwegian_soup",
        "name": "Норвежский суп",
        "price": 270,
        "category": "soup",
        "count": "330 г",
        "image": "../assets/menu/soups/norwegian_soup.jpg",
        "kind": "fish"
    },
    {
        "id": 4,
        "keyword": "tomyum",
        "name": "Том Ям с креветками",
        "price": 650,
        "category": "soup",
        "count": "650 г",
        "image": "../assets/menu/soups/tomyum.jpg",
        "kind": "fish"
    },
    {
        "id": 5,
        "keyword": "chicken",
        "name": "Куриный суп с лапшой",
        "price": 225,
        "category": "soup",
        "count": "350 г",
        "image": "../assets/menu/soups/chicken.jpg",
        "kind": "meat"
    },
    {
        "id": 6,
        "keyword": "ramen",
        "name": "Рамен с говядиной",
        "price": 365,
        "category": "soup",
        "count": "425 г",
        "image": "../assets/menu/soups/ramen.jpg",
        "kind": "meat"
    },
    {
        "id": 7,
        "keyword": "lasagna",
        "name": "Лазанья",
        "price": 385,
        "category": "main-course",
        "count": "310 г",
        "image": "../assets/menu/main_course/lasagna.jpg",
        "kind": "meat"
    },
    {
        "id": 8,
        "keyword": "shrimppasta",
        "name": "Паста с креветками",
        "price": 410,
        "category": "main-course",
        "count": "300 г",
        "image": "../assets/menu/main_course/shrimppasta.jpg",
        "kind": "fish"
    },
    {
        "id": 9,
        "keyword": "friedpotatoeswithmushrooms1",
        "name": "Картофель жареный с грибами",
        "price": 150,
        "category": "main-course",
        "count": "250 г",
        "image":
            "../assets/menu/main_course/friedpotatoeswithmushrooms1.jpg",
        "kind": "veg"
    },
    {
        "id": 10,
        "keyword": "chickencutletsandmashedpotatoes",
        "name": "Куриные котлеты с пюре",
        "price": 320,
        "category": "main-course",
        "count": "350 г",
        "image":
            "../assets/menu/main_course/chickencutletsandmashedpotatoes.jpg",
        "kind": "meat"
    },
    {
        "id": 11,
        "keyword": "fishrice",
        "name": "Рыба с рисом и овощами",
        "price": 370,
        "category": "main-course",
        "count": "320 г",
        "image": "../assets/menu/main_course/fishrice.jpg",
        "kind": "fish"
    },
    {
        "id": 12,
        "keyword": "pizza",
        "name": "Пицца «Маргарита»",
        "price": 440,
        "category": "main-course",
        "count": "380 г",
        "image": "../assets/menu/main_course/pizza.jpg",
        "kind": "veg"
    },
    {
        "id": 13,
        "keyword": "caprese",
        "name": "Капрезе",
        "price": 350,
        "category": "salad",
        "count": "220 г",
        "image": "../assets/menu/salads_starters/caprese.jpg",
        "kind": "veg"
    },
    {
        "id": 14,
        "keyword": "caesar",
        "name": "Цезарь с курицей",
        "price": 370,
        "category": "salad",
        "count": "250 г",
        "image": "../assets/menu/salads_starters/caesar.jpg",
        "kind": "meat"
    },
    {
        "id": 15,
        "keyword": "saladwithegg",
        "name": "Салат с яйцом и зеленью",
        "price": 210,
        "category": "salad",
        "count": "200 г",
        "image": "../assets/menu/salads_starters/saladwithegg.jpg",
        "kind": "veg"
    },
    {
        "id": 16,
        "keyword": "tunasalad",
        "name": "Салат с тунцом",
        "price": 350,
        "category": "salad",
        "count": "220 г",
        "image": "../assets/menu/salads_starters/tunasalad.jpg",
        "kind": "fish"
    },
    {
        "id": 17,
        "keyword": "frenchfries1",
        "name": "Картофель фри с соусом",
        "price": 180,
        "category": "salad",
        "count": "180 г",
        "image": "../assets/menu/salads_starters/frenchfries1.jpg",
        "kind": "veg"
    },
    {
        "id": 18,
        "keyword": "frenchfries2",
        "name": "Картофель фри, большая порция",
        "price": 250,
        "category": "salad",
        "count": "300 г",
        "image": "../assets/menu/salads_starters/frenchfries2.jpg",
        "kind": "veg"
    },
    {
        "id": 19,
        "keyword": "orangejuice",
        "name": "Апельсиновый сок",
        "price": 120,
        "category": "drink",
        "count": "300 мл",
        "image": "../assets/menu/beverages/orangejuice.jpg",
        "kind": "cold"
    },
    {
        "id": 20,
        "keyword": "applejuice",
        "name": "Яблочный сок",
        "price": 90,
        "category": "drink",
        "count": "300 мл",
        "image": "../assets/menu/beverages/applejuice.jpg",
        "kind": "cold"
    },
    {
        "id": 21,
        "keyword": "carrotjuice",
        "name": "Морковный сок",
        "price": 110,
        "category": "drink",
        "count": "300 мл",
        "image": "../assets/menu/beverages/carrotjuice.jpg",
        "kind": "cold"
    },
    {
        "id": 22,
        "keyword": "cappuccino",
        "name": "Капучино",
        "price": 180,
        "category": "drink",
        "count": "250 мл",
        "image": "../assets/menu/beverages/cappuccino.jpg",
        "kind": "hot"
    },
    {
        "id": 23,
        "keyword": "greentea",
        "name": "Зелёный чай",
        "price": 100,
        "category": "drink",
        "count": "300 мл",
        "image": "../assets/menu/beverages/greentea.jpg",
        "kind": "hot"
    },
    {
        "id": 24,
        "keyword": "tea",
        "name": "Чёрный чай",
        "price": 90,
        "category": "drink",
        "count": "300 мл",
        "image": "../assets/menu/beverages/tea.jpg",
        "kind": "hot"
    },
    {
        "id": 25,
        "keyword": "baklava",
        "name": "Пахлава",
        "price": 220,
        "category": "dessert",
        "count": "100 г",
        "image": "../assets/menu/desserts/baklava.jpg",
        "kind": "small"
    },
    {
        "id": 26,
        "keyword": "chocolatecake",
        "name": "Шоколадный торт",
        "price": 280,
        "category": "dessert",
        "count": "180 г",
        "image": "../assets/menu/desserts/chocolatecake.jpg",
        "kind": "medium"
    },
    {
        "id": 27,
        "keyword": "donuts",
        "name": "Пончики с глазурью",
        "price": 220,
        "category": "dessert",
        "count": "180 г",
        "image": "../assets/menu/desserts/donuts.jpg",
        "kind": "medium"
    },
    {
        "id": 28,
        "keyword": "chocolatecheesecake",
        "name": "Шоколадный чизкейк",
        "price": 260,
        "category": "dessert",
        "count": "125 г",
        "image": "../assets/menu/desserts/chocolatecheesecake.jpg",
        "kind": "small"
    },
    {
        "id": 29,
        "keyword": "checheesecake",
        "name": "Чизкейк с вишней",
        "price": 245,
        "category": "dessert",
        "count": "120 г",
        "image": "../assets/menu/desserts/checheesecake.jpg",
        "kind": "small"
    },
    {
        "id": 30,
        "keyword": "donuts2",
        "name": "Пончики ассорти",
        "price": 490,
        "category": "dessert",
        "count": "420 г",
        "image": "../assets/menu/desserts/donuts2.jpg",
        "kind": "large"
    }
];

function loadDishes() {
    return dishes;
}
