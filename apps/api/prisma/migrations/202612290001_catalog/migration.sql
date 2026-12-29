CREATE TABLE "Campaign" (
  "id" TEXT PRIMARY KEY,
  "title" TEXT NOT NULL,
  "missionCount" INTEGER NOT NULL CHECK ("missionCount" > 0)
);
INSERT INTO "Campaign" VALUES ('operation-cesar','Opération César',15);
