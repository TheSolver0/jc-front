ALTER TABLE "Room" DROP CONSTRAINT "Room_ownerLogin_key";
ALTER TABLE "RoomMember" DROP CONSTRAINT "RoomMember_login_key";
CREATE UNIQUE INDEX "RoomMember_login_roomCode_key" ON "RoomMember"("login", "roomCode");
CREATE INDEX "Room_ownerLogin_idx" ON "Room"("ownerLogin");
