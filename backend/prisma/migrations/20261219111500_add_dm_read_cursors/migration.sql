-- Add read cursor columns for unread DM badge counts
ALTER TABLE "direct_conversations" ADD COLUMN IF NOT EXISTS "user_a_last_read_id" INTEGER;
ALTER TABLE "direct_conversations" ADD COLUMN IF NOT EXISTS "user_b_last_read_id" INTEGER;
