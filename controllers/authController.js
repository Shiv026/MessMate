import prisma from "../db/prismaClient.js"
import bcrypt from "bcrypt"
import jwt from 'jsonwebtoken';

export const registerUser = async (req, res) => {
  try {
    const name = req.body.name?.trim()
    const collegeEmail = req.body.collegeEmail?.trim().toLowerCase()
    const password = req.body.password
    const hostel = req.body.hostel?.trim()
    const roomNumber = req.body.roomNumber?.trim()

    if (!name || !collegeEmail || !password || !hostel || !roomNumber) {
      return res.status(400).json({ message: "All fields are required" })
    }

    const emailRegex = /^[0-9]{11}@stu\.manit\.ac\.in$/
    if (!emailRegex.test(collegeEmail)) {
      return res.status(400).json({ message: "Only college emails allowed" })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: {
        name,
        collegeEmail,
        passwordHash: hashedPassword,
        hostel,
        roomNumber
      }
    })

    const { passwordHash, ...safeUser } = user

    res.status(201).json(safeUser)

  } catch (err) {
    if (err?.code === "P2002") {
      return res.status(409).json({ message: "User already exists" })
    }

    res.status(500).json({ error: err.message })
  }
}

export const signInUser = async (req, res) => {
  try {
    const { collegeEmail, password } = req.body;

    // 1. Validate input presence
    if (!collegeEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    // 2. Fetch user
    const user = await prisma.user.findUnique({
      where: { collegeEmail },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // 3. Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // 4. Generate Token
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // 5. Return response
    return res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
      }
    });

  } catch (error) {
    console.error('Sign-in error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}