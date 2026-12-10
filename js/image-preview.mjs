let dialog;
let previewImage;
let previewStatus;
let previousFocus;

// Creates one preview dialog for both the gallery and details page.
function createPreview() {
    if (dialog) {
        return;
    }

    dialog = document.createElement("dialog");
    dialog.classList.add("image-preview");
    dialog.setAttribute("aria-label", "Artwork image preview");

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.classList.add("image-preview__close");
    closeButton.setAttribute("aria-label", "Close image preview");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", () => dialog.close());

    previewImage = document.createElement("img");
    previewImage.alt = "";
    previewImage.addEventListener("error", () => {
        if (!dialog.open || !previewImage.getAttribute("src")) {
            return;
        }

        previewImage.hidden = true;
        previewStatus.textContent = "This image could not be loaded.";
    });

    previewStatus = document.createElement("p");
    previewStatus.classList.add("image-preview__status");
    previewStatus.setAttribute("role", "status");

    dialog.append(closeButton, previewImage, previewStatus);
    dialog.addEventListener("click", event => {
        if (event.target === dialog) {
            dialog.close();
        }
    });
    dialog.addEventListener("close", () => {
        previousFocus?.focus();
    });
    document.body.append(dialog);
}

// Opens the best available image without changing the current page.
export function openImagePreview(artwork) {
    createPreview();

    previousFocus = document.activeElement;
    previewStatus.textContent = "";
    previewImage.hidden = false;
    previewImage.alt = artwork.title || "Artwork image";
    previewImage.removeAttribute("src");

    const source = artwork.largeImage || artwork.image;

    if (source) {
        previewImage.src = source;
    } else {
        previewImage.hidden = true;
        previewStatus.textContent = "No image is available for this artwork.";
    }

    dialog.showModal();
    dialog.querySelector("button").focus();
}
