import { Router } from "express"
import User from "../models/user.model.js"
import { authenticate } from "../middleware/auth.middleware.js"

const router = Router()

router.use(authenticate)

router.get("/", async (req, res) => {
    const filter = { role: "doctor", isActive: true }
    const search = typeof req.query.search === "string" ? req.query.search.trim() : ""
    const specialization = typeof req.query.specialization === "string" ? req.query.specialization.trim() : ""
    if (search) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" }
    if (specialization && specialization !== "All specializations") {
        filter.specialization = specialization
    }

    const doctors = await User.find(filter)
        .select("name email specialization experience")
        .sort({ name: 1 })
    return res.json({ doctors })
})

router.get("/:id", async (req, res) => {
    const doctor = await User.findOne({ _id: req.params.id, role: "doctor", isActive: true })
        .select("name email specialization experience")
    if (!doctor) return res.status(404).json({ message: "Doctor not found." })
    return res.json({ doctor })
})

export default router
