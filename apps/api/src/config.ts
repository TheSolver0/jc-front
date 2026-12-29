import "dotenv/config";
export function config(env: NodeJS.ProcessEnv = process.env) {
  const port = Number(env.PORT ?? 3100);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error("PORT invalide");
  if (env.NODE_ENV === "production" && !env.DATABASE_URL)
    throw Error("DATABASE_URL requise");
  const database =
    env.DATABASE_URL ??
    "postgresql://jc:jc_dev@127.0.0.1:55432/jc?connect_timeout=3";
  if (!/^postgres(ql)?:$/.test(new URL(database).protocol))
    throw Error("PostgreSQL requis");
  return {
    port,
    database,
    origin: new URL(env.ADMIN_ORIGIN ?? "http://localhost:5174").origin,
  };
}
