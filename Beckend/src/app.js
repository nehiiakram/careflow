
import "dotenv/config"
import express from "express"
import postModel from "./models/post.model.js"
import multer from "multer"
import uploadFile from "../services/storage.service.js"
import cors from "cors"
import connectDB from "./db/db.js"
import ensureAdminAccount from "./services/admin-bootstrap.service.js"
import authRoutes from "./routes/auth.routes.js"
import doctorRoutes from "./routes/doctor.routes.js"
import appointmentRoutes from "./routes/appointment.routes.js"
import adminRoutes from "./routes/admin.routes.js"
import { errorHandler } from "./middleware/error.middleware.js"

const app = express()

const configuredOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(",").map((origin) => origin.trim()).filter(Boolean)
    : []
const allowedOrigins = [...new Set([
    ...configuredOrigins,
    "https://careflow-s1y3.vercel.app",
    "http://localhost:5173",
])]
const corsOptions = {
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    optionsSuccessStatus: 204,
}

app.options(/.*/, cors(corsOptions))
app.use(cors(corsOptions))
app.use(express.json())

const storage = multer.memoryStorage()
const upload = multer({ storage: storage })

app.get("/api/health", (_req, res) => res.status(200).json({ status: "ok" }))
app.use(async (_req, _res, next) => {
    try {
        await connectDB()
        await ensureAdminAccount()
        next()
    } catch (error) {
        next(error)
    }
})

app.use("/api/auth", authRoutes)
app.use("/api/doctors", doctorRoutes)
app.use("/api/appointments", appointmentRoutes)
app.use("/api/admin", adminRoutes)

app.get('/posts', async(req, res) => {
   const post = await postModel.find()

   res.status(200).json({
      message: "Posts fetched sucessfully",
      post
   })
})

app.post('/posts', upload.single("image"), async(req, res) => {
    const data = req.body
    const imgBuffer = req.file.buffer

    console.log(data, imgBuffer)

    const result = await uploadFile(imgBuffer)
    console.log(result)

    const post = await postModel.create({
       image: result.url,
       desc: data.desc
    })

    res.status(201).json({
       messgae: "Post created sucessfully",
       post
    })
})

app.use(errorHandler)

export default app
