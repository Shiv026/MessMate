import prisma from "../db/prismaClient.js";

// Student views today's meals
export const getTodaysMeals = async (req, res) => {
  try {
    const userId = req.user.userId;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const meals = await prisma.mealSchedule.findMany({
      where: {
        date: { gte: today, lt: tomorrow },
      },
      include: {
        optOuts: {
          where: { userId: userId },
          select: { userId: true }
        }
      }
    });

    const formattedMeals = meals.map(meal => ({
      ...meal,
      hasOptedOut: meal.optOuts.length > 0
    }));
    console.log(formattedMeals);
    return res.status(200).json({ meals: formattedMeals });
  } catch (error) {
    console.error('Fetch meals error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};


// Student toggles opt-out status (will later implement enforcing rate-limiting)
export const toggleMealStatus = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { mealScheduleId, status } = req.body;
    /* NOTES:
      Avoid naive toggle logic here.
      Concurrent requests could both see "no record" and attempt to create it,
      hence using status
      causing a race condition. This logic must remain atomic.
    */
    if (!mealScheduleId || !['OPT_IN', 'OPT_OUT'].includes(status)) {
      return res.status(400).json({ error: 'mealScheduleId and valid status (OPT_IN, OPT_OUT) are required.' });
    }

    const meal = await prisma.mealSchedule.findUnique({
      where: { id: parseInt(mealScheduleId) }
    });

    if (!meal) return res.status(404).json({ error: 'Meal schedule not found.' });

    if (new Date() > meal.cutoffTime) {
      return res.status(403).json({ error: 'Cutoff time passed. Status locked.' });
    }

    if (status === 'OPT_OUT') {
      await prisma.mealOptOut.upsert({
        where: { userId_mealScheduleId: { userId: userId, mealScheduleId: meal.id } },
        update: {},
        create: { userId: userId, mealScheduleId: meal.id }
      });
      return res.status(200).json({
        message: 'Opted out successfully.',
        hasOptedOut: true
      });

    } else {
      try {
        await prisma.mealOptOut.delete({
          where: { userId_mealScheduleId: { userId: userId, mealScheduleId: meal.id } }
        });
      } catch (e) {
        if (e.code !== 'P2025') throw e;
      }
      return res.status(200).json({
        message: 'Opted in successfully.',
        hasOptedOut: false
      });
    }
  } catch (error) {
    console.error('Toggle error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

// User view their own personal wallet and refund history

export const getMyWalletHistory = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Fetch all transaction for the provided logged-in userId
    const transactions = await prisma.walletTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    // Calculate Total money refunded over all time
    const totalRefunded = transactions.reduce((sum, tx) => sum + parseFloat(tx.amount), 0);

    return res.status(200).json({
      totalRefunded,
      transactions
    });

  } catch (error) {
    console.log('Wallet History Error: ', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}