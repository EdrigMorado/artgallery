import { getArtworksByMuseum } from "./artwork-data.mjs";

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

    // Artwork image.
    const image = document.createElement("img");

    image.src = artwork.image || "images/placeholder.svg";
    image.alt = artwork.title;
    image.loading = "lazy";
    image.decoding = "async";

    // Uses a placeholder if the image fails to load.
    image.addEventListener("error", () => {
        image.src = "images/placeholder.svg";
    }, { once: true });

    // Artwork information.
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

    // Assembles the card.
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

// Tracks the most recent gallery request.
let latestRequest = 0;

// Retrieves artworks based on the search and museum filter.
async function loadArtworks(query = "", museum = "all") {
    const gallery = document.querySelector("#artwork-gallery");
    const status = document.querySelector("#gallery-status");

    if (!gallery || !status) {
        return;
    }

    const requestId = ++latestRequest;

    status.textContent = "Loading artworks...";
    gallery.setAttribute("aria-busy", "true");

    gallery.replaceChildren();

    try {
        const limit = museum === "all" ? 4 : 8;

        const artworks = await getArtworksByMuseum(
            museum,
            query,
            limit
        );

        // Ignores outdated responses.
        if (requestId !== latestRequest) {
            return;
        }

        const validArtworks = artworks.filter(
            artwork => Number.isSafeInteger(artwork.id)
                && artwork.id > 0
        );

        renderGallery(validArtworks);

        if (validArtworks.length === 0) {
            status.textContent = query
                ? `No artworks found for "${query}".`
                : "No artworks found.";

            return;
        }

        status.textContent = query
            ? `Showing ${validArtworks.length} artworks for "${query}".`
            : `Showing ${validArtworks.length} artworks.`;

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

// Handles artwork search submissions.
function initSearch() {
    const form = document.querySelector("#search-form");
    const input = document.querySelector("#search-input");
    const museumFilter = document.querySelector("#museum-filter");

    if (!form || !input || !museumFilter) {
        return;
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const query = input.value.trim();
        const museum = museumFilter.value;

        await loadArtworks(query, museum);
    });
}

// Initializes the gallery, search and museum filter.
export async function initGallery() {
    const gallery = document.querySelector("#artwork-gallery");

    if (!gallery) {
        return;
    }

    initSearch();
    initMuseumFilter();

    const museum =
        document.querySelector("#museum-filter")?.value || "all";

    const query =
        document.querySelector("#search-input")?.value.trim() || "";

    await loadArtworks(query, museum);
}

// Handles changes to the museum filter.
function initMuseumFilter() {
    const museumFilter = document.querySelector("#museum-filter");
    const input = document.querySelector("#search-input");

    if (!museumFilter || !input) {
        return;
    }

    museumFilter.addEventListener("change", async () => {
        const museum = museumFilter.value;
        const query = input.value.trim();

        await loadArtworks(query, museum);
    });
}