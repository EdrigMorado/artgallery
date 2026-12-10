import { isFavorite, saveFavorite, removeFavorite, getArtworkKey } from "./storage.mjs";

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
