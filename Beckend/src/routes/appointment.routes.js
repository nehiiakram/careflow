import { Router } from "express"
import mongoose from "mongoose"
import Appointment from "../models/appointment.model.js"
import User from "../models/user.model.js"
import { allowRoles, authenticate } from "../middleware/auth.middleware.js"

const router = Router()
router.use(authenticate)

router.post("/", allowRoles("patient"), async (req, res) => {
    const { doctor: doctorId, appointmentDate, appointmentTime, reason } = req.body
    if (!mongoose.isValidObjectId(doctorId)) {
        return res.status(400).json({ message: "Choose a valid doctor." })
    }
    if (typeof appointmentDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
        return res.status(400).json({ message: "Choose a valid appointment date." })
    }
    if (typeof appointmentTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(appointmentTime)) {
        return res.status(400).json({ message: "Choose a valid appointment time." })
    }
    if (typeof reason !== "string" || !reason.trim()) {
        return res.status(400).json({ message: "Please tell us the reason for your visit." })
    }
    const date = new Date(`${appointmentDate}T00:00:00.000Z`)
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
    const appointmentStart = new Date(`${appointmentDate}T${appointmentTime}:00`)
    if (
        Number.isNaN(date.getTime())
        || date.toISOString().slice(0, 10) !== appointmentDate
        || appointmentDate < today
        || appointmentStart < now
    ) {
        return res.status(400).json({ message: "Appointments cannot be booked in the past." })
    }

    const doctor = await User.findOne({ _id: doctorId, role: "doctor", isActive: true })
    if (!doctor) return res.status(404).json({ message: "This doctor is not available." })

    const conflictingTime = { appointmentDate: date, appointmentTime, status: { $in: ["pending", "approved"] } }
    const patientConflict = await Appointment.exists({ ...conflictingTime, patient: req.user.id, doctor: doctor.id })
    if (patientConflict) {
        return res.status(409).json({ message: "You already have an appointment with this doctor at that time." })
    }
    const doctorConflict = await Appointment.exists({ ...conflictingTime, doctor: doctor.id })
    if (doctorConflict) {
        return res.status(409).json({ message: "This appointment time is no longer available. Please choose another." })
    }

    const appointment = await Appointment.create({
        patient: req.user.id,
        doctor: doctor.id,
        appointmentDate: date,
        appointmentTime,
        reason: reason.trim(),
    })
    await appointment.populate([
        { path: "doctor", select: "name specialization experience" },
        { path: "patient", select: "name email" },
    ])
    return res.status(201).json({ appointment })
})

router.get("/my", allowRoles("patient"), async (req, res) => {
    const appointments = await Appointment.find({ patient: req.user.id })
        .populate("doctor", "name specialization experience")
        .sort({ appointmentDate: -1, appointmentTime: -1 })
    return res.json({ appointments })
})

router.get("/doctor", allowRoles("doctor"), async (req, res) => {
    const appointments = await Appointment.find({ doctor: req.user.id })
        .populate("patient", "name email")
        .sort({ appointmentDate: 1, appointmentTime: 1 })
    return res.json({ appointments })
})

router.patch("/:id/status", allowRoles("doctor"), async (req, res) => {
    const { status } = req.body
    if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Appointment status must be approved or rejected." })
    }
    const appointment = await Appointment.findOne({ _id: req.params.id, doctor: req.user.id })
    if (!appointment) return res.status(404).json({ message: "Appointment not found." })
    if (appointment.status !== "pending") {
        return res.status(409).json({ message: "Only pending appointments can be updated." })
    }
    if (status === "approved") {
        const conflict = await Appointment.exists({
            _id: { $ne: appointment.id },
            doctor: req.user.id,
            appointmentDate: appointment.appointmentDate,
            appointmentTime: appointment.appointmentTime,
            status: "approved",
        })
        if (conflict) {
            return res.status(409).json({ message: "You already have an approved appointment at this time." })
        }
    }
    appointment.status = status
    await appointment.save()
    await appointment.populate("patient", "name email")
    return res.json({ appointment })
})

router.patch("/:id/cancel", allowRoles("patient"), async (req, res) => {
    const appointment = await Appointment.findOne({ _id: req.params.id, patient: req.user.id })
    if (!appointment) return res.status(404).json({ message: "Appointment not found." })
    if (appointment.status !== "pending") {
        return res.status(409).json({ message: "Only pending appointments can be cancelled." })
    }
    appointment.status = "cancelled"
    await appointment.save()
    await appointment.populate("doctor", "name specialization experience")
    return res.json({ appointment })
})

export default router
