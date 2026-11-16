
import dotenv from "dotenv"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const backendDirectory = dirname(fileURLToPath(import.meta.url))
const envPath = resolve(backendDirectory, ".env")
const envResult = dotenv.config({ path: envPath })
if (envResult.error && envResult.error.code !== "ENOENT") {
    throw envResult.error
}

const [{ default: app }, { default: connectDB }, { default: User }] = await Promise.all([
    import("./src/app.js"),
    import("./src/db/db.js"),
    import("./src/models/user.model.js"),
])

const port = Number(process.env.PORT) || 3000

async function ensureAdminAccount() {
    const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env
    if (!ADMIN_EMAIL?.trim() || !ADMIN_PASSWORD?.trim()) {
        console.warn(`Admin bootstrap skipped: set ADMIN_EMAIL and ADMIN_PASSWORD in ${envPath}.`)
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

async function startServer() {
    try {
        await connectDB()
        await ensureAdminAccount()

        app.listen(port, () => {
            console.log(`Clinic API listening on port ${port}`)
        })
    } catch (error) {
        if (error?.code === "MISSING_MONGO_URI") {
            console.error("Server start error:", error.message)
        } else {
            console.error("Server start error: backend startup failed. Check the configured MongoDB connection.")
        }
        process.exitCode = 1
    }
}

startServer()
