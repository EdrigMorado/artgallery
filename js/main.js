import { loadHeaderFooter } from "./utils.mjs";
import { initGallery } from "./artwork-gallery.mjs";
import { initArtworkDetails } from "./artwork-details.mjs";
import { renderCollection } from "./collection.mjs";

async function initializeApp() {
    try {
        await loadHeaderFooter();
    } catch {
        const header = document.querySelector("#site-header");

        if (header) {
            header.textContent = "artGallery — Navigation unavailable.";
        }
    }
}

// Initializes the artwork gallery on the home page.
if (document.querySelector("#artwork-gallery")) {
    initGallery();
}

// Initializes the selected artwork on the details page.
if (document.querySelector("#artwork-details")) {
    initArtworkDetails();
}

if (document.querySelector("#collection-gallery")) {
    renderCollection();
}

initializeApp();
