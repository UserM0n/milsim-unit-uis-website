// =========================================================
// UIS — скрипты сайта
// 1) выпадающее меню языка
// 2) карусель плиток
// =========================================================


// ---------- 1. Меню языка ----------

const langToggle = document.querySelector(".lang-toggle");
const langMenu = document.querySelector("#lang-menu");
const langButtons = langMenu.querySelectorAll("[data-lang]");

function setMenuOpen(open) {
    langMenu.hidden = !open;
    langToggle.setAttribute("aria-expanded", String(open));
}

langToggle.addEventListener("click", () => {
    setMenuOpen(langMenu.hidden);   // если скрыто — открыть, и наоборот
});

// Клик мимо меню или Esc — закрыть
document.addEventListener("click", (event) => {
    if (!event.target.closest(".lang")) setMenuOpen(false);
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenuOpen(false);
});

function setLanguage(lang) {
    document.documentElement.lang = lang;
    langButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
    });

    // Запоминаем выбор. try/catch — в приватном режиме хранилище может быть недоступно
    try {
        localStorage.setItem("uis-lang", lang);
    } catch (e) {}

    // TODO: здесь будем подгружать lang/en.json или lang/ru.json и подставлять тексты
}

langButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        setLanguage(btn.dataset.lang);
        setMenuOpen(false);
    });
});

let savedLang = "en";
try {
    savedLang = localStorage.getItem("uis-lang") || "en";
} catch (e) {}
setLanguage(savedLang);


// ---------- 2. Карусель ----------

const tiles = Array.from(document.querySelectorAll(".spotlight-track .tile"));
let active = 1;   // какая плитка в центре при загрузке (0 — первая)

function renderCarousel() {
    const n = tiles.length;

    tiles.forEach((tile, i) => {
        // положение плитки относительно центральной: 0 — центр, 1 — справа, n-1 — слева
        const pos = (i - active + n) % n;

        tile.classList.toggle("is-active", pos === 0);

        if (pos === 0) tile.style.order = 1;
        else if (pos === 1) tile.style.order = 2;
        else if (pos === n - 1) tile.style.order = 0;

        // если плиток больше трёх, лишние прячем
        tile.hidden = !(pos === 0 || pos === 1 || pos === n - 1);
    });
}

document.querySelector(".arrow-prev").addEventListener("click", () => {
    active = (active - 1 + tiles.length) % tiles.length;
    renderCarousel();
});

document.querySelector(".arrow-next").addEventListener("click", () => {
    active = (active + 1) % tiles.length;
    renderCarousel();
});

renderCarousel();
