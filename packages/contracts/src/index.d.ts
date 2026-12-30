export type CampaignSummary = {
  id: string;
  title: string;
  missionCount: number;
};
export type Health = { status: "ok" };
export type RoomMemberView = {
  id: string;
  alias: string;
  avatar: string;
  host: boolean;
  online: boolean;
  ready: boolean;
};
export type RoomView = {
  code: string;
  capacity: number;
  selfId: string;
  members: RoomMemberView[];
};
