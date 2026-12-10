// ============================================
// API ENDPOINTS
// ============================================

// Metropolitan Museum of Art API endpoints.
const MET_BASE_URL = "https://collectionapi.metmuseum.org/public/collection";

const MET_SEARCH_URL = `${MET_BASE_URL}/v1.1/search`;
const MET_OBJECTS_URL = `${MET_BASE_URL}/v1/objects`;

// Cleveland Museum of Art API endpoint.
const CLEVELAND_BASE_URL = "https://openaccess-api.clevelandart.org/api/artworks";

// ============================================
// SHARED UTILITIES
// ============================================

// Fetches and parses JSON data from an API.
async function fetchJSON(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
    }

    return await response.json();
}

// ============================================
// METROPOLITAN MUSEUM API
// ============================================

// Searches for artwork IDs in the Metropolitan Museum.
export async function searchMetArtworks(
    query = "",
    limit = 8,
    offset = 0,
    category = ""
) {
    const url = new URL(MET_SEARCH_URL);

    url.searchParams.set("hasImages", "true");
    url.searchParams.set("limit", limit);
    url.searchParams.set("offset", offset);

    if (query.trim()) {
        url.searchParams.set("q", query.trim());
    }

    if (category) {
        url.searchParams.set("medium", category);
    }

    const data = await fetchJSON(url);

    return {
        total: data.total ?? 0,
        objectIDs: data.objectIDs ?? []
    };
}

// Retrieves detailed information about a single artwork.
export async function getMetArtwork(id) {
    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error("Invalid artwork ID");
    }

    return await fetchJSON(`${MET_OBJECTS_URL}/${id}`);
}

// Retrieves multiple artworks from the Metropolitan Museum.
export async function getMetArtworks(
    query = "",
    limit = 8,
    offset = 0,
    category = ""
) {
    const results = await searchMetArtworks(
        query,
        limit,
        offset,
        category
    );

    const artworks = [];

    for (const id of results.objectIDs) {
        try {
            const artwork = await getMetArtwork(id);

            artworks.push(artwork);

        } catch {
            // Keep the remaining results if an artwork fails.
            continue;
        }
    }

    if (results.objectIDs.length > 0 && artworks.length === 0) {
        throw new Error("Unable to retrieve Met artworks");
    }

    return artworks;
}

// ============================================
// CLEVELAND MUSEUM API
// ============================================

// Searches for artworks in the Cleveland Museum.
export async function searchClevelandArtworks(
    query = "",
    limit = 8,
    offset = 0,
    category = ""
) {
    const url = new URL(CLEVELAND_BASE_URL);

    url.searchParams.set("has_image", "1");
    url.searchParams.set("cc0", "1");
    url.searchParams.set("limit", limit);
    url.searchParams.set("skip", offset);

    if (query.trim()) {
        url.searchParams.set("q", query.trim());
    }

    if (category) {
        url.searchParams.set("type", category);
    }

    const data = await fetchJSON(url);

    return {
        total: data.info?.total ?? 0,
        artworks: data.data ?? []
    };
}


// Retrieves detailed information about a single Cleveland artwork.
export async function getClevelandArtwork(id) {
    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error("Invalid artwork ID");
    }

    const url = new URL(`${CLEVELAND_BASE_URL}/${id}`);

    // Works around the observed CORS issue.
    url.searchParams.set("indent", "1");

    const data = await fetchJSON(url);

    if (!data.data || data.data.id !== id) {
        throw new Error("Artwork not found");
    }

    return data.data;
}


// Retrieves multiple artworks from Cleveland.
export async function getClevelandArtworks(
    query = "",
    limit = 8,
    offset = 0,
    category = ""
) {
    const results = await searchClevelandArtworks(
        query,
        limit,
        offset,
        category
    );

    return results.artworks;
}

// ============================================
// DATA NORMALIZATION
// ============================================

// Converts a Metropolitan artwork into a common format.
export function normalizeMetArtwork(artwork) {
    return {
        id: artwork.objectID,
        museum: "met",
        museumName: "Metropolitan Museum of Art",
        title: artwork.title || "Untitled",
        artist: artwork.artistDisplayName || "Unknown artist",
        date: artwork.objectDate || "Unknown date",
        year: artwork.objectBeginDate ?? null,
        category: artwork.objectName || "Uncategorized",
        department: artwork.department || "",
        image: artwork.primaryImageSmall || artwork.primaryImage || "",
        largeImage: artwork.primaryImage || artwork.primaryImageSmall || "",
        medium: artwork.medium || "",
        dimensions: artwork.dimensions || "",
        culture: artwork.culture || "",
        description: "",
        sourceUrl: artwork.objectURL || ""
    };
}

// Converts a Cleveland artwork into a common format.
export function normalizeClevelandArtwork(artwork) {
    return {
        id: artwork.id,
        museum: "cleveland",
        museumName: "Cleveland Museum of Art",
        title: artwork.title || "Untitled",
        artist: artwork.creators
            ?.map(creator => creator.description)
            .filter(Boolean)
            .join("; ") || "Unknown artist",
        date: artwork.creation_date || "Unknown date",
        year: artwork.creation_date_earliest ?? null,
        category: artwork.type || "Uncategorized",
        department: artwork.department || "",
        image: artwork.images?.web?.url || "",
        largeImage: artwork.images?.print?.url
            || artwork.images?.web?.url || "",
        medium: artwork.technique || "",
        dimensions: artwork.measurements || "",
        culture: Array.isArray(artwork.culture)
            ? artwork.culture.join(", ")
            : artwork.culture || "",
        description: artwork.description || "",
        sourceUrl: artwork.url || ""
    };
}

// Retrieves and combines normalized artworks from both museums.
export async function getCombinedArtworks(
    query = "",
    limit = 4,
    offset = 0,
    category = { met: "", cleveland: "" }
) {
    const [metResult, clevelandResult] =
        await Promise.allSettled([
            getMetArtworks(
                query,
                limit,
                offset,
                category.met
            ),

            getClevelandArtworks(
                query,
                limit,
                offset,
                category.cleveland
            )
        ]);

    const metArtworks = metResult.status === "fulfilled"
        ? metResult.value.map(normalizeMetArtwork)
        : [];

    const clevelandArtworks =
        clevelandResult.status === "fulfilled"
            ? clevelandResult.value.map(normalizeClevelandArtwork)
            : [];

    if (
        metResult.status === "rejected" &&
        clevelandResult.status === "rejected"
    ) {
        throw new Error("Unable to retrieve museum artworks");
    }

    return [...metArtworks, ...clevelandArtworks];
}

// Retrieves artworks using the selected museum and category.
export async function getArtworksByMuseum(
    museum = "all",
    query = "",
    limit = 4,
    offset = 0,
    category = { met: "", cleveland: "" }
) {
    switch (museum) {
        case "met": {
            const artworks = await getMetArtworks(
                query,
                limit,
                offset,
                category.met
            );

            return artworks.map(normalizeMetArtwork);
        }

        case "cleveland": {
            const artworks = await getClevelandArtworks(
                query,
                limit,
                offset,
                category.cleveland
            );

            return artworks.map(normalizeClevelandArtwork);
        }

        case "all":
            return getCombinedArtworks(
                query,
                limit,
                offset,
                category
            );

        default:
            throw new Error("Invalid museum selection");
    }
}

// Loads the available artwork categories.
export async function getCategories() {
    const url = new URL(
        "../data/categories.json",
        import.meta.url
    );

    return fetchJSON(url);
}