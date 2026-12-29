require("dotenv/config");
const { spawnSync } = require("node:child_process");
const local = "postgresql://jc:jc_dev@127.0.0.1:55432/jc";
if (
  process.argv.includes("--dev") &&
  (process.env.NODE_ENV === "production" ||
    (process.env.DATABASE_URL && process.env.DATABASE_URL !== local))
) {
  console.log("Base personnalisée, migrations explicites via pnpm db:migrate");
  process.exit(0);
}
if (!process.env.DATABASE_URL && process.env.NODE_ENV === "production")
  throw Error("DATABASE_URL requise");
process.env.DATABASE_URL ||= local;
const child = spawnSync(
  process.execPath,
  [
    require("node:path").resolve(
      require.resolve("prisma/package.json"),
      "..",
      require("prisma/package.json").bin.prisma,
    ),
    "migrate",
    "deploy",
  ],
  { stdio: "inherit" },
);
process.exit(child.status ?? 1);
