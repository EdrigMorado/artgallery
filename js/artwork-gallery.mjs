import {
    getMetArtworkPage,
    getClevelandArtworkPage,
    getCategories
} from "./artwork-data.mjs";
import { openImagePreview } from "./image-preview.mjs";
import { createFavoriteButton } from "./collection.mjs";


// ============================================
// GALLERY STATE
// ============================================

let latestRequest = 0;
let categories = [];
let currentArtworks = [];
let currentQuery = "";
let initialRequestController;


// Tracks pagination independently for each museum.
let paginationState = {
    met: {
        offset: 0,
        hasMore: true
    },

    cleveland: {
        offset: 0,
        hasMore: true
    }
};


// Prevents duplicate artworks.
let loadedArtworkIds = new Set();


// Prevents multiple simultaneous Load More requests.
let isLoadingMore = false;
let isLoadingInitial = false;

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

    const previewButton = document.createElement("button");
    previewButton.type = "button";
    previewButton.classList.add("artwork-card__preview");
    previewButton.setAttribute("aria-label", `Preview image of ${artwork.title}`);
    previewButton.addEventListener("click", () => openImagePreview(artwork));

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

    const title = document.createElement("h3");
    title.textContent = artwork.title;

    const artist = document.createElement("p");
    artist.classList.add("artwork-card__artist");
    artist.textContent = artwork.artist;

    const date = document.createElement("p");
    date.classList.add("artwork-card__date");
    date.textContent = artwork.date;

    const museum = document.createElement("p");
    museum.classList.add("artwork-card__museum");
    museum.textContent = `Museum: ${artwork.museumName}`;

    info.append(title, museum, artist, date);
    previewButton.append(image);
    link.append(info);
    card.append(previewButton, link);
    card.append(createFavoriteButton(artwork, document.querySelector("#favorite-status")));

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
// PAGINATION HELPERS
// ============================================

// Returns the museums involved in the current selection.
function getActiveMuseums(museum) {
    return museum === "all"
        ? ["met", "cleveland"]
        : [museum];
}


// Resets pagination when a new search or filter is applied.
function resetPagination(museum) {
    const activeMuseums = new Set(
        getActiveMuseums(museum)
    );

    paginationState = {
        met: {
            offset: 0,
            hasMore: activeMuseums.has("met")
        },

        cleveland: {
            offset: 0,
            hasMore: activeMuseums.has("cleveland")
        }
    };

    loadedArtworkIds = new Set();
}


// Retrieves the next page from the selected museum.
async function getMuseumArtworkPage(
    museum,
    query,
    limit,
    category
) {
    const offset = paginationState[museum].offset;

    if (museum === "met") {
        return getMetArtworkPage(
            query,
            limit,
            offset,
            category.met,
            initialRequestController.signal
        );
    }

    return getClevelandArtworkPage(
        query,
        limit,
        offset,
        category.cleveland,
        initialRequestController.signal
    );
}


// Adds only artworks that have not been loaded before.
function appendUniqueArtworks(artworks) {
    let added = 0;

    artworks.forEach(artwork => {
        const key = `${artwork.museum}:${artwork.id}`;

        if (
            Number.isSafeInteger(artwork.id) &&
            artwork.id > 0 &&
            !loadedArtworkIds.has(key)
        ) {
            loadedArtworkIds.add(key);
            currentArtworks.push(artwork);
            added++;
        }
    });

    return added;
}


// Updates the Load More button according to pagination state.
function updateLoadMoreButton() {
    const button = document.querySelector("#load-more");

    if (!button) {
        return;
    }

    const museum =
        document.querySelector("#museum-filter")?.value || "all";

    const hasMore = getActiveMuseums(museum).some(
        name => paginationState[name].hasMore
    );

    button.hidden = isLoadingInitial || currentArtworks.length === 0 || !hasMore;
    button.disabled = isLoadingInitial || isLoadingMore;

    button.textContent = isLoadingMore
        ? "Loading..."
        : "Load More";
}

// ============================================
// ARTWORK LOADING
// ============================================

// Loads the initial artwork page and resets pagination.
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

    // Stop fetching pages for a search that is no longer selected.
    initialRequestController?.abort();
    initialRequestController = new AbortController();
    currentQuery = query;
    isLoadingInitial = true;

    const activeMuseums = getActiveMuseums(museum);

    const limit = museum === "all" ? 4 : 8;

    resetPagination(museum);

    isLoadingMore = false;

    status.textContent = "Loading artworks...";

    gallery.setAttribute("aria-busy", "true");
    gallery.replaceChildren();

    updateLoadMoreButton();

    currentArtworks = [];

    try {
        const results = await Promise.allSettled(
            activeMuseums.map(async museumName => ({
                museum: museumName,
                page: await getMuseumArtworkPage(
                    museumName,
                    query,
                    limit,
                    category
                )
            }))
        );

        // Ignore outdated requests.
        if (requestId !== latestRequest) {
            return;
        }

        const failedMuseums = [];

        results.forEach(result => {

            if (result.status === "rejected") {
                failedMuseums.push(result.reason);
                return;
            }

            const { museum: museumName, page } = result.value;

            paginationState[museumName] = {
                offset: page.nextOffset,
                hasMore: page.hasMore
            };

            appendUniqueArtworks(page.artworks);
        });

        applySorting();

        if (currentArtworks.length === 0) {

            status.textContent = failedMuseums.length
                ? "Unable to load artworks. Please try again."
                : "No artworks match your search and filters.";

        } else {

            status.textContent = query
                ? `Showing ${currentArtworks.length} artworks for "${query}".`
                : `Showing ${currentArtworks.length} artworks.`;

            if (failedMuseums.length > 0) {
                status.textContent +=
                    " Some museum results could not be loaded.";
            }
        }

        updateLoadMoreButton();

    } catch {
        if (requestId === latestRequest) {
            status.textContent =
                "Unable to load artworks. Please try again.";
        }

    } finally {
        if (requestId === latestRequest) {
            isLoadingInitial = false;
            updateLoadMoreButton();
            gallery.setAttribute("aria-busy", "false");
        }
    }
}

// Loads and appends the next artwork page.
async function loadMoreArtworks() {
    const gallery = document.querySelector("#artwork-gallery");
    const status = document.querySelector("#gallery-status");

    if (!gallery || !status || isLoadingInitial || isLoadingMore) {
        return;
    }

    // Continue the submitted search, even if the input is being edited.
    const query = currentQuery;

    const museum =
        document.querySelector("#museum-filter")?.value || "all";

    const category = getSelectedCategory();

    const requestId = latestRequest;

    const activeMuseums = getActiveMuseums(museum);

    const limit = museum === "all" ? 4 : 8;

    const hasMore = activeMuseums.some(
        name => paginationState[name].hasMore
    );

    if (!hasMore) {
        return;
    }

    isLoadingMore = true;

    updateLoadMoreButton();

    status.textContent = "Loading more artworks...";

    gallery.setAttribute("aria-busy", "true");

    try {
        const museumsToLoad = activeMuseums.filter(
            name => paginationState[name].hasMore
        );

        const results = await Promise.allSettled(
            museumsToLoad.map(async museumName => ({
                museum: museumName,
                page: await getMuseumArtworkPage(
                    museumName,
                    query,
                    limit,
                    category
                )
            }))
        );

        // Ignore outdated requests.
        if (requestId !== latestRequest) {
            return;
        }

        let added = 0;
        let failed = false;

        results.forEach(result => {

            if (result.status === "rejected") {
                failed = true;
                return;
            }

            const { museum: museumName, page } = result.value;

            paginationState[museumName] = {
                offset: page.nextOffset,
                hasMore: page.hasMore
            };

            added += appendUniqueArtworks(page.artworks);
        });

        // Re-render all loaded artworks using the selected sorting.
        applySorting();

        status.textContent =
            `Showing ${currentArtworks.length} artworks.`;

        if (added === 0 && !failed) {
            status.textContent += " No new artworks were found.";
        }

        if (failed) {
            status.textContent +=
                " Some additional artworks could not be loaded. Try again.";
        }

        updateLoadMoreButton();

    } catch {
        if (requestId === latestRequest) {
            status.textContent =
                "Unable to load more artworks. Please try again.";
        }

    } finally {
        if (requestId === latestRequest) {
            isLoadingMore = false;

            updateLoadMoreButton();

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

// Initializes the Load More button.
function initLoadMore() {
    const button = document.querySelector("#load-more");

    button?.addEventListener("click", () => {
        loadMoreArtworks();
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
    initLoadMore();

    await loadArtworks();
}
