import { Router } from "express"
import jwt from "jsonwebtoken"
import User from "../models/user.model.js"
import { authenticate } from "../middleware/auth.middleware.js"

const router = Router()
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function createToken(user) {
    if (!process.env.JWT_SECRET) {
        const error = new Error("Authentication is not configured on the server.")
        error.statusCode = 500
        throw error
    }
    return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" })
}

function publicUser(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        specialization: user.specialization,
        experience: user.experience,
        isActive: user.isActive,
    }
}

router.post("/register", async (req, res) => {
    const { name, email, password } = req.body
    if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim()) {
        return res.status(400).json({ message: "Name and email are required." })
    }
    if (!emailPattern.test(email.trim())) {
        return res.status(400).json({ message: "Enter a valid email address." })
    }
    if (typeof password !== "string" || password.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters." })
    }

    const user = await User.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: "patient",
    })
    return res.status(201).json({ token: createToken(user), user: publicUser(user) })
})

router.post("/login", async (req, res) => {
    const { email, password } = req.body
    if (typeof email !== "string" || typeof password !== "string") {
        return res.status(400).json({ message: "Enter your email and password." })
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password")
    if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json({ message: "The email or password you entered is incorrect." })
    }
    if (!user.isActive) {
        return res.status(403).json({ message: "This account has been deactivated. Please contact the clinic." })
    }
    return res.status(200).json({ token: createToken(user), user: publicUser(user) })
})

router.get("/me", authenticate, (req, res) => {
    return res.json({ user: publicUser(req.user) })
})

export default router
