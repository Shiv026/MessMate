import prisma from "../db/prismaClient.js";

export const getMonthlySettlements = async (req, res) => {
  try {
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({ error: 'Month (1-12) and Year (YYYY) are required.' });
    }

    const startDate = new Date(year, parseInt(month) - 1, 1);
    const endDate = new Date(year, parseInt(month), 0, 23, 59, 59, 999);

    const aggregatedRefunds = await prisma.walletTransaction.groupBy({
      by: ['userId'],
      where: {
        createdAt: { gte: startDate, lte: endDate }
      },
      _sum: { amount: true },
      _count: { id: true }
    });

    if (aggregatedRefunds.length === 0) {
      return res.status(200).json({ totalLiability: 0, studentSettlements: [] });
    }

    const userIds = aggregatedRefunds.map(r => r.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        name: true,
        collegeEmail: true,
        hostel: true,
        roomNumber: true
      }
    });

    let totalLiability = 0;
    const studentSettlements = aggregatedRefunds.map(refund => {
      const userDetails = users.find(u => u.id === refund.userId);
      const refundTotal = parseFloat(refund._sum.amount);
      totalLiability += refundTotal;

      return {
        studentId: userDetails.id,
        name: userDetails.name,
        email: userDetails.collegeEmail,
        location: `${userDetails.hostel}, Room ${userDetails.roomNumber}`,
        mealsSkipped: refund._count.id,
        refundOwed: refundTotal,
      };
    });

    return res.status(200).json({
      billingCycle: `${startDate.toLocaleString('default', { month: 'long' })} ${year}`,
      totalLiability: totalLiability,
      studentSettlements: studentSettlements
    });

  } catch (error) {
    console.error('Settlement aggregation error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

export const getRefundLogs = async (req, res) => {
  try {
    const { userId, mealType, startDate, endDate, page = 1, limit = 50 } = req.query;

    const whereClause = {};

    if (userId) whereClause.userId = userId;

    if (mealType) {
      whereClause.reason = { contains: mealType, mode: 'insensitive' };
    }

    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) whereClause.createdAt.gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        whereClause.createdAt.lte = end;
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const [transactions, totalCount] = await prisma.$transaction([
      prisma.walletTransaction.findMany({
        where: whereClause,
        skip: skip,
        take: take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { name: true, collegeEmail: true, hostel: true, roomNumber: true }
          }
        }
      }),
      prisma.walletTransaction.count({ where: whereClause })
    ]);

    return res.status(200).json({
      meta: {
        totalRecords: totalCount,
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / take),
        limit: take
      },
      data: transactions
    });

  } catch (error) {
    console.error('Refund logs error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

export const exportSettlementsCsv = async (req, res) => {
  try {
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({ error: 'Month (1-12) and Year (YYYY) are required.' });
    }

    const startDate = new Date(year, parseInt(month) - 1, 1);
    const endDate = new Date(year, parseInt(month), 0, 23, 59, 59, 999);

    const aggregatedRefunds = await prisma.walletTransaction.groupBy({
      by: ['userId'],
      where: {
        createdAt: { gte: startDate, lte: endDate }
      },
      _sum: { amount: true },
      _count: { id: true }
    });

    if (aggregatedRefunds.length === 0) {
      return res.status(404).json({ error: 'No settlement records found for this cycle.' });
    }

    const userIds = aggregatedRefunds.map(r => r.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, collegeEmail: true, hostel: true, roomNumber: true }
    });

    let csvContent = 'Student ID,Name,Email,Hostel,Room,Total Meals Skipped,Refund Amount\n';

    aggregatedRefunds.forEach(refund => {
      const user = users.find(u => u.id === refund.userId);
      const refundTotal = parseFloat(refund._sum.amount).toFixed(2);

      const safeName = `"${user.name}"`;
      const safeEmail = `"${user.collegeEmail}"`;
      const safeHostel = `"${user.hostel}"`;
      const safeRoom = `"${user.roomNumber}"`;

      csvContent += `${user.id},${safeName},${safeEmail},${safeHostel},${safeRoom},${refund._count.id},${refundTotal}\n`;
    });

    const filename = `Settlements_${year}_${month.padStart(2, '0')}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    return res.status(200).send(csvContent);

  } catch (error) {
    console.error('CSV Export error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};