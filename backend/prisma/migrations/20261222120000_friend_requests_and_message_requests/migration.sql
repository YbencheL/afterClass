-- Create FriendshipStatus enum (existing rows default to 'accepted', new rows default to 'pending')
DO $$ BEGIN
    CREATE TYPE "FriendshipStatus" AS ENUM ('pending', 'accepted');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "friendships"
    ADD COLUMN IF NOT EXISTS "status" "FriendshipStatus" NOT NULL DEFAULT 'accepted';

ALTER TABLE "friendships"
    ALTER COLUMN "status" SET DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS "idx_friendships_friend_status"
    ON "friendships" ("friend_id", "status");

-- Add Instagram-style message request columns to direct conversations
ALTER TABLE "direct_conversations"
    ADD COLUMN IF NOT EXISTS "is_request" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS "request_initiator_id" UUID;
