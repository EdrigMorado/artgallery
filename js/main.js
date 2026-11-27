import { loadHeaderFooter } from "./utils.mjs";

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

initializeApp();