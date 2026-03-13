import express from "express"
import cors from "cors"
import dotenv from "dotenv"

import authRoutes from "./routes/authRoutes.js"
import mealRoutes from "./routes/mealRoutes.js"
import userRoutes from "./routes/userRoutes.js"
import attendanceRoutes from "./routes/attendanceRoutes.js"
import adminRoutes from "./routes/adminRoutes.js"

dotenv.config()

const app = express()

app.use(cors())
app.use(express.json())

app.use("/auth", authRoutes)
app.use("/meal", mealRoutes)
app.use("/user", userRoutes)
app.use("/attendance", attendanceRoutes)
app.use("/admin", adminRoutes)

app.listen(4000, () => {
  console.log("Server running on port 4000")
})