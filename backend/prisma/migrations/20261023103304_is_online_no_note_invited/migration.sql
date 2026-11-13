-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'invited';

-- AlterTable
ALTER TABLE "friendships" ADD COLUMN     "is_online" BOOLEAN NOT NULL DEFAULT false;
