CREATE TABLE "Account" (
 "login" TEXT PRIMARY KEY,
 "salt" TEXT NOT NULL,
 "passwordHash" TEXT NOT NULL,
 "revision" INTEGER NOT NULL DEFAULT 0,
 "snapshot" TEXT,
 "savedAt" TIMESTAMP(3)
);
CREATE TABLE "Session" (
 "digest" TEXT PRIMARY KEY,
 "login" TEXT NOT NULL REFERENCES "Account"("login") ON DELETE CASCADE ON UPDATE CASCADE,
 "expires" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "Session_expires_idx" ON "Session"("expires");
