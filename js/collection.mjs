import { getFavorites, isFavorite, saveFavorite, removeFavorite, getArtworkKey } from "./storage.mjs";

// Updates every visible button for an artwork after it changes.
function updateFavoriteButtons(artwork) {
    const key = getArtworkKey(artwork);
    const saved = isFavorite(artwork);

    document.querySelectorAll(".favorite-button").forEach(button => {
        if (button.dataset.artworkKey === key) {
            button.setAttribute("aria-pressed", String(saved));
            button.setAttribute("aria-label", `${saved ? "Remove" : "Add"} ${artwork.title} ${saved ? "from" : "to"} favorites`);
            button.textContent = saved ? "♥" : "♡";
        }
    });
}

// Makes a favorite control for a normalized artwork.
export function createFavoriteButton(artwork, status) {
    const button = document.createElement("button");
    button.type = "button";
    button.classList.add("favorite-button");
    button.dataset.artworkKey = getArtworkKey(artwork);

    button.addEventListener("click", event => {
        event.stopPropagation();

        const saved = isFavorite(artwork);
        const success = saved ? removeFavorite(artwork) : saveFavorite(artwork);

        if (status) {
            status.textContent = success
                ? `${artwork.title} ${saved ? "removed from" : "added to"} favorites.`
                : "Favorites could not be saved in this browser.";
        }

        if (success) {
            updateFavoriteButtons(artwork);
        }
    });

    button.setAttribute("aria-pressed", String(isFavorite(artwork)));
    button.setAttribute("aria-label", `${isFavorite(artwork) ? "Remove" : "Add"} ${artwork.title} ${isFavorite(artwork) ? "from" : "to"} favorites`);
    button.textContent = isFavorite(artwork) ? "♥" : "♡";

    return button;
}

// Creates a saved artwork card with a link to its details page.
function createCollectionCard(artwork, status) {
    const card = document.createElement("article");
    card.classList.add("artwork-card", "collection-card");

    const link = document.createElement("a");
    const params = new URLSearchParams({
        museum: artwork.museum,
        id: artwork.id
    });
    link.href = `./artwork.html?${params}`;

    const image = document.createElement("img");
    image.alt = artwork.title || "Saved artwork";
    image.loading = "lazy";
    image.addEventListener("error", () => {
        image.src = "./images/placeholder.svg";
    }, { once: true });
    image.src = artwork.image || "./images/placeholder.svg";

    const information = document.createElement("div");
    information.classList.add("artwork-card__info");

    const title = document.createElement("h3");
    title.textContent = artwork.title || "Untitled";

    const artist = document.createElement("p");
    artist.classList.add("artwork-card__artist");
    artist.textContent = artwork.artist || "Unknown artist";

    const date = document.createElement("p");
    date.classList.add("artwork-card__date");
    date.textContent = artwork.date || "Unknown date";

    const museum = document.createElement("p");
    museum.classList.add("artwork-card__museum");
    const museumName = artwork.museumName ||
        (artwork.museum === "met"
            ? "Metropolitan Museum of Art"
            : "Cleveland Museum of Art");
    museum.textContent = `Museum: ${museumName}`;

    information.append(title, museum, artist, date);
    link.append(image, information);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.classList.add("secondary-button", "collection-card__remove");
    removeButton.textContent = "Remove from favorites";
    removeButton.setAttribute("aria-label", `Remove ${artwork.title || "artwork"} from favorites`);
    removeButton.addEventListener("click", () => {
        if (!removeFavorite(artwork)) {
            status.textContent = "Favorites could not be updated in this browser.";
            return;
        }

        renderCollection();
        status.textContent = `${artwork.title || "Artwork"} removed from favorites.`;
    });

    card.append(link, removeButton);
    return card;
}

// Shows the current favorites immediately after every change.
export function renderCollection() {
    const gallery = document.querySelector("#collection-gallery");
    const status = document.querySelector("#collection-status");

    if (!gallery || !status) {
        return;
    }

    gallery.replaceChildren();

    const favorites = getFavorites();

    if (favorites.length === 0) {
        const message = document.createElement("p");
        message.classList.add("empty-state");
        message.textContent = "You have no favorite artworks yet. Explore the gallery to save some.";
        gallery.append(message);
        status.textContent = "No saved artworks.";
        return;
    }

    const fragment = document.createDocumentFragment();

    favorites.forEach(artwork => {
        fragment.append(createCollectionCard(artwork, status));
    });

    gallery.append(fragment);
    status.textContent = `Showing ${favorites.length} saved artwork${favorites.length === 1 ? "" : "s"}.`;
}
