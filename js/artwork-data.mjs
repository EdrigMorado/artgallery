// Metropolitan Museum of Art API endpoints.
const MET_BASE_URL = "https://collectionapi.metmuseum.org/public/collection";

const MET_SEARCH_URL = `${MET_BASE_URL}/v1.1/search`;
const MET_OBJECTS_URL = `${MET_BASE_URL}/v1/objects`;


// Fetches and parses JSON data from an API.
async function fetchJSON(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
    }

    return await response.json();
}


// Searches for artwork IDs in the Metropolitan Museum.
export async function searchMetArtworks(
    query = "",
    limit = 8,
    offset = 0
) {
    const url = new URL(MET_SEARCH_URL);

    url.searchParams.set("hasImages", "true");
    url.searchParams.set("limit", limit);
    url.searchParams.set("offset", offset);

    if (query.trim()) {
        url.searchParams.set("q", query.trim());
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


// Retrieves multiple artworks from a search.
export async function getMetArtworks(
    query = "",
    limit = 8,
    offset = 0
) {
    const results = await searchMetArtworks(
        query,
        limit,
        offset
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