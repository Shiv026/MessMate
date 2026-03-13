import prisma from '../db/prismaClient.js';
import bcrypt from 'bcrypt';

async function main() {
  await prisma.user.deleteMany({});

  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash('123456', saltRounds);

  // Create Admin
  const admin = await prisma.user.create({
    data: {
      name: 'admin',
      collegeEmail: '24204031301@stu.manit.ac.in',
      passwordHash: hashedPassword,
      role: 'ADMIN',
      hostel: 'Hostel-09',
      roomNumber: '9317',
    },
  });

  // Create Students
  const student1 = await prisma.user.create({
    data: {
      name: 'shiv',
      collegeEmail: '24204031302@stu.manit.ac.in',
      passwordHash: hashedPassword,
      role: 'STUDENT',
      hostel: 'Hostel-09',
      roomNumber: '9317',
    },
  });

  const student2 = await prisma.user.create({
    data: {
      name: 'ritik',
      collegeEmail: '24204031303@stu.manit.ac.in',
      passwordHash: hashedPassword,
      role: 'STUDENT',
      hostel: 'Hostel-09',
      roomNumber: '9317',
    },
  });

  console.log({ admin, student1, student2 });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });