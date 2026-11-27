// Retrieves and inserts a reusable HTML component.
export async function loadTemplate(path, selector) {
    const element = document.querySelector(selector);

    if (!element) {
        throw new Error(`Element not found: ${selector}`);
    }

    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(`Unable to load template: ${path}`);
    }

    element.innerHTML = await response.text();
}


// Loads the shared header and footer.
export async function loadHeaderFooter() {
    await Promise.all([
        loadTemplate("./partials/header.html", "#site-header"),
        loadTemplate("./partials/footer.html", "#site-footer")
    ]);
}