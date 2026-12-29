
let engineInitialization = null;

async function initializeEngine() {
    if (engineInitialization) {
        return engineInitialization;
    }

    const documentUrl = chrome.runtime.getURL(
        "src/engine/offscreen.html"
    );

    engineInitialization = (async () => {
        try {
            const existingContexts = await chrome.runtime.getContexts({
                contextTypes: ["OFFSCREEN_DOCUMENT"],
                documentUrls: [documentUrl]
            });

            if (existingContexts.length > 0) {
                return;
            }

            await chrome.offscreen.createDocument({
                url: documentUrl,
                reasons: ["WORKERS"],
                justification:
                    "Run the bundled Stockfish worker for board analysis."
            });
        } catch (error) {
            throw new Error(
                `Failed to initialize chess engine: ${error.message}`
            );
        }
    })();

    try {
        await engineInitialization;
    } finally {
        engineInitialization = null;
    }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (
        message?.type !== "mateit-open-engine" ||
        !sender.tab
    ) {
        return;
    }

    initializeEngine()
        .then(() => {
            sendResponse({ ready: true });
        })
        .catch((error) => {
            sendResponse({
                ready: false,
                error: error.message
            });
        });

    return true;
});
