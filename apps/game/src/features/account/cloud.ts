import { parseProgress } from "../../game/progress/transfer";
import type { PlayerProgress } from "../../game/progress/model";
import type { RoomView } from "@jc/contracts";

const base =
  import.meta.env.VITE_ACCOUNT_API ||
  (import.meta.env.DEV ? "http://localhost:3100/api/v1" : "/api/v1");
type Session = { login: string; token: string; expires: string };
export type Remote = {
  revision: number;
  savedAt: string | null;
  progress: PlayerProgress | null;
};
let session: Session | null = null;
let sessionGeneration = 0;
export function currentSessionGeneration() {
  return sessionGeneration;
}
export function currentLogin() {
  return session?.login;
}
export function subscribeRealtime(
  topic: "rooms" | "matches" | "social",
  onChange: () => void,
) {
  const token = session?.token;
  if (!token) return () => {};
  let active = true,
    disconnect: undefined | (() => void);
  void import("socket.io-client")
    .then(({ io }) => {
      if (!active || session?.token !== token) return;
      const origin = new URL(base, location.origin).origin;
      const socket = io(origin, {
        path: "/api/socket.io",
        transports: ["websocket"],
        auth: { token },
        reconnectionDelayMax: 5000,
      });
      socket.on("change", (value: unknown) => {
        if (active && value === topic) onChange();
      });
      socket.on("connect", () => {
        if (active) onChange();
      });
      disconnect = () => socket.disconnect();
    })
    .catch(() => {});
  return () => {
    active = false;
    disconnect?.();
  };
}
export async function request(path: string, method: string, body?: unknown) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(base + "/account/" + path, {
      method,
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
      headers: {
        ...(session ? { Authorization: "Bearer " + session.token } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: JSON.stringify(body),
    });
    if (res.status === 401) {
      if (path === "recover")
        throw Error("Identifiant ou code de secours invalide.");
      if (path === "delete" || path === "recovery-code")
        throw Error("Mot de passe incorrect ou session expirée.");
      session = null;
      throw Error(
        path === "login"
          ? "Identifiants incorrects."
          : "Session expirée. Reconnectez-vous.",
      );
    }
    if (res.status === 409)
      throw Error(
        path.startsWith("matches/")
          ? "La partie a changé ou cette action n’est plus disponible. Actualisez."
          : path.startsWith("rooms/")
            ? "Le salon est complet ou a changé. Actualisez avant de réessayer."
            : path === "register"
              ? "Cet identifiant est indisponible."
              : "La partie distante a changé. Actualisez avant de choisir.",
      );
    if (res.status === 404 && path.startsWith("rooms/"))
      throw Error("Salon ou invitation introuvable.");
    if (res.status === 429)
      throw Error("Trop de tentatives. Patientez une minute.");
    if (
      !res.ok ||
      !res.headers.get("content-type")?.includes("application/json")
    )
      throw Error("Service indisponible ou données refusées.");
    return await res.json();
  } catch (e) {
    if (e instanceof TypeError || controller.signal.aborted)
      throw Error(
        "Connexion interrompue. Vérifiez la version distante avant de réessayer.",
      );
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
export async function authenticate(
  action: "login" | "register",
  login: string,
  password: string,
) {
  const value = await request(action, "POST", { login, password });
  if (typeof value?.token !== "string" || value.login !== login.toLowerCase())
    throw Error("Session invalide.");
  session = value;
  sessionGeneration++;
}
export async function disconnect() {
  try {
    await request("session", "DELETE");
  } finally {
    session = null;
  }
}
export async function recoverAccount(
  login: string,
  code: string,
  password: string,
) {
  await request("recover", "POST", { login, code, password });
  session = null;
}
export async function manageAccount(
  action: "recovery-code" | "delete",
  password: string,
): Promise<{ code: string }> {
  const result = await request(action, "POST", { password });
  if (action === "delete") session = null;
  return result;
}
export async function sync(upload?: {
  revision: number;
  snapshot: string;
}): Promise<Remote> {
  const value = await request("save", upload ? "PUT" : "GET", upload);
  if (
    !session ||
    value?.login !== session.login ||
    !Number.isInteger(value.revision)
  )
    throw Error("Dossier distant invalide.");
  return {
    revision: value.revision,
    savedAt: value.savedAt,
    progress: value.snapshot === null ? null : parseProgress(value.snapshot),
  };
}
type RoomAction =
  | { action: "create"; alias: string; avatar: string }
  | { action: "join"; code: string; alias: string; avatar: string }
  | { action: "stake"; code: string; stake: number }
  | {
      action: "ready";
      code: string;
      ready: boolean;
      stake?: number;
      environment?: string;
    }
  | { action: "leave"; code: string };

function roomView(value: unknown): RoomView {
  const room = value as RoomView;
  if (
    !room ||
    !/^[A-F0-9]{16}$/.test(room.code) ||
    !Number.isInteger(room.capacity) ||
    room.capacity < 2 ||
    !Array.isArray(room.members) ||
    room.members.length > room.capacity ||
    !room.members.some((m) => m.id === room.selfId) ||
    !room.members.every(
      (m) =>
        typeof m.id === "string" &&
        typeof m.alias === "string" &&
        ["owl", "fox", "raven", "moth"].includes(m.avatar) &&
        typeof m.online === "boolean" &&
        typeof m.ready === "boolean" &&
        typeof m.host === "boolean",
    )
  )
    throw Error("Données de salon invalides.");
  return room;
}
let selectedRoom: string | undefined;
let selectedGeneration = -1;
export function selectRoom(code?: string) {
  selectedRoom = code;
  selectedGeneration = sessionGeneration;
}
export async function listRooms(): Promise<RoomView[]> {
  const result = await request("rooms/list", "POST");
  return result.rooms.map(roomView);
}
export async function roomStatus(): Promise<RoomView | null> {
  const result = await request(
    "rooms/status",
    "POST",
    selectedGeneration === sessionGeneration && selectedRoom
      ? { code: selectedRoom }
      : undefined,
  );
  if (result.room === null) {
    selectRoom();
    return null;
  }
  const room = roomView(result.room);
  selectRoom(room.code);
  return room;
}
export async function roomAction({
  action,
  ...body
}: RoomAction): Promise<RoomView | null> {
  const result = await request("rooms/" + action, "POST", body);
  if (action === "leave") {
    selectedRoom = undefined;
    return null;
  }
  const room = roomView(result);
  selectRoom(room.code);
  return room;
}
