// =========================================================
// UIS — скрипты сайта
// 1) выпадающее меню языка
// 2) карусель плиток (только на главной)
// 3) состав (только на главной)
// 4) видео (главная — последние, media.html — все)
// Каждый блок проверяет, есть ли его элементы на странице,
// поэтому один файл работает и на index.html, и на media.html.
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
// Клик по боковой плитке — она выезжает в центр.
// Клик по центральной — открывает раздел.
// Ещё: клавиши ← → и свайп на телефоне.

const track = document.querySelector(".spotlight-track");
const tiles = Array.from(document.querySelectorAll(".spotlight-track .tile"));
let active = 1;   // какая плитка в центре при загрузке (0 — первая)

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function renderCarousel(animate = true) {
    const n = tiles.length;

    // 1) запоминаем, где плитки стоят сейчас (для плавного перехода)
    const before = tiles.map((tile) => tile.getBoundingClientRect());

    // 2) раскладываем плитки по новым местам
    tiles.forEach((tile, i) => {
        // положение относительно центральной: 0 — центр, 1 — справа, n-1 — слева
        const pos = (i - active + n) % n;
        const visible = pos === 0 || pos === 1 || pos === n - 1;

        tile.classList.toggle("is-active", pos === 0);
        tile.classList.toggle("is-left", pos === n - 1 && n > 1);
        tile.classList.toggle("is-right", pos === 1 && n > 2);

        if (pos === 0) tile.style.order = 1;
        else if (pos === 1) tile.style.order = 2;
        else if (pos === n - 1) tile.style.order = 0;

        tile.hidden = !visible;   // если плиток больше трёх, лишние прячем
        tile.setAttribute("aria-current", pos === 0 ? "true" : "false");
    });

    if (!animate || reduceMotion) return;

    // 3) FLIP-анимация: плитка «едет» со старого места на новое
    tiles.forEach((tile, i) => {
        if (tile.hidden) return;
        const first = before[i];
        const last = tile.getBoundingClientRect();

        if (!first.width) {
            // плитка только что появилась — просто проявляем
            tile.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: "ease-out" });
            return;
        }

        const dx = first.left + first.width / 2 - (last.left + last.width / 2);
        const dy = first.top + first.height / 2 - (last.top + last.height / 2);
        const scale = first.width / last.width;

        tile.animate(
            [
                { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
                { transform: "none" },
            ],
            { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
    });
}

function goTo(index) {
    active = (index + tiles.length) % tiles.length;
    renderCarousel();
}

if (tiles.length) {
    // клик по боковой плитке — не переходим по ссылке, а выводим её в центр
    tiles.forEach((tile, i) => {
        tile.addEventListener("click", (event) => {
            if (i !== active) {
                event.preventDefault();
                goTo(i);
            }
        });
    });

    // стрелки клавиатуры (если не открыто меню языка и не играет видео)
    document.addEventListener("keydown", (event) => {
        if (document.querySelector("dialog[open]")) return;
        if (event.target.closest("input, textarea, select")) return;
        if (event.key === "ArrowLeft") goTo(active - 1);
        if (event.key === "ArrowRight") goTo(active + 1);
    });

    // свайп пальцем на телефоне
    let touchX = null;
    track.addEventListener("touchstart", (event) => {
        touchX = event.touches[0].clientX;
    }, { passive: true });
    track.addEventListener("touchend", (event) => {
        if (touchX === null) return;
        const dx = event.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 40) goTo(active + (dx < 0 ? 1 : -1));
        touchX = null;
    });

    renderCarousel(false);
}


// ---------- 3. Состав (Roster) ----------
// Данные лежат в data/roster.json — редактируй там, этот код трогать не нужно.
// Внимание: fetch работает только через сервер (Live Server или GitHub Pages),
// при открытии index.html двойным кликом состав не загрузится.

const rosterList = document.querySelector("#roster-list");

// пустое значение показываем как «—»
function orDash(value) {
    return value && String(value).trim() ? value : "—";
}

// одна строка «подпись: значение» внутри карточки
function metaRow(label, value) {
    const row = document.createElement("div");
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = orDash(value);
    row.append(dt, dd);
    return row;
}

function renderCard(member, colors) {
    const card = document.createElement("article");
    card.className = "card";

    const insignia = document.createElement("img");
    insignia.className = "card-insignia";
    insignia.src = member.insignia || "img/icons/UIS.png";   // позже: знак различия по званию
    insignia.alt = "";

    const body = document.createElement("div");
    body.className = "card-body";

    const name = document.createElement("h3");
    name.className = "card-callsign";
    name.textContent = member.callsign;

    const rankText = [member.code, member.rank].filter(Boolean).join(" · ");
    const meta = document.createElement("dl");
    meta.className = "card-meta";
    meta.append(
        metaRow("Rank", rankText),
        metaRow("Position", member.position),
        metaRow("Status", member.status)
    );

    body.append(name, meta);

    const specs = member.specializations || [];
    if (specs.length) {
        const tags = document.createElement("ul");
        tags.className = "tags";
        specs.forEach((spec) => {
            const li = document.createElement("li");
            li.textContent = spec;
            if (colors[spec]) li.style.setProperty("--tag", colors[spec]);
            tags.append(li);
        });
        body.append(tags);
    }

    card.append(insignia, body);
    return card;
}

async function loadRoster() {
    try {
        const response = await fetch("data/roster.json");
        if (!response.ok) throw new Error("HTTP " + response.status);
        const data = await response.json();

        rosterList.replaceChildren(
            ...data.members.map((m) => renderCard(m, data.specializationColors || {}))
        );
    } catch (error) {
        rosterList.innerHTML = '<p class="roster-note">Roster is unavailable right now.</p>';
        console.error("Roster:", error);
    }
}

if (rosterList) loadRoster();


// ---------- 4. Мультимедиа (видео с YouTube) ----------
// Данные — data/media.json. Пока видео не нажато, YouTube не грузится вовсе:
// показываем только превью, а плеер открываем во всплывающем окне.

const mediaList = document.querySelector("#media-list");
const lightbox = document.querySelector("#video-lightbox");
const lightboxFrame = lightbox ? lightbox.querySelector(".lightbox-frame") : null;

// достаём ID ролика из любой ссылки YouTube (или возвращаем сам ID)
function youtubeId(value) {
    const text = String(value || "").trim();
    const match = text.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
    if (match) return match[1];
    return /^[\w-]{11}$/.test(text) ? text : null;
}

function openVideo(id, title) {
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    iframe.title = title || "Video";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.allowFullscreen = true;
    lightboxFrame.replaceChildren(iframe);
    lightbox.showModal();
}

if (lightbox) {
    // при закрытии убираем плеер, чтобы звук не играл дальше
    lightbox.addEventListener("close", () => lightboxFrame.replaceChildren());
    lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
    // клик по затемнённому фону вокруг плеера тоже закрывает
    lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) lightbox.close();
    });
}

function renderVideoCard(video) {
    const id = youtubeId(video.youtube);
    if (!id) return null;   // пустые и неправильные ссылки пропускаем

    const card = document.createElement("button");
    card.type = "button";
    card.className = "video-card";
    card.setAttribute("aria-label", "Play: " + (video.title || "video"));

    const thumb = document.createElement("div");
    thumb.className = "video-thumb";
    const img = document.createElement("img");
    img.src = video.thumbnail || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    img.alt = "";
    img.loading = "lazy";
    img.onerror = () => img.remove();   // превью не загрузилось — остаётся чёрный фон с кнопкой
    const play = document.createElement("span");
    play.className = "video-play";
    thumb.append(img, play);

    const info = document.createElement("div");
    info.className = "video-info";
    const title = document.createElement("h3");
    title.className = "video-title";
    title.textContent = video.title || "Untitled";
    info.append(title);
    // строка под названием: дата и автор (что заполнено — то и показываем)
    if (video.date || video.author) {
        const meta = document.createElement("div");
        meta.className = "video-meta";
        if (video.date) {
            const date = document.createElement("span");
            date.className = "video-date";
            date.textContent = video.date;
            meta.append(date);
        }
        if (video.author) {
            const author = document.createElement("span");
            author.className = "video-author";
            author.textContent = "Footage: " + video.author;
            meta.append(author);
        }
        info.append(meta);
    }
    if (video.description) {
        const desc = document.createElement("p");
        desc.className = "video-desc";
        desc.textContent = video.description;
        info.append(desc);
    }

    card.append(thumb, info);
    card.addEventListener("click", () => openVideo(id, video.title));
    return card;
}

async function loadMedia() {
    try {
        const response = await fetch("data/media.json");
        if (!response.ok) throw new Error("HTTP " + response.status);
        const data = await response.json();
        let cards = (data.videos || []).map(renderVideoCard).filter(Boolean);

        // data-limit="3" у списка = показать только 3 последних (тизер на главной)
        const limit = Number(mediaList.dataset.limit);
        if (limit) cards = cards.slice(0, limit);

        if (cards.length) {
            mediaList.replaceChildren(...cards);
        } else {
            mediaList.innerHTML = '<p class="roster-note">No videos yet — stay tuned.</p>';
        }
    } catch (error) {
        mediaList.innerHTML = '<p class="roster-note">Videos are unavailable right now.</p>';
        console.error("Media:", error);
    }
}

if (mediaList) loadMedia();
