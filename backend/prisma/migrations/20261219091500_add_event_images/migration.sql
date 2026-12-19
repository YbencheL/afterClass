-- CreateTable
CREATE TABLE IF NOT EXISTS "event_images" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "image_url" VARCHAR(500) NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_event_images_event_position" ON "event_images"("event_id", "position", "created_at");

-- AddForeignKey
ALTER TABLE "event_images" ADD CONSTRAINT "event_images_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill existing event cover images as the first gallery image
INSERT INTO "event_images" ("id", "event_id", "image_url", "position", "created_at")
SELECT gen_random_uuid(), e."id", e."cover_image_url", 0, e."created_at"
FROM "events" e
WHERE e."cover_image_url" IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM "event_images" ei WHERE ei."event_id" = e."id"
  );
