const express = require("express");
const crypto = require("crypto");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const BASE_URL =
    process.env.BASE_URL || `http://localhost:${PORT}`;

// Store shortened URLs in memory
const urls = new Map();
const codesByUrl = new Map();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// List all shortened URLs
app.get("/api/urls", (req, res) => {
    const shortenedUrls = Array.from(urls, ([code, originalUrl]) => ({
        originalUrl,
        shortUrl: `${BASE_URL}/${code}`
    }));

    res.json(shortenedUrls);
});

// Generate a unique six-character code
function generateCode(url) {
    const existingCode = codesByUrl.get(url);

    if (existingCode) {
        return existingCode;
    }

    let code;

    do {
        code = crypto.randomBytes(3).toString("hex");
    } while (urls.has(code));

    return code;
}

// Create a shortened URL
app.post("/api/shorten", (req, res) => {
    const { url } = req.body || {};

    let originalUrl;

    try {
        originalUrl = new URL(url);

        if (!["http:", "https:"].includes(originalUrl.protocol)) {
            throw new Error("Invalid protocol");
        }
    } catch {
        return res.status(400).json({
            error: "Please provide a valid HTTP or HTTPS URL."
        });
    }

    if (codesByUrl.has(originalUrl.href)) {
        const existingCode = codesByUrl.get(originalUrl.href);

        return res.status(200).json({
            originalUrl: originalUrl.href,
            shortUrl: `${BASE_URL}/${existingCode}`,
            existing: true
        });
    } else {
        const code = generateCode(originalUrl.href);

        urls.set(code, originalUrl.href);
        codesByUrl.set(originalUrl.href, code);

        res.status(201).json({
            originalUrl: originalUrl.href,
            shortUrl: `${BASE_URL}/${code}`,
            existing: false
        });
    }
});

// Redirect to the original URL
app.get("/:code", (req, res) => {
    const originalUrl = urls.get(req.params.code);

    if (!originalUrl) {
        return res.status(404).send("URL not found.");
    }

    res.redirect(302, originalUrl);
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server running at ${BASE_URL}`);
});