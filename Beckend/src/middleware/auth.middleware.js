import jwt from "jsonwebtoken"
import User from "../models/user.model.js"

export async function authenticate(req, res, next) {
    const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
    if (!token) {
        return res.status(401).json({ message: "Please sign in to continue." })
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).json({ message: "Authentication is not configured on the server." })
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET)
        const user = await User.findById(payload.sub)
        if (!user || !user.isActive) {
            return res.status(401).json({ message: "This account is unavailable. Please contact the clinic." })
        }
        req.user = user
        return next()
    } catch (error) {
        if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
            return res.status(401).json({ message: "Your session has expired. Please sign in again." })
        }
        return next(error)
    }
}

export function allowRoles(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: "You do not have permission to perform this action." })
        }
        return next()
    }
}
