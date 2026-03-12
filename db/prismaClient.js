import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";

dotenv.config();

// Initialize the adapter with your connection string
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

// Pass the adapter into the PrismaClient constructor
const prisma = new PrismaClient({
  adapter,
  log: ["query"],
});

export default prisma;