import { getCombinedArtworks } from "./artwork-data.mjs";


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


// ============================================
// GALLERY INITIALIZATION
// ============================================

// Loads artworks when the home page opens.
export async function initGallery() {
    const gallery = document.querySelector("#artwork-gallery");
    const status = document.querySelector("#gallery-status");

    if (!gallery || !status) {
        return;
    }

    status.textContent = "Loading artworks...";
    gallery.setAttribute("aria-busy", "true");

    try {
        const artworks = await getCombinedArtworks("", 4);

        const validArtworks = artworks.filter(
            artwork => Number.isSafeInteger(artwork.id)
                && artwork.id > 0
        );

        renderGallery(validArtworks);

        if (validArtworks.length === 0) {
            status.textContent = "No artworks found.";
            return;
        }

        status.textContent =
            `Showing ${validArtworks.length} artworks.`;

    } catch {
        status.textContent =
            "Unable to load artworks. Please try again later.";

    } finally {
        gallery.setAttribute("aria-busy", "false");
    }
}