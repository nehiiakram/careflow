import User from "../models/user.model.js"

let bootstrapPromise

async function createAdminIfMissing() {
    const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env
    if (!ADMIN_EMAIL?.trim() || !ADMIN_PASSWORD?.trim()) {
        console.warn("Admin bootstrap skipped: configure ADMIN_EMAIL and ADMIN_PASSWORD in the backend environment.")
        return
    }

    const email = ADMIN_EMAIL.trim().toLowerCase()
    const existingUser = await User.findOne({ email })
    if (existingUser) {
        if (existingUser.role !== "admin") {
            console.error("Admin bootstrap could not use ADMIN_EMAIL because that email belongs to a non-admin account.")
        }
        return
    }

    await User.create({
        name: ADMIN_NAME?.trim() || "Clinic Administrator",
        email,
        password: ADMIN_PASSWORD,
        role: "admin",
    })
    console.log("Admin account created from the configured environment.")
}

export default function ensureAdminAccount() {
    if (!bootstrapPromise) {
        bootstrapPromise = createAdminIfMissing().catch((error) => {
            bootstrapPromise = undefined
            throw error
        })
    }
    return bootstrapPromise
}
