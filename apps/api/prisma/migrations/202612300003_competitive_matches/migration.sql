ALTER TABLE "Account" ADD COLUMN "leaderboardOptIn" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Account" ADD COLUMN "displayName" TEXT;
CREATE TABLE "Match" (
  "id" TEXT PRIMARY KEY,
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3) NOT NULL,
  "finishedAt" TIMESTAMP(3),
  "questions" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE "Room" ADD COLUMN "matchId" TEXT UNIQUE REFERENCES "Match"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE TABLE "MatchPlayer" (
 "id" TEXT PRIMARY KEY,
 "matchId" TEXT NOT NULL REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "login" TEXT NOT NULL REFERENCES "Account"("login") ON DELETE CASCADE ON UPDATE CASCADE,
 "alias" TEXT NOT NULL,
 "avatar" TEXT NOT NULL,
 "score" INTEGER NOT NULL DEFAULT 0,
 UNIQUE ("matchId","login")
);
CREATE INDEX "MatchPlayer_login_idx" ON "MatchPlayer"("login");
CREATE TABLE "MatchAttempt" (
 "id" TEXT PRIMARY KEY,
 "playerId" TEXT NOT NULL REFERENCES "MatchPlayer"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "question" INTEGER NOT NULL,
 "correct" BOOLEAN NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "MatchAttempt_playerId_question_idx" ON "MatchAttempt"("playerId","question");
CREATE INDEX "Match_endsAt_idx" ON "Match"("endsAt");
