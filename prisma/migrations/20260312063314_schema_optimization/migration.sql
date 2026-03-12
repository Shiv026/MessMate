/*
  Warnings:

  - The primary key for the `Attendance` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `Attendance` table. All the data in the column will be lost.
  - The primary key for the `MealOptOut` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `MealOptOut` table. All the data in the column will be lost.
  - The primary key for the `MealSchedule` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `MealSchedule` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `WalletTransaction` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `WalletTransaction` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Changed the type of `mealScheduleId` on the `Attendance` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `mealScheduleId` on the `MealOptOut` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- DropForeignKey
ALTER TABLE "Attendance" DROP CONSTRAINT "Attendance_mealScheduleId_fkey";

-- DropForeignKey
ALTER TABLE "Attendance" DROP CONSTRAINT "Attendance_userId_fkey";

-- DropForeignKey
ALTER TABLE "MealOptOut" DROP CONSTRAINT "MealOptOut_mealScheduleId_fkey";

-- DropForeignKey
ALTER TABLE "MealOptOut" DROP CONSTRAINT "MealOptOut_userId_fkey";

-- DropForeignKey
ALTER TABLE "MealSchedule" DROP CONSTRAINT "MealSchedule_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "WalletTransaction" DROP CONSTRAINT "WalletTransaction_userId_fkey";

-- DropIndex
DROP INDEX "Attendance_userId_mealScheduleId_key";

-- DropIndex
DROP INDEX "MealOptOut_userId_mealScheduleId_key";

-- AlterTable
ALTER TABLE "Attendance" DROP CONSTRAINT "Attendance_pkey",
DROP COLUMN "id",
DROP COLUMN "mealScheduleId",
ADD COLUMN     "mealScheduleId" INTEGER NOT NULL,
ADD CONSTRAINT "Attendance_pkey" PRIMARY KEY ("userId", "mealScheduleId");

-- AlterTable
ALTER TABLE "MealOptOut" DROP CONSTRAINT "MealOptOut_pkey",
DROP COLUMN "id",
DROP COLUMN "mealScheduleId",
ADD COLUMN     "mealScheduleId" INTEGER NOT NULL,
ADD CONSTRAINT "MealOptOut_pkey" PRIMARY KEY ("userId", "mealScheduleId");

-- AlterTable
ALTER TABLE "MealSchedule" DROP CONSTRAINT "MealSchedule_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
ALTER COLUMN "createdBy" DROP NOT NULL,
ADD CONSTRAINT "MealSchedule_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "WalletTransaction" DROP CONSTRAINT "WalletTransaction_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD CONSTRAINT "WalletTransaction_pkey" PRIMARY KEY ("id");

-- AddForeignKey
ALTER TABLE "MealSchedule" ADD CONSTRAINT "MealSchedule_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealOptOut" ADD CONSTRAINT "MealOptOut_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealOptOut" ADD CONSTRAINT "MealOptOut_mealScheduleId_fkey" FOREIGN KEY ("mealScheduleId") REFERENCES "MealSchedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_mealScheduleId_fkey" FOREIGN KEY ("mealScheduleId") REFERENCES "MealSchedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WalletTransaction" ADD CONSTRAINT "WalletTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
