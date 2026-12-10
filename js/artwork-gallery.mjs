import {getArtworksByMuseum,getCategories} from "./artwork-data.mjs";


// ============================================
// GALLERY STATE
// ============================================

let latestRequest = 0;
let categories = [];
let currentArtworks = [];


// ============================================
// ARTWORK CARD
// ============================================

// Creates a card for a normalized artwork.
function createArtworkCard(artwork) {
    const card = document.createElement("article");
    card.classList.add("artwork-card");

    const link = document.createElement("a");

    const params = new URLSearchParams({
        museum: artwork.museum,
        id: artwork.id
    });

    link.href = `artwork.html?${params}`;

    const image = document.createElement("img");

    image.alt = artwork.title;
    image.loading = "lazy";
    image.decoding = "async";

    image.addEventListener("error", () => {
        image.src = "images/placeholder.svg";
    }, { once: true });

    image.src = artwork.image || "images/placeholder.svg";

    const info = document.createElement("div");
    info.classList.add("artwork-card__info");

    const title = document.createElement("h2");
    title.textContent = artwork.title;

    const artist = document.createElement("p");
    artist.classList.add("artwork-card__artist");
    artist.textContent = artwork.artist;

    const date = document.createElement("p");
    date.classList.add("artwork-card__date");
    date.textContent = artwork.date;

    const museum = document.createElement("p");
    museum.classList.add("artwork-card__museum");
    museum.textContent = artwork.museumName;

    info.append(title, artist, date, museum);
    link.append(image, info);
    card.append(link);

    return card;
}


// ============================================
// GALLERY RENDERING
// ============================================

// Renders normalized artworks inside the gallery.
export function renderGallery(artworks) {
    const gallery = document.querySelector("#artwork-gallery");

    if (!gallery) {
        return;
    }

    gallery.replaceChildren();

    const fragment = document.createDocumentFragment();

    artworks.forEach(artwork => {
        if (Number.isSafeInteger(artwork.id) && artwork.id > 0) {
            fragment.append(createArtworkCard(artwork));
        }
    });

    gallery.append(fragment);
}


// ============================================
// CATEGORY FILTER
// ============================================

// Loads and renders the available categories.
async function initCategories() {
    const select = document.querySelector("#category-filter");

    if (!select) {
        return;
    }

    categories = await getCategories();

    select.replaceChildren();

    categories.forEach(category => {
        const option = document.createElement("option");

        option.value = category.id;
        option.textContent = category.name;

        select.append(option);
    });

    select.value = "all";
}


// Returns the currently selected category configuration.
function getSelectedCategory() {
    const selectedId =
        document.querySelector("#category-filter")?.value || "all";

    return categories.find(
        category => category.id === selectedId
    ) || {
        id: "all",
        name: "All Categories",
        met: "",
        cleveland: ""
    };
}


// ============================================
// ARTWORK SORTING
// ============================================

// Compares artwork years, keeping unknown dates last.
function compareYears(a, b, ascending) {
    const validA = Number.isFinite(a.year);
    const validB = Number.isFinite(b.year);

    if (!validA && !validB) {
        return 0;
    }

    if (!validA) {
        return 1;
    }

    if (!validB) {
        return -1;
    }

    return ascending
        ? a.year - b.year
        : b.year - a.year;
}

// Sorts artworks without modifying their original order.
export function sortArtworks(artworks, sortBy = "default") {
    const sortedArtworks = [...artworks];

    switch (sortBy) {
        case "title-asc":
            return sortedArtworks.sort(
                (a, b) => a.title.localeCompare(b.title)
            );

        case "title-desc":
            return sortedArtworks.sort(
                (a, b) => b.title.localeCompare(a.title)
            );

        case "year-asc":
            return sortedArtworks.sort(
                (a, b) => compareYears(a, b, true)
            );

        case "year-desc":
            return sortedArtworks.sort(
                (a, b) => compareYears(a, b, false)
            );

        default:
            return sortedArtworks;
    }
}

// Applies the selected sorting option to the gallery.
function applySorting() {
    const sortBy =
        document.querySelector("#sort-filter")?.value || "default";

    const sortedArtworks = sortArtworks(
        currentArtworks,
        sortBy
    );

    renderGallery(sortedArtworks);
}


// ============================================
// ARTWORK LOADING
// ============================================

// Retrieves artworks using the active search and filters.
async function loadArtworks() {
    const gallery = document.querySelector("#artwork-gallery");
    const status = document.querySelector("#gallery-status");

    if (!gallery || !status) {
        return;
    }

    const query =
        document.querySelector("#search-input")?.value.trim() || "";

    const museum =
        document.querySelector("#museum-filter")?.value || "all";

    const category = getSelectedCategory();

    const requestId = ++latestRequest;

    status.textContent = "Loading artworks...";

    gallery.setAttribute("aria-busy", "true");

    currentArtworks = [];
    gallery.replaceChildren();

    try {
        const limit = museum === "all" ? 4 : 8;

        const artworks = await getArtworksByMuseum(
            museum,
            query,
            limit,
            0,
            category
        );

        // Ignores outdated responses.
        if (requestId !== latestRequest) {
            return;
        }

        currentArtworks = artworks.filter(
            artwork => Number.isSafeInteger(artwork.id)
                && artwork.id > 0
        );

        applySorting();

        if (currentArtworks.length === 0) {
            status.textContent =
                "No artworks match your search and filters.";

            return;
        }

        status.textContent = query
            ? `Showing ${currentArtworks.length} artworks for "${query}".`
            : `Showing ${currentArtworks.length} artworks.`;

    } catch {
        if (requestId === latestRequest) {
            status.textContent =
                "Unable to load artworks. Please try again later.";
        }

    } finally {
        if (requestId === latestRequest) {
            gallery.setAttribute("aria-busy", "false");
        }
    }
}


// ============================================
// SEARCH AND FILTER EVENTS
// ============================================

// Initializes the search form.
function initSearch() {
    const form = document.querySelector("#search-form");

    form?.addEventListener("submit", event => {
        event.preventDefault();

        loadArtworks();
    });
}


// Initializes the museum filter.
function initMuseumFilter() {
    const select = document.querySelector("#museum-filter");

    select?.addEventListener("change", () => {
        loadArtworks();
    });
}


// Initializes the category filter.
function initCategoryFilter() {
    const select = document.querySelector("#category-filter");

    select?.addEventListener("change", () => {
        loadArtworks();
    });
}

// Initializes the artwork sorting control.
function initSorting() {
    const select = document.querySelector("#sort-filter");

    select?.addEventListener("change", () => {
        applySorting();
    });
}


// ============================================
// GALLERY INITIALIZATION
// ============================================

// Initializes the gallery and interactive controls.
export async function initGallery() {
    const gallery = document.querySelector("#artwork-gallery");

    if (!gallery) {
        return;
    }

    try {
        await initCategories();

    } catch {
        const select = document.querySelector("#category-filter");

        if (select) {
            select.disabled = true;
        }
    }

    initSearch();
    initMuseumFilter();
    initCategoryFilter();
    initSorting();

    await loadArtworks();
}
