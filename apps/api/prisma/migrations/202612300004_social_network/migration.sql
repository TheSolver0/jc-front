ALTER TABLE "Account" ADD COLUMN "publicCode" UUID NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX "Account_publicCode_key" ON "Account"("publicCode");
ALTER TABLE "Account" ADD COLUMN "lastSeenAt" TIMESTAMP(3);
CREATE TABLE "Friendship" (
 "id" TEXT PRIMARY KEY,
 "leftLogin" TEXT NOT NULL REFERENCES "Account"("login") ON DELETE CASCADE ON UPDATE CASCADE,
 "rightLogin" TEXT NOT NULL REFERENCES "Account"("login") ON DELETE CASCADE ON UPDATE CASCADE,
 "requesterLogin" TEXT NOT NULL,
 "accepted" BOOLEAN NOT NULL DEFAULT false,
 UNIQUE ("leftLogin","rightLogin")
);
CREATE INDEX "Friendship_rightLogin_idx" ON "Friendship"("rightLogin");
CREATE TABLE "Notification" (
 "id" TEXT PRIMARY KEY,
 "login" TEXT NOT NULL REFERENCES "Account"("login") ON DELETE CASCADE ON UPDATE CASCADE,
 "actorLogin" TEXT NOT NULL REFERENCES "Account"("login") ON DELETE CASCADE ON UPDATE CASCADE,
 "kind" TEXT NOT NULL,
 "roomCode" TEXT,
 "readAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Notification_login_createdAt_idx" ON "Notification"("login","createdAt");
CREATE INDEX "Notification_actorLogin_idx" ON "Notification"("actorLogin");
