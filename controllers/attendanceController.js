import prisma from "../db/prismaClient.js";
const processQRScan = async (req, res) => {
  try {
    // 1. Validate request
    const { studentId, mealScheduleId } = req.body;

    if (!studentId || !mealScheduleId) {
      return res.status(400).json({
        status: 'DENIED',
        reason: 'studentId and mealScheduleId are required.'
      });
    }

    const mealId = parseInt(mealScheduleId);

    // 2. Fetch Meal and check Student rules simultaneously
    const meal = await prisma.mealSchedule.findUnique({
      where: { id: mealId },
      include: {
        optOuts: { where: { userId: studentId } },
        attendances: { where: { userId: studentId } }
      }
    });

    if (!meal) {
      return res.status(404).json({ status: 'DENIED', reason: 'Meal schedule not found.' });
    }

    // 3. Time constraints
    const now = new Date();
    if (now < meal.startTime || now > meal.endTime) {
      return res.status(403).json({ status: 'DENIED', reason: 'Outside of serving window.' });
    }

    // 4. Opt-out validation (Did they cancel their meal?)
    if (meal.optOuts.length > 0) {
      return res.status(403).json({ status: 'DENIED', reason: 'Student opted out. Do not serve.' });
    }

    // 5. Duplicate validation (Did they already eat?)
    if (meal.attendances.length > 0) {
      return res.status(409).json({ status: 'DENIED', reason: 'Student already served.' });
    }

    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { name: true }
    });

    // 6. Record the successful scan
    await prisma.attendance.create({
      data: {
        userId: studentId,
        mealScheduleId: meal.id,
        status: 'CONSUMED',
      }
    });

    return res.status(200).json({
      status: 'ALLOWED',
      message: 'Student verified. Serve meal.',
      studentName: student.name
    });

  } catch (error) {
    return res.status(500).json({ status: 'ERROR', reason: 'Internal server error.' });
  }
};

export default processQRScan;