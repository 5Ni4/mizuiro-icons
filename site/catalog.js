"use strict";

const items = window.iconCatalog;
const recentCategory = "新着";
const mediaCategory = "メディア";
const categories = ["すべて", recentCategory, mediaCategory, "操作", "案内", "連絡", "制作", "お店"];
const backgrounds = { "blue-background": "水色背景", transparent: "透過" };
const paletteNames = { A: "今の配色", B: "オレンジ寄り", C: "青緑寄り" };
const view = new URLSearchParams(location.search).get("view");
const initialCategory = new Map([["new", recentCategory], ["media", mediaCategory], ["sns", mediaCategory]]).get(view) ?? "すべて";
const state = { query: "", category: initialCategory, background: "blue-background" };

const search = document.getElementById("search");
const filter = document.getElementById("categories");
const results = document.getElementById("result-count");
const grid = document.getElementById("icon-grid");
const empty = document.getElementById("no-results");
const catalog = document.getElementById("catalog");
const detail = document.getElementById("details");
const detailImage = document.getElementById("detail-image");
const detailArt = document.getElementById("detail-art");
const detailTitle = document.getElementById("detail-title");
const detailDownload = document.getElementById("detail-download");

let selectedItem;
let selectedVariant;
let selectedBackground;
let opener;

if (location.protocol === "file:") {
    document.getElementById("all-download").hidden = true;
}

function normalized(value) {
    return value.normalize("NFKC").toLowerCase().trim();
}

function thumb(item, variant) {
    return "assets/thumbs/" + item.id + "-" + variant + ".webp";
}

function card(item) {
    const article = document.createElement("article");
    article.className = "icon-card";

    const title = document.createElement("h3");
    title.className = "card-name";
    title.textContent = item.name;
    article.append(title);

    const options = document.createElement("div");
    options.className = "card-variants";
    for (const variant of ["A", "B", "C"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "variant";
        button.setAttribute("aria-label", item.name + "、配色" + variant + " " + paletteNames[variant]);
        button.dataset.icon = item.id;
        button.dataset.variant = variant;
        const figure = document.createElement("figure");
        const image = document.createElement("img");
        image.src = thumb(item, variant);
        image.width = 320;
        image.height = 320;
        image.alt = "";
        image.loading = "lazy";
        image.decoding = "async";
        figure.append(image);
        button.append(figure, document.createTextNode(variant));
        options.append(button);
    }
    article.append(options);
    return article;
}

function render() {
    const parts = normalized(state.query).split(/\s+/u).filter(Boolean);
    const visible = items.filter((item) => {
        const text = normalized([item.name, item.id, item.category, item.keywords].join(" "));
        const matchesCategory = state.category === recentCategory
            ? item.recent === true
            : state.category === "すべて" || item.category === state.category;
        return matchesCategory && parts.every((keyword) => text.includes(keyword));
    });
    results.textContent = visible.length + "種類";
    empty.hidden = visible.length > 0;
    grid.replaceChildren(...visible.map(card));
}

function paintDetail() {
    detailImage.dataset.background = selectedBackground;
    detailArt.src = thumb(selectedItem, selectedVariant);
    detailArt.alt = selectedItem.name + "、配色" + selectedVariant + "、" + backgrounds[selectedBackground];
    const name = selectedItem.id + "-" + selectedVariant + ".png";
    detailDownload.href = "assets/" + selectedBackground + "/" + name;
    detailDownload.download = selectedItem.id + "-" + selectedVariant
        + (selectedBackground === "transparent" ? "-transparent.png" : "-blue.png");
}

for (const category of categories) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "category";
    button.textContent = category;
    button.setAttribute("aria-pressed", String(category === state.category));
    button.addEventListener("click", () => {
        state.category = category;
        for (const other of filter.children) {
            other.setAttribute("aria-pressed", String(other === button));
        }
        render();
    });
    filter.append(button);
}

search.addEventListener("input", () => {
    state.query = search.value;
    render();
});

for (const choice of document.querySelectorAll('input[name="background"]')) {
    choice.addEventListener("change", () => {
        state.background = choice.value;
        catalog.dataset.background = choice.value;
    });
}

grid.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-icon]");
    if (!button) return;
    selectedItem = items.find((item) => item.id === button.dataset.icon);
    selectedVariant = button.dataset.variant;
    selectedBackground = state.background;
    opener = button;
    detailTitle.textContent = selectedItem.name;
    detail.querySelector('input[name="detail-color"][value="' + selectedVariant + '"]').checked = true;
    detail.querySelector('input[name="detail-background"][value="' + selectedBackground + '"]').checked = true;
    paintDetail();
    detail.showModal();
});

for (const choice of detail.querySelectorAll("input")) {
    choice.addEventListener("change", () => {
        if (choice.name === "detail-color") {
            selectedVariant = choice.value;
        } else {
            selectedBackground = choice.value;
        }
        paintDetail();
    });
}

detail.addEventListener("click", (event) => {
    if (event.target !== detail) return;
    const box = detail.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right
        || event.clientY < box.top || event.clientY > box.bottom) {
        detail.close();
    }
});

detail.addEventListener("close", () => opener?.focus());
catalog.dataset.background = state.background;
render();
