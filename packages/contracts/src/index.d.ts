export type CampaignSummary = {
  id: string;
  title: string;
  missionCount: number;
};
export type Health = { status: "ok" };
export type AdminOverview = {
  accounts: number;
  suspended: number;
  activeSessions: number;
  rooms: number;
  matches: number;
  finishedMatches: number;
  liveMatches: {
    id: string;
    roomCode: string | null;
    endsAt: string;
    players: { id: string; alias: string; score: number }[];
  }[];
  liveSolo: { code: string; alias: string; activity: string }[];
  walletTransfers: {
    id: string;
    code: string;
    alias: string;
    kind: string;
    environment: string;
    amount: number;
    status: string;
    providerId: string | null;
    at: string;
  }[];
  liveRooms: {
    code: string;
    players: { id: string; alias: string; online: boolean; ready: boolean }[];
  }[];
  events: { kind: string; count: number }[];
  players: {
    code: string;
    alias: string;
    role: string;
    suspended: boolean;
    analytics: boolean;
    wagerVerified: boolean;
  }[];
  orders: { status: string; count: number; amount: number }[];
  audit: {
    id: string;
    target: string;
    actor: string | null;
    action: string;
    at: string;
  }[];
};
export type SandboxView = {
  enabled: boolean;
  product: { sku: string; amount: number; currency: string };
  orders: {
    id: string;
    sku: string;
    amount: number;
    status: string;
    createdAt: string;
  }[];
  owned: string[];
};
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
  stake: number;
  wagerEnabled: boolean;
  wagerMode: string | null;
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
