/*
  Warnings:

  - You are about to drop the column `updated_at` on the `events` table. All the data in the column will be lost.

*/
-- AlterEnum
ALTER TYPE "EventStatus" ADD VALUE 'passed';

-- AlterTable
ALTER TABLE "events" DROP COLUMN "updated_at";
