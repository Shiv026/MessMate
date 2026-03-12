import prisma from "../db/prismaClient.js";

export const createMealSchedule = async (req, res) => {
  try {
    const {
      mealType,
      date,
      menuDescription,
      mealPrice,
      cutoffTime,
      startTime,
      endTime
    } = req.body;

    if (!mealType || !date || !menuDescription || !mealPrice || !cutoffTime || !startTime || !endTime) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    // 1. Establish strict date boundaries
    const parsedDate = new Date(date);
    parsedDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const maxAllowedDate = new Date(today);
    maxAllowedDate.setDate(today.getDate() + 7);

    // 2. Validate date range
    if (parsedDate < today) {
      return res.status(400).json({ error: 'Cannot create meal schedules for past dates.' });
    }

    if (parsedDate > maxAllowedDate) {
      return res.status(400).json({ error: 'Meal schedules can only be created up to 7 days in advance.' });
    }

    // 3. Prevent duplicate schedules
    const existingSchedule = await prisma.mealSchedule.findUnique({
      where: {
        mealType_date: {
          mealType: mealType,
          date: parsedDate,
        }
      }
    });

    if (existingSchedule) {
      return res.status(409).json({ error: `${mealType} schedule already exists for this date.` });
    }

    // 4. Execute Insertion
    const mealSchedule = await prisma.mealSchedule.create({
      data: {
        mealType,
        date: parsedDate, // Use the normalized date
        menuDescription,
        mealPrice: parseFloat(mealPrice),
        cutoffTime: new Date(cutoffTime),
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        createdBy: req.user.userId,
      },
    });

    return res.status(201).json({ message: 'Meal schedule created.', mealSchedule });

  } catch (error) {
    console.error('Create meal error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};