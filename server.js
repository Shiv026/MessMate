import express from "express"
import cors from "cors"
import dotenv from "dotenv"

import authRoutes from "./routes/authRoutes.js"
import mealRoutes from "./routes/mealRoutes.js"
import userRoutes from "./routes/userRoutes.js"

dotenv.config()

const app = express()

app.use(cors())
app.use(express.json())

app.use("/auth", authRoutes)
app.use("/meal", mealRoutes)
app.use("/user", userRoutes)

app.listen(4000, () => {
  console.log("Server running on port 4000")
})