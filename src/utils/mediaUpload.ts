const MEDIA_URL = "https://media.pollinations.ai";
const UNLISTED_IMAGE = "#unlisted";

/** Generated media stays unlisted until the player chooses Upload & Save. */
function isGalleryUrl(url: string): boolean {
    try {
        const parsed = new URL(url);
        return parsed.origin === MEDIA_URL && parsed.hash !== UNLISTED_IMAGE;
    } catch {
        return false;
    }
}

export async function generateImage(
    prompt: string,
    width: number,
    height: number,
    apiKey?: string | null,
): Promise<string> {
    if (!apiKey) return "";

    const url = new URL(
        `https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}`,
    );
    url.search = new URLSearchParams({
        model: "flux",
        width: String(width),
        height: String(height),
        seed: String(Math.floor(Math.random() * 2_147_483_647)),
    }).toString();

    try {
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${apiKey}` },
        });
        if (!response.ok) return "";
        const link = response.headers
            .get("Link")
            ?.match(/^<([^>]+)>; rel="enclosure"$/)?.[1];
        await response.body?.cancel();
        return link && new URL(link).origin === MEDIA_URL
            ? `${link}${UNLISTED_IMAGE}`
            : "";
    } catch {
        return "";
    }
}

/**
 * Upload a generated image to the public AI Dungeon Master media gallery.
 * Returns the stored media URL on success, or the original URL on any error.
 * Skips upload if already a gallery URL (idempotent).
 */
export async function uploadToMedia(
    genUrl: string,
    apiKey: string,
): Promise<string> {
    if (!genUrl || isGalleryUrl(genUrl)) return genUrl;

    try {
        const response = await fetch(genUrl);
        if (!response.ok) return genUrl;

        const blob = await response.blob();
        const formData = new FormData();
        formData.append("file", blob, "ai-dungeon-image");
        formData.append("tags", "ai-dungeon-master");

        const uploadRes = await fetch(`${MEDIA_URL}/upload`, {
            method: "POST",
            headers: { Authorization: `Bearer ${apiKey}` },
            body: formData,
        });

        if (!uploadRes.ok) return genUrl;

        const data = await uploadRes.json();
        return data.url || genUrl;
    } catch {
        return genUrl;
    }
}

/**
 * Count how many images in the game state have yet to be published in the gallery.
 * Used to show the user how many images will be uploaded on save.
 */
export function countPendingUploads(gameState: {
    character: { avatar: string } | null;
    currentScene: { image: string };
    storyHistory: { image: string }[];
    inventory: { image: string }[];
}): number {
    let count = 0;

    if (
        gameState.character?.avatar &&
        !isGalleryUrl(gameState.character.avatar)
    ) {
        count++;
    }

    if (
        gameState.currentScene?.image &&
        !isGalleryUrl(gameState.currentScene.image)
    ) {
        count++;
    }

    for (const entry of gameState.storyHistory) {
        if (entry.image && !isGalleryUrl(entry.image)) count++;
    }

    for (const item of gameState.inventory) {
        if (item.image && !isGalleryUrl(item.image)) count++;
    }

    return count;
}
