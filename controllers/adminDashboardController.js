import prisma from "../db/prismaClient.js";

export const getAdminDashboardStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    // 1. Find all meals for today
    const meals = await prisma.mealSchedule.findMany({
      where: {
        date: { gte: today, lt: tomorrow },
      },
      include: {
        // Count total opt outs
        _count: {
          select: {
            optOuts: true,
            attendances: true,
          }
        }
      }
    });

    // 2. Count total registered students (baseline for calculations)
    const totalStudents = await prisma.user.count({
      where: { role: 'STUDENT' }
    });

    // 3. Format the response with actionable analytics
    const dashboardStats = meals.map(meal => {
      const expectedToAttend = totalStudents - meal._count.optOuts;
      const actualAttended = meal._count.attendances;

      // If the meal is over, difference is wasted food/no-shows. 
      // If active, it's the remaining students to serve.
      const unservedOrWasted = expectedToAttend - actualAttended;

      return {
        mealId: meal.id,
        type: meal.mealType,
        totalHostelStudents: totalStudents,
        optOuts: meal._count.optOuts,
        expectedToAttend: expectedToAttend,
        actualServed: actualAttended,
        pendingOrWasted: unservedOrWasted > 0 ? unservedOrWasted : 0,
        status: new Date() > meal.endTime ? 'COMPLETED' : 'PENDING/ACTIVE'
      };
    });

    return res.status(200).json({ date: today.toISOString().split('T')[0], stats: dashboardStats });

  } catch (error) {
    console.error('Dashboard error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};