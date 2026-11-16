
import dotenv from "dotenv"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const backendDirectory = dirname(fileURLToPath(import.meta.url))
const envPath = resolve(backendDirectory, ".env")
const envResult = dotenv.config({ path: envPath })
if (envResult.error && envResult.error.code !== "ENOENT") {
    throw envResult.error
}

const [{ default: app }, { default: connectDB }, { default: ensureAdminAccount }] = await Promise.all([
    import("./src/app.js"),
    import("./src/db/db.js"),
    import("./src/services/admin-bootstrap.service.js"),
])

const port = Number(process.env.PORT) || 3000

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
