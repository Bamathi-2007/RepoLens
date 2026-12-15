function errorHandler(error, req, res, next) {
    if (res.headersSent) return next(error);
    if (error.statusCode && error.code && error.code !== 11000) {
        return res.status(error.statusCode).json({ success: false, error: { code: error.code, message: error.message } });
    }
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ success: false, error: { message: "Request body must contain valid JSON." } });
    }
    if (error.type === "entity.too.large") {
        return res.status(413).json({ success: false, error: { message: "Request body is too large." } });
    }
    if (error.name === "ValidationError") {
        return res.status(400).json({ success: false, error: { message: "Request data failed validation." } });
    }
    // Do not expose database details, stack traces, or environment values to API clients.
    console.error("API request failed:", error.name || "Error");
    return res.status(500).json({ success: false, error: { message: "An unexpected server error occurred." } });
}

module.exports = errorHandler;
