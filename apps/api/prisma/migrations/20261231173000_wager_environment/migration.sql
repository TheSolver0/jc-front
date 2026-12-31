ALTER TABLE "Account" ADD COLUMN "wagerVerifiedAt" TIMESTAMP(3), ADD COLUMN "wagerPhone" TEXT;
ALTER TABLE "Room" ADD COLUMN "stakeEnvironment" TEXT;
UPDATE "Room" SET "stakeEnvironment" = 'sandbox' WHERE "stake" > 0;
ALTER TABLE "Wallet" ADD COLUMN "environment" TEXT NOT NULL DEFAULT 'sandbox' CHECK ("environment" IN ('sandbox', 'live'));
ALTER TABLE "WalletTransfer" ADD COLUMN "checkedAt" TIMESTAMP(3);
