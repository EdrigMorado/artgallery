import {
    getMetArtwork,
    getClevelandArtwork,
    normalizeMetArtwork,
    normalizeClevelandArtwork
} from "./artwork-data.mjs";
import { openImagePreview } from "./image-preview.mjs";
import { createFavoriteButton } from "./collection.mjs";

// ============================================
// ARTWORK DETAILS
// ============================================

// Adds a detail only when the museum provides a value.
function addDetail(list, label, value) {
    if (typeof value !== "string" || !value.trim()) {
        return;
    }

    const term = document.createElement("dt");
    term.textContent = label;

    const description = document.createElement("dd");
    description.textContent = value;

    list.append(term, description);
}

// Displays the artwork returned by a museum.
function renderArtworkDetails(artwork) {
    const container = document.querySelector("#artwork-details");
    const title = document.querySelector("#artwork-title");

    if (!container || !title) {
        return;
    }

    title.textContent = artwork.title;

    const layout = document.createElement("div");
    layout.classList.add("artwork-detail-layout");

    const imagePanel = document.createElement("div");
    imagePanel.classList.add("artwork-image-panel");

    const image = document.createElement("img");
    image.alt = artwork.title;
    image.decoding = "async";
    image.addEventListener("error", () => {
        image.src = "./images/placeholder.svg";
    }, { once: true });
    image.src = artwork.largeImage || artwork.image || "./images/placeholder.svg";
    const previewButton = document.createElement("button");
    previewButton.type = "button";
    previewButton.classList.add("artwork-image-panel__preview");
    previewButton.setAttribute("aria-label", `Preview image of ${artwork.title}`);
    previewButton.addEventListener("click", () => openImagePreview(artwork));
    previewButton.append(image);
    imagePanel.append(previewButton);
    imagePanel.append(createFavoriteButton(artwork, document.querySelector("#favorite-status")));

    const information = document.createElement("div");
    information.classList.add("artwork-information");

    const details = document.createElement("dl");
    addDetail(details, "Artist", artwork.artist);
    addDetail(details, "Creation date", artwork.date);
    addDetail(details, "Museum", artwork.museumName);
    addDetail(details, "Category", artwork.category);
    addDetail(details, "Materials or technique", artwork.medium);
    addDetail(details, "Dimensions", artwork.dimensions);
    addDetail(details, "Cultural origin", artwork.culture);
    information.append(details);

    layout.append(imagePanel, information);
    container.replaceChildren(layout);

    if (typeof artwork.description === "string" && artwork.description.trim()) {
        const section = document.createElement("section");
        section.classList.add("artwork-description");

        const heading = document.createElement("h2");
        heading.textContent = "Historical description";

        const paragraph = document.createElement("p");
        paragraph.textContent = artwork.description;

        section.append(heading, paragraph);
        container.append(section);
    }
}

// Loads the artwork identified in the page URL.
export async function initArtworkDetails() {
    const container = document.querySelector("#artwork-details");
    const status = document.querySelector("#artwork-status");

    if (!container || !status) {
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const museum = params.get("museum");
    const idText = params.get("id");
    const id = Number(idText);

    if (
        !["met", "cleveland"].includes(museum) ||
        !idText ||
        !/^\d+$/.test(idText) ||
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        status.textContent = "Invalid artwork link. Please return to the gallery and select an artwork.";
        return;
    }

    status.textContent = "Loading artwork details...";
    container.setAttribute("aria-busy", "true");

    try {
        const data = museum === "met"
            ? await getMetArtwork(id)
            : await getClevelandArtwork(id);

        if (!data || (museum === "met" && data.objectID !== id)) {
            throw new Error("Artwork not found");
        }

        const artwork = museum === "met"
            ? normalizeMetArtwork(data)
            : normalizeClevelandArtwork(data);

        renderArtworkDetails(artwork);
        status.textContent = "";
        document.title = `${artwork.title} | artGallery`;

    } catch {
        status.textContent = "Unable to load this artwork. Please try again later or return to the gallery.";

    } finally {
        container.setAttribute("aria-busy", "false");
    }
}
