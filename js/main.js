import { loadHeaderFooter } from "./utils.mjs";
import { initGallery } from "./artwork-gallery.mjs";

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

initializeApp();
