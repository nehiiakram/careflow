export function errorHandler(error, _req, res, _next) {
    if (res.headersSent) return

    if (error.name === "ValidationError") {
        return res.status(400).json({ message: error.message })
    }
    if (error.name === "CastError") {
        return res.status(400).json({ message: "The requested record is invalid." })
    }
    if (error.code === 11000) {
        return res.status(409).json({ message: "An account with this email already exists." })
    }

    console.error("API error:", error)
    return res.status(error.statusCode || 500).json({
        message: error.statusCode ? error.message : "Something went wrong. Please try again.",
    })
}
