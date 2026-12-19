-- Remove QR check-in columns from applications
DROP INDEX IF EXISTS "applications_checkin_token_key";
ALTER TABLE "applications" DROP COLUMN IF EXISTS "checkin_token";
ALTER TABLE "applications" DROP COLUMN IF EXISTS "checked_in_at";
