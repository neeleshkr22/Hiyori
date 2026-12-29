CREATE TABLE "hiyori_reminders" (
  "id" TEXT PRIMARY KEY,
  "owner" TEXT NOT NULL,
  "endpoint" TEXT NOT NULL,
  "p256dh" TEXT NOT NULL,
  "auth" TEXT NOT NULL,
  "timeZone" TEXT NOT NULL,
  "enabledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastDate" VARCHAR(10)
);
CREATE UNIQUE INDEX "hiyori_reminders_endpoint_key" ON "hiyori_reminders"("endpoint");
CREATE INDEX "hiyori_reminders_owner_idx" ON "hiyori_reminders"("owner");
