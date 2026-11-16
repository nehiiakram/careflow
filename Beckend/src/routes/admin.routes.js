import { Router } from "express"
import mongoose from "mongoose"
import Appointment from "../models/appointment.model.js"
import User from "../models/user.model.js"
import { allowRoles, authenticate } from "../middleware/auth.middleware.js"

const router = Router()
router.use(authenticate, allowRoles("admin"))
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

router.get("/users", async (_req, res) => {
    const users = await User.find().select("-password").sort({ createdAt: -1 })
    return res.json({ users })
})

router.post("/doctors", async (req, res) => {
    const { name, email, password, specialization, experience } = req.body
    if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim()) {
        return res.status(400).json({ message: "Doctor name and email are required." })
    }
    if (!emailPattern.test(email.trim())) {
        return res.status(400).json({ message: "Enter a valid email address." })
    }
    if (typeof password !== "string" || password.length < 8) {
        return res.status(400).json({ message: "Temporary password must be at least 8 characters." })
    }
    if (typeof specialization !== "string" || !specialization.trim()) {
        return res.status(400).json({ message: "Doctor specialization is required." })
    }
    const years = Number(experience)
    if (!Number.isFinite(years) || years < 0) {
        return res.status(400).json({ message: "Enter a valid number of years of experience." })
    }

    const doctor = await User.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: "doctor",
        specialization: specialization.trim(),
        experience: years,
    })
    return res.status(201).json({ user: doctor })
})

router.patch("/users/:id/status", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "The requested user is invalid." })
    }
    if (typeof req.body.isActive !== "boolean") {
        return res.status(400).json({ message: "Choose whether this account should be active." })
    }
    const user = await User.findOneAndUpdate(
        { _id: req.params.id, role: { $in: ["doctor", "patient"] } },
        { isActive: req.body.isActive },
        { returnDocument: "after", runValidators: true },
    ).select("-password")
    if (!user) return res.status(404).json({ message: "User not found or cannot be changed." })
    return res.json({ user })
})

router.delete("/users/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "The requested user is invalid." })
    }
    const user = await User.findOneAndDelete({
        _id: req.params.id,
        role: { $in: ["doctor", "patient"] },
    })
    if (!user) return res.status(404).json({ message: "User not found or cannot be deleted." })
    await Appointment.deleteMany({ $or: [{ patient: user.id }, { doctor: user.id }] })
    return res.json({ message: "User and related appointments have been deleted." })
})

router.get("/appointments", async (_req, res) => {
    const appointments = await Appointment.find()
        .populate("patient", "name email")
        .populate("doctor", "name email specialization")
        .sort({ appointmentDate: -1, appointmentTime: -1 })
    return res.json({ appointments })
})

router.get("/stats", async (_req, res) => {
    const [patients, doctors, appointments, pending, approved] = await Promise.all([
        User.countDocuments({ role: "patient" }),
        User.countDocuments({ role: "doctor" }),
        Appointment.countDocuments(),
        Appointment.countDocuments({ status: "pending" }),
        Appointment.countDocuments({ status: "approved" }),
    ])
    return res.json({ stats: { patients, doctors, appointments, pending, approved } })
})

export default router
