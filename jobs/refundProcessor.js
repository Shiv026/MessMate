import cron from 'node-cron';
import prisma from '../db/prismaClient.js';


export const startRefundProcessor = () => {
  cron.schedule('0 2 * * *', async () => {
    try {
      const now = new Date();

      // Fetches all past meals that haven't been refunded yet
      const mealsToProcess = await prisma.mealSchedule.findMany({
        where: {
          cutoffTime: { lt: now },
          refundsProcessed: false,
        },
        include: { optOuts: true },
      });

      if (mealsToProcess.length === 0) return;

      for (const meal of mealsToProcess) {
        if (meal.optOuts.length === 0) {
          await prisma.mealSchedule.update({
            where: { id: meal.id },
            data: { refundsProcessed: true },
          });
          continue;
        }

        const refundData = meal.optOuts.map((optOut) => ({
          userId: optOut.userId,
          amount: meal.mealPrice,
          reason: `Refund for opting out of ${meal.mealType} on ${meal.date.toISOString().split('T')[0]}`,
        }));

        await prisma.$transaction([
          prisma.walletTransaction.createMany({ data: refundData }),
          prisma.mealSchedule.update({
            where: { id: meal.id },
            data: { refundsProcessed: true },
          }),
        ]);
      }
    } catch (error) {
      console.error('2AM Refund cron job error:', error);
    }
  });
};