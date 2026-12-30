ALTER TABLE "Account" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'PLAYER' CHECK ("role" IN ('PLAYER','ADMIN'));
ALTER TABLE "Account" ADD COLUMN "suspendedAt" TIMESTAMP(3);
ALTER TABLE "Account" ADD COLUMN "analyticsOptIn" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE "AuditEntry" (
 "id" TEXT PRIMARY KEY,
 "actorLogin" TEXT REFERENCES "Account"("login") ON DELETE SET NULL ON UPDATE CASCADE,
 "targetCode" UUID NOT NULL,
 "action" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AuditEntry_createdAt_idx" ON "AuditEntry"("createdAt");
CREATE TABLE "AnalyticsEvent" (
 "id" TEXT PRIMARY KEY,
 "login" TEXT NOT NULL REFERENCES "Account"("login") ON DELETE CASCADE ON UPDATE CASCADE,
 "kind" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AnalyticsEvent_login_idx" ON "AnalyticsEvent"("login");
CREATE INDEX "AnalyticsEvent_createdAt_idx" ON "AnalyticsEvent"("createdAt");
CREATE TABLE "SandboxOrder" (
 "id" TEXT PRIMARY KEY,
 "login" TEXT NOT NULL REFERENCES "Account"("login") ON DELETE CASCADE ON UPDATE CASCADE,
 "sku" TEXT NOT NULL,
 "amount" INTEGER NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'pending',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "settledAt" TIMESTAMP(3)
);
CREATE INDEX "SandboxOrder_login_idx" ON "SandboxOrder"("login");
CREATE TABLE "Entitlement" (
 "login" TEXT NOT NULL REFERENCES "Account"("login") ON DELETE CASCADE ON UPDATE CASCADE,
 "sku" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("login","sku")
);
