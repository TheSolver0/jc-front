export type CampaignSummary = {
  id: string;
  title: string;
  missionCount: number;
};
export type Health = { status: "ok" };
export type SocialView = {
  code: string;
  roomCode: string | null;
  contacts: {
    id: string;
    code: string;
    alias: string;
    status: "friend" | "incoming" | "outgoing";
    online: boolean;
  }[];
  notifications: {
    id: string;
    kind: string;
    actor: string;
    roomCode: string | null;
    at: string;
    read: boolean;
  }[];
};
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
  matchId: string | null;
  matchActive: boolean;
  capacity: number;
  selfId: string;
  members: RoomMemberView[];
};
export type MatchView = {
  id: string;
  serverNow: string;
  startsAt: string;
  endsAt: string;
  phase: "countdown" | "playing" | "finished";
  selfId: string;
  players: { id: string; alias: string; avatar: string; score: number }[];
  questions: {
    index: number;
    ciphertext: string;
    shift: number;
    attempts: number;
    solved: boolean;
  }[];
};
export type CompetitionStats = {
  played: number;
  points: number;
  bestScore: number;
  leaderboardOptIn: boolean;
  leaderboard: { alias: string; points: number; played: number }[];
};
