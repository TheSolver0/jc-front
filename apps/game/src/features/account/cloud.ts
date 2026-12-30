import { parseProgress } from "../../game/progress/transfer";
import type { PlayerProgress } from "../../game/progress/model";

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
export function currentLogin() {
  return session?.login;
}
async function request(path: string, method: string, body?: unknown) {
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
        path === "register"
          ? "Cet identifiant est indisponible."
          : "La partie distante a changé. Actualisez avant de choisir.",
      );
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
