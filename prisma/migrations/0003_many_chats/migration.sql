-- A bot has many chats now. Every chat so far was its bot's only one, so each stays the one Slack, routines and app events write to.
DROP INDEX "Thread_botId_key";

ALTER TABLE "Thread" ADD COLUMN "homeOfBotId" TEXT,
ADD COLUMN "title" TEXT,
ADD COLUMN "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "Thread" SET
  "homeOfBotId" = "botId",
  "lastMessageAt" = coalesce(
    (SELECT max("createdAt") FROM "Message" WHERE "Message"."threadId" = "Thread"."id"),
    "readAt"
  );

CREATE UNIQUE INDEX "Thread_homeOfBotId_key" ON "Thread"("homeOfBotId");

CREATE INDEX "Thread_botId_lastMessageAt_idx" ON "Thread"("botId", "lastMessageAt");

-- The assistant has a new name. One that its owner renamed keeps theirs.
UPDATE "Bot" SET "name" = 'Nemi', "nameKey" = 'nemi'
WHERE "name" = 'Tuk'
  AND NOT EXISTS (
    SELECT 1 FROM "Bot" AS other WHERE other."ownerId" = "Bot"."ownerId" AND other."nameKey" = 'nemi'
  );
