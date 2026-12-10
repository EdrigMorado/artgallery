const FAVORITES_KEY = "artgallery-favorites";

// Creates the same identity even when two museums use the same numeric ID.
export function getArtworkKey(artwork) {
    return `${artwork.museum}:${artwork.id}`;
}

// Reads valid saved artworks without letting damaged storage break the page.
export function getFavorites() {
    try {
        const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");

        if (!Array.isArray(saved)) {
            return [];
        }

        const keys = new Set();

        return saved.filter(artwork => {
            if (
                !artwork ||
                !["met", "cleveland"].includes(artwork.museum) ||
                !Number.isSafeInteger(artwork.id) ||
                artwork.id <= 0 ||
                keys.has(getArtworkKey(artwork))
            ) {
                return false;
            }

            keys.add(getArtworkKey(artwork));
            return true;
        });

    } catch {
        return [];
    }
}

// Saves only the artwork information needed to identify and display it later.
export function saveFavorite(artwork) {
    const favorites = getFavorites();

    if (favorites.some(item => getArtworkKey(item) === getArtworkKey(artwork))) {
        return true;
    }

    const savedArtwork = {
        id: artwork.id,
        museum: artwork.museum,
        museumName: artwork.museumName,
        title: artwork.title,
        artist: artwork.artist,
        date: artwork.date,
        year: artwork.year,
        category: artwork.category,
        image: artwork.image,
        largeImage: artwork.largeImage,
        medium: artwork.medium,
        dimensions: artwork.dimensions,
        culture: artwork.culture,
        description: artwork.description,
        sourceUrl: artwork.sourceUrl
    };

    try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites, savedArtwork]));
        return true;
    } catch {
        return false;
    }
}

export function removeFavorite(artwork) {
    const favorites = getFavorites().filter(
        item => getArtworkKey(item) !== getArtworkKey(artwork)
    );

    try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
        return true;
    } catch {
        return false;
    }
}

export function isFavorite(artwork) {
    return getFavorites().some(
        item => getArtworkKey(item) === getArtworkKey(artwork)
    );
}
