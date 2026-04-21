import prisma from '../db/prismaClient.js';
import bcrypt from 'bcrypt';
import { faker } from '@faker-js/faker';

async function main() {
  // 1. CLEANUP
  await prisma.walletTransaction.deleteMany({});
  await prisma.attendance.deleteMany({});
  await prisma.mealOptOut.deleteMany({});
  await prisma.mealSchedule.deleteMany({});
  await prisma.user.deleteMany({});

  console.log(' Cleared existing data.');

  // 2. CREATE ADMIN
  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash('123456', saltRounds);

  await prisma.user.create({
    data: {
      name: 'Super Admin',
      collegeEmail: 'admin@stu.manit.ac.in',
      passwordHash: hashedPassword,
      role: 'ADMIN',
      hostel: 'Admin-Block',
      roomNumber: 'Office',
    },
  });

  // 3. GENERATE 300 STUDENTS
  console.log(' Generating 300 students...');
  const studentData = [];

  // One specific student to log in
  studentData.push({
    name: 'Shiv',
    collegeEmail: 'student@stu.manit.ac.in',
    passwordHash: hashedPassword,
    role: 'STUDENT',
    hostel: 'Hostel-09',
    roomNumber: '101'
  });

  for (let i = 0; i < 299; i++) {
    studentData.push({
      name: faker.person.fullName(),
      collegeEmail: faker.internet.email({ provider: 'stu.manit.ac.in' }),
      passwordHash: hashedPassword,
      role: 'STUDENT',
      hostel: 'Hostel-09',
      roomNumber: faker.number.int({ min: 100, max: 999 }).toString(),
    });
  }

  await prisma.user.createMany({ data: studentData });
  const allStudents = await prisma.user.findMany({ where: { role: 'STUDENT' } });
  console.log(` Created ${allStudents.length} students.`);

  // 4. GENERATE 3 WEEKS OF MEALS (14 days past, 7 days future)
  console.log(' Generating 21 days of meals (Breakfast, Lunch, Dinner)...');
  const mealData = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = -14; i <= 7; i++) {
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() + i);

    // Breakfast
    mealData.push({
      mealType: 'BREAKFAST',
      date: targetDate,
      menuDescription: faker.helpers.arrayElement(['Aloo Paratha, Curd', 'Poha, Jalebi, Milk', 'Idli Sambar, Chutney', 'Bread Jam, Omelette']),
      mealPrice: 40.00,
      cutoffTime: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 6, 0, 0),
      startTime: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 7, 30, 0),
      endTime: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 9, 30, 0),
      refundsProcessed: i < 0, // True if in the past
    });

    // Lunch
    mealData.push({
      mealType: 'LUNCH',
      date: targetDate,
      menuDescription: faker.helpers.arrayElement(['Rajma Chawal, Raita', 'Dal Makhani, Roti', 'Kadhi Pakoda, Rice', 'Chole Bhature']),
      mealPrice: 60.00,
      cutoffTime: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 10, 0, 0),
      startTime: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 12, 30, 0),
      endTime: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 14, 30, 0),
      refundsProcessed: i < 0,
    });

    // Dinner
    mealData.push({
      mealType: 'DINNER',
      date: targetDate,
      menuDescription: faker.helpers.arrayElement(['Paneer Butter Masala, Naan', 'Chicken Curry, Rice', 'Dal Tadka, Mix Veg', 'Aaloo Matar']),
      mealPrice: 50.00,
      cutoffTime: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 16, 0, 0),
      startTime: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 19, 30, 0),
      endTime: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 21, 30, 0),
      refundsProcessed: i < 0,
    });
  }

  await prisma.mealSchedule.createMany({ data: mealData });
  const allMeals = await prisma.mealSchedule.findMany();
  console.log(` Created ${allMeals.length} meals.`);

  // 5. SIMULATE REALISTIC BEHAVIOR (Opt-Outs & Attendance)
  console.log(' Simulating student behavior (Opt-outs, Scans, Food Waste)...');
  const optOutData = [];
  const attendanceData = [];
  const walletData = [];

  for (const meal of allMeals) {
    const isPastMeal = meal.refundsProcessed;

    // Shuffle students to randomize behavior per meal
    const shuffledStudents = faker.helpers.shuffle(allStudents);

    // ~10% of students opt out of every meal
    const optOutCount = Math.floor(allStudents.length * 0.10);
    const optedOutStudents = shuffledStudents.slice(0, optOutCount);
    const remainingStudents = shuffledStudents.slice(optOutCount);

    optedOutStudents.forEach(student => {
      // 1. Record Opt-Out Intent
      optOutData.push({ userId: student.id, mealScheduleId: meal.id });

      // 2. If the meal is in the past, they got their refund
      if (isPastMeal) {
        walletData.push({
          userId: student.id,
          amount: meal.mealPrice,
          reason: `Refund for opting out of ${meal.mealType} on ${meal.date.toISOString().split('T')[0]}`,
          createdAt: meal.cutoffTime, // Executed at cutoff
        });
      }
    });

    // For past meals, simulate attendance for the people who DID NOT opt out
    if (isPastMeal) {
      // ~95% of remaining students actually show up and scan
      // The other ~5% are NO-SHOWS (This creates your Food Waste stat!)
      const attendeeCount = Math.floor(remainingStudents.length * 0.95);
      const attendingStudents = remainingStudents.slice(0, attendeeCount);

      attendingStudents.forEach(student => {
        // Randomize scan time within the meal window
        const randomScanTime = new Date(meal.startTime.getTime() + Math.random() * (meal.endTime.getTime() - meal.startTime.getTime()));

        attendanceData.push({
          userId: student.id,
          mealScheduleId: meal.id,
          status: 'CONSUMED',
          scanTime: randomScanTime,
        });
      });
    }
  }

  // Insert all the massive behavioral data arrays
  await prisma.mealOptOut.createMany({ data: optOutData });
  await prisma.attendance.createMany({ data: attendanceData });
  await prisma.walletTransaction.createMany({ data: walletData });

  console.log(` Simulated ${optOutData.length} opt-outs.`);
  console.log(` Recorded ${attendanceData.length} physical QR scans.`);
  console.log(` Processed ${walletData.length} automated wallet refunds.`);

  console.log(' Database seeding complete! Your dashboards will look beautiful.');
}

main()
  .catch((e) => {
    console.error(' Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });